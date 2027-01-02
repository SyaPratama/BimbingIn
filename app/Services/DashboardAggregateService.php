<?php

namespace App\Services;

use App\Enums\GuidanceSessionStatus;
use App\Enums\SupervisionStatus;
use App\Enums\VerificationStatus;
use App\Models\GuidanceDocument;
use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

final class DashboardAggregateService
{
    private const PASSIVE_DAYS = 30;

    public function __construct(private readonly PortalBadgeService $badges) {}

    /** @return array<string, mixed> */
    public function student(User $student): array
    {
        $supervisions = Supervision::query()
            ->with('lecturer')
            ->where('student_id', $student->getKey())
            ->where('status', SupervisionStatus::Active)
            ->get();

        $badges = $this->badges->for($student);

        if ($supervisions->isEmpty()) {
            return [
                'has_active_supervision' => false,
                'empty_state' => 'NO_SUPERVISOR_ASSIGNED',
                'nearest_session' => null,
                'verified_sessions_by_lecturer' => [],
                'latest_document' => null,
                'badges' => $badges,
            ];
        }

        $supervisionIds = $supervisions->pluck('id')->all();
        $nearest = GuidanceSession::query()
            ->with(['supervision.lecturer'])
            ->whereIn('supervision_id', $supervisionIds)
            ->whereIn('status', [
                GuidanceSessionStatus::Pending->value,
                GuidanceSessionStatus::Approved->value,
                GuidanceSessionStatus::Rescheduled->value,
            ])
            ->where('scheduled_at', '>=', now())
            ->orderBy('scheduled_at')
            ->first();

        $verifiedByLecturer = GuidanceNote::query()
            ->withoutGlobalScopes()
            ->whereIn('supervision_id', $supervisionIds)
            ->where('verification_status', VerificationStatus::Verified->value)
            ->get()
            ->countBy(fn (GuidanceNote $note) => (string) $note->supervision_id);

        $latestDocument = GuidanceDocument::query()
            ->withoutGlobalScopes()
            ->whereIn('supervision_id', $supervisionIds)
            ->latest('updated_at')
            ->first();

        return [
            'has_active_supervision' => true,
            'empty_state' => null,
            'nearest_session' => $nearest instanceof GuidanceSession ? [
                'id' => $nearest->getRouteKey(),
                'topic' => $nearest->topic,
                'scheduled_at' => $nearest->scheduled_at->toISOString(),
                'status' => $nearest->status->value,
                'lecturer_name' => $nearest->supervision->lecturer->name,
            ] : null,
            'verified_sessions_by_lecturer' => $supervisions->map(fn (Supervision $supervision): array => [
                'supervision_id' => $supervision->getRouteKey(),
                'lecturer_name' => $supervision->lecturer->name,
                'role_type' => $supervision->role_type->value,
                'verified_count' => (int) $verifiedByLecturer->get($supervision->getKey(), 0),
                'minimum_sessions' => $supervision->minimum_sessions,
                'defense_eligible' => (int) $verifiedByLecturer->get($supervision->getKey(), 0) >= $supervision->minimum_sessions,
            ])->values()->all(),
            'latest_document' => $latestDocument instanceof GuidanceDocument ? [
                'id' => $latestDocument->getRouteKey(),
                'title' => $latestDocument->title,
                'stage' => $latestDocument->stage->value,
                'review_status' => $latestDocument->review_status->value,
            ] : null,
            'badges' => $badges,
        ];
    }

    /** @return array<string, mixed> */
    public function lecturer(User $lecturer): array
    {
        $supervisionIds = Supervision::query()
            ->where('lecturer_id', $lecturer->getKey())
            ->where('status', SupervisionStatus::Active)
            ->pluck('id')
            ->all();

        $today = Carbon::now()->startOfDay();
        $agenda = GuidanceSession::query()
            ->with(['supervision.student'])
            ->whereIn('supervision_id', $supervisionIds)
            ->whereBetween('scheduled_at', [$today, $today->copy()->endOfDay()])
            ->whereIn('status', [
                GuidanceSessionStatus::Approved->value,
                GuidanceSessionStatus::Rescheduled->value,
            ])
            ->orderBy('scheduled_at')
            ->get()
            ->map(fn (GuidanceSession $session): array => [
                'id' => $session->getRouteKey(),
                'student_name' => $session->supervision->student->name,
                'topic' => $session->topic,
                'scheduled_at' => $session->scheduled_at->toISOString(),
                'status' => $session->status->value,
            ]);

        return [
            'active_students' => Supervision::query()
                ->where('lecturer_id', $lecturer->getKey())
                ->where('status', SupervisionStatus::Active)
                ->distinct('student_id')
                ->count('student_id'),
            'pending_sessions' => GuidanceSession::query()
                ->whereIn('supervision_id', $supervisionIds)
                ->where('status', GuidanceSessionStatus::Pending->value)
                ->count(),
            'submitted_notes' => GuidanceNote::query()
                ->withoutGlobalScopes()
                ->whereIn('supervision_id', $supervisionIds)
                ->where('verification_status', VerificationStatus::Submitted->value)
                ->count(),
            'pending_documents' => GuidanceDocument::query()
                ->withoutGlobalScopes()
                ->whereIn('supervision_id', $supervisionIds)
                ->whereIn('review_status', ['submitted', 'under_review'])
                ->count(),
            'today_agenda' => $agenda,
            'badges' => $this->badges->for($lecturer),
        ];
    }

    /** @return Collection<int, array{supervision_id: string, student: array{id: string|null, name: string, identity_number: string|null}, role_type: string, thesis_title: string, verified_sessions: int, minimum_sessions: int, defense_eligible: bool, last_guidance_at: string|null, is_passive: bool}> */
    public function lecturerDirectory(User $lecturer): Collection
    {
        $supervisions = Supervision::query()
            ->with(['student', 'guidanceNotes'])
            ->where('lecturer_id', $lecturer->getKey())
            ->where('status', SupervisionStatus::Active)
            ->get();

        return $supervisions->map(function (Supervision $supervision): array {
            $verified = $supervision->guidanceNotes
                ->filter(fn (GuidanceNote $note): bool => $note->verification_status === VerificationStatus::Verified)
                ->count();
            $lastGuidance = GuidanceSession::query()
                ->where('supervision_id', $supervision->getKey())
                ->whereIn('status', [
                    GuidanceSessionStatus::Completed->value,
                    GuidanceSessionStatus::Approved->value,
                ])
                ->where('scheduled_at', '<=', now())
                ->max('scheduled_at');
            $lastGuidanceAt = is_string($lastGuidance) ? Carbon::parse($lastGuidance) : null;

            return [
                'supervision_id' => (string) $supervision->getRouteKey(),
                'student' => [
                    'id' => $supervision->student->public_uuid,
                    'name' => $supervision->student->name,
                    'identity_number' => $supervision->student->identity_number,
                ],
                'role_type' => $supervision->role_type->value,
                'thesis_title' => $supervision->thesis_title,
                'verified_sessions' => $verified,
                'minimum_sessions' => $supervision->minimum_sessions,
                'defense_eligible' => $verified >= $supervision->minimum_sessions,
                'last_guidance_at' => $lastGuidanceAt?->toISOString(),
                'is_passive' => $lastGuidanceAt === null || $lastGuidanceAt->lt(now()->subDays(self::PASSIVE_DAYS)),
            ];
        });
    }
}
