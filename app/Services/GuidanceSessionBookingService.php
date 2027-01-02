<?php

namespace App\Services;

use App\Domain\Scheduling\AvailabilityWindow;
use App\Domain\Scheduling\GuidanceSessionStateMachine;
use App\Domain\Scheduling\SchedulingErrorCode;
use App\Domain\Scheduling\SchedulingRuleService;
use App\Domain\Scheduling\SessionTransitionData;
use App\Domain\Scheduling\TimeInterval;
use App\Enums\GuidanceMode;
use App\Enums\GuidanceSessionDecision;
use App\Enums\GuidanceSessionStatus;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Models\GuidanceSession;
use App\Models\LecturerAvailability;
use App\Models\LecturerAvailabilityException;
use App\Models\Supervision;
use App\Models\User;
use App\Notifications\PortalEventNotification;
use DateTimeInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

final class GuidanceSessionBookingService
{
    public function __construct(
        private readonly SchedulingRuleService $rules,
        private readonly GuidanceSessionStateMachine $stateMachine,
        private readonly SchedulingIdempotencyService $idempotency,
        private readonly AuditLogService $audit,
    ) {}

    /** @param array<string, mixed> $input */
    public function create(User $student, string $supervisionId, array $input, string $idempotencyKey): GuidanceSession
    {
        return DB::transaction(function () use ($student, $supervisionId, $input, $idempotencyKey): GuidanceSession {
            $this->idempotency->assertKey($idempotencyKey);
            $actor = User::query()->whereKey($student->getKey())->lockForUpdate()->firstOrFail();
            $payload = ['supervision_id' => $supervisionId, ...$input];
            $existing = $this->idempotency->assertReusable(
                $this->idempotency->find($actor, 'session_create', $idempotencyKey, true),
                $payload,
            );

            if ($existing instanceof GuidanceSession) {
                return $existing;
            }

            /** @var Supervision $supervision */
            $supervision = Supervision::query()
                ->withoutGlobalScopes()
                ->lockForUpdate()
                ->whereKey($supervisionId)
                ->firstOrFail();

            if ($supervision->student_id !== $actor->getKey()) {
                throw new SchedulingDomainException(SchedulingErrorCode::SupervisionInactive, 'The supervision does not belong to this student.');
            }

            $this->rules->assertSupervisionActive($supervision->status);
            $scheduledAt = $this->parseScheduledAt((string) $input['scheduled_at']);
            $duration = (int) ($input['duration_minutes'] ?? 30);
            $this->rules->assertDuration($duration);
            $endAt = $scheduledAt->copy()->addMinutes($duration);

            $availability = $this->availabilityFor($supervision, $scheduledAt, $endAt);
            $this->rules->assertAvailabilityMatch(
                new AvailabilityWindow($availability->day_of_week, $availability->start_time, $availability->end_time, $this->schedulingTimezone()),
                $scheduledAt,
                $endAt,
            );

            $this->rules->assertQuotaAvailable(
                $availability->max_quota,
                $this->bookedCount($availability, $scheduledAt),
            );
            $this->assertNoLecturerOverlap($supervision->lecturer_id, $scheduledAt, $endAt);

            $session = GuidanceSession::query()->create([
                'supervision_id' => $supervision->getKey(),
                'created_by' => $actor->getKey(),
                'availability_id' => $availability->getKey(),
                'topic' => (string) $input['topic'],
                'agenda_notes' => $input['agenda_notes'] ?? null,
                'scheduled_at' => $scheduledAt,
                'duration_minutes' => $duration,
                'mode' => $input['mode'] instanceof GuidanceMode ? $input['mode'] : GuidanceMode::from((string) $input['mode']),
                'location_or_url' => (string) $input['location_or_url'],
                'status' => GuidanceSessionStatus::Pending,
                'idempotency_key' => $idempotencyKey,
            ]);

            $this->idempotency->remember($actor, 'session_create', $idempotencyKey, $payload, $session);
            $this->audit->record($actor->getKey(), $session, 'guidance_session_booked', null, [
                'supervision_id' => $supervision->getKey(),
                'scheduled_at' => $scheduledAt->toISOString(),
                'status' => GuidanceSessionStatus::Pending->value,
            ]);
            $supervision->loadMissing('lecturer');
            $supervision->lecturer->notify(new PortalEventNotification(
                'guidance_session_booked',
                'Sesi bimbingan baru',
                $actor->name.' mengajukan sesi "'.$session->topic.'" pada '.$scheduledAt->format('d-m-Y H:i').'.',
                'guidance_session',
                (string) $session->getKey(),
            ));

            return $session;
        });
    }

    /** @param array<string, mixed> $input */
    public function decide(User $lecturer, GuidanceSession|string $session, GuidanceSessionDecision|string $decision, array $input, string $idempotencyKey): GuidanceSession
    {
        return DB::transaction(function () use ($lecturer, $session, $decision, $input, $idempotencyKey): GuidanceSession {
            $this->idempotency->assertKey($idempotencyKey);
            $actor = $this->lockUser($lecturer);
            $sessionId = $session instanceof GuidanceSession ? $session->getKey() : $session;
            $payload = ['session_id' => $sessionId, 'decision' => $decision instanceof GuidanceSessionDecision ? $decision->value : $decision, ...$input];
            $existing = $this->idempotency->assertReusable(
                $this->idempotency->find($actor, 'session_decide', $idempotencyKey, true),
                $payload,
            );

            if ($existing instanceof GuidanceSession) {
                return $existing;
            }

            $guidanceSession = $this->lockSession($sessionId);
            $guidanceSession->load('supervision');
            if ($guidanceSession->supervision->lecturer_id !== $actor->getKey()) {
                throw new SchedulingDomainException(SchedulingErrorCode::InvalidStateTransition, 'The session does not belong to this lecturer.');
            }

            $target = $decision instanceof GuidanceSessionDecision ? $decision->value : $decision;
            $targetStatus = GuidanceSessionStatus::from($target);
            $context = $targetStatus === GuidanceSessionStatus::Rescheduled
                ? SessionTransitionData::forReschedule($this->parseScheduledAt((string) ($input['rescheduled_at'] ?? '')), now(), $input['status_reason'] ?? null)
                : (($input['status_reason'] ?? null) === null ? null : SessionTransitionData::withReason((string) $input['status_reason']));
            $this->stateMachine->assertTransition($guidanceSession->status, $targetStatus, $context);
            $beforeStatus = $guidanceSession->status->value;
            $beforeScheduledAt = $guidanceSession->scheduled_at->toISOString();

            $guidanceSession->forceFill([
                'status' => $targetStatus,
                'status_reason' => $input['status_reason'] ?? null,
                'decided_by' => $actor->getKey(),
                'decided_at' => now(),
            ]);

            if ($targetStatus === GuidanceSessionStatus::Rescheduled) {
                $rescheduledAt = $this->parseScheduledAt((string) $input['rescheduled_at']);
                $duration = (int) ($input['duration_minutes'] ?? $guidanceSession->duration_minutes);
                $rescheduledEnd = $rescheduledAt->copy()->addMinutes($duration);
                $availability = $this->availabilityFor($guidanceSession->supervision, $rescheduledAt, $rescheduledEnd);
                $this->rules->assertDuration($duration);
                $this->rules->assertAvailabilityMatch(
                    new AvailabilityWindow($availability->day_of_week, $availability->start_time, $availability->end_time, $this->schedulingTimezone()),
                    $rescheduledAt,
                    $rescheduledEnd,
                );
                $this->rules->assertQuotaAvailable(
                    $availability->max_quota,
                    $this->bookedCount($availability, $rescheduledAt, $guidanceSession->getKey()),
                );
                $this->assertNoLecturerOverlap(
                    $guidanceSession->supervision->lecturer_id,
                    $rescheduledAt,
                    $rescheduledEnd,
                    $guidanceSession->getKey(),
                );

                $guidanceSession->scheduled_at = $rescheduledAt;
                $guidanceSession->duration_minutes = $duration;
                $guidanceSession->availability_id = $availability->getKey();
                $guidanceSession->reminder_24h_sent_at = null;
                $guidanceSession->reminder_1h_sent_at = null;
                if (isset($input['mode'])) {
                    $guidanceSession->mode = $input['mode'] instanceof GuidanceMode ? $input['mode'] : GuidanceMode::from((string) $input['mode']);
                }
                if (isset($input['location_or_url'])) {
                    $guidanceSession->location_or_url = (string) $input['location_or_url'];
                }
            }

            $guidanceSession->save();
            $this->idempotency->remember($actor, 'session_decide', $idempotencyKey, $payload, $guidanceSession);
            $this->audit->record($actor->getKey(), $guidanceSession, 'guidance_session_decided', [
                'status' => $beforeStatus,
                'scheduled_at' => $beforeScheduledAt,
            ], [
                'status' => $targetStatus->value,
                'scheduled_at' => $guidanceSession->scheduled_at->toISOString(),
            ]);
            $guidanceSession->supervision->loadMissing('student');
            $guidanceSession->supervision->student->notify(new PortalEventNotification(
                'guidance_session_decided',
                'Status sesi bimbingan diperbarui',
                'Sesi "'.$guidanceSession->topic.'" berstatus '.$targetStatus->value.'.',
                'guidance_session',
                (string) $guidanceSession->getKey(),
            ));

            return $guidanceSession->refresh();
        });
    }

    public function cancel(User $student, GuidanceSession|string $session, ?string $reason, string $idempotencyKey): GuidanceSession
    {
        return DB::transaction(function () use ($student, $session, $reason, $idempotencyKey): GuidanceSession {
            $actor = $this->lockUser($student);
            $sessionId = $session instanceof GuidanceSession ? $session->getKey() : $session;
            $payload = ['session_id' => $sessionId, 'reason' => $reason];

            $this->idempotency->assertKey($idempotencyKey);
            $existing = $this->idempotency->assertReusable(
                $this->idempotency->find($actor, 'session_cancel', $idempotencyKey, true),
                $payload,
            );

            if ($existing instanceof GuidanceSession) {
                return $existing;
            }

            $guidanceSession = $this->lockSession($sessionId);
            $guidanceSession->load('supervision');

            if ($guidanceSession->supervision->student_id !== $actor->getKey()) {
                throw new SchedulingDomainException(SchedulingErrorCode::InvalidStateTransition, 'The session does not belong to this student.');
            }

            $this->rules->assertStudentCancellationAllowed($guidanceSession->status, $guidanceSession->scheduled_at, now());
            $this->stateMachine->assertTransition($guidanceSession->status, GuidanceSessionStatus::Cancelled);
            $beforeStatus = $guidanceSession->status->value;
            $guidanceSession->forceFill(['status' => GuidanceSessionStatus::Cancelled, 'status_reason' => $reason])->save();
            $this->audit->record($actor->getKey(), $guidanceSession, 'guidance_session_cancelled', [
                'status' => $beforeStatus,
            ], [
                'status' => GuidanceSessionStatus::Cancelled->value,
                'reason' => $reason,
            ]);
            $guidanceSession->supervision->loadMissing('lecturer');
            $guidanceSession->supervision->lecturer->notify(new PortalEventNotification(
                'guidance_session_cancelled',
                'Sesi bimbingan dibatalkan',
                'Mahasiswa '.$actor->name.' membatalkan sesi "'.$guidanceSession->topic.'".',
                'guidance_session',
                (string) $guidanceSession->getKey(),
            ));

            $guidanceSession = $guidanceSession->refresh();
            $this->idempotency->remember($actor, 'session_cancel', $idempotencyKey, $payload, $guidanceSession);

            return $guidanceSession;
        });
    }

    public function cancelByLecturer(User $lecturer, GuidanceSession|string $session, string $reason, string $idempotencyKey): GuidanceSession
    {
        return DB::transaction(function () use ($lecturer, $session, $reason, $idempotencyKey): GuidanceSession {
            $actor = $this->lockUser($lecturer);
            $sessionId = $session instanceof GuidanceSession ? $session->getKey() : $session;
            $trimmedReason = trim($reason);

            if ($trimmedReason === '') {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::InvalidStateTransition,
                    'A reason is required when cancelling a session.',
                );
            }

            $payload = ['session_id' => $sessionId, 'reason' => $trimmedReason];
            $this->idempotency->assertKey($idempotencyKey);
            $existing = $this->idempotency->assertReusable(
                $this->idempotency->find($actor, 'session_cancel_lecturer', $idempotencyKey, true),
                $payload,
            );

            if ($existing instanceof GuidanceSession) {
                return $existing;
            }

            $guidanceSession = $this->lockSession($sessionId);
            $guidanceSession->load('supervision');

            if ($guidanceSession->supervision->lecturer_id !== $actor->getKey()) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::InvalidStateTransition,
                    'The session does not belong to this lecturer.',
                );
            }

            $this->stateMachine->assertTransition($guidanceSession->status, GuidanceSessionStatus::Cancelled);
            $beforeStatus = $guidanceSession->status->value;
            $guidanceSession->forceFill([
                'status' => GuidanceSessionStatus::Cancelled,
                'status_reason' => $trimmedReason,
                'decided_by' => $actor->getKey(),
                'decided_at' => now(),
            ])->save();

            $this->audit->record($actor->getKey(), $guidanceSession, 'guidance_session_cancelled_by_lecturer', [
                'status' => $beforeStatus,
            ], [
                'status' => GuidanceSessionStatus::Cancelled->value,
                'reason' => $trimmedReason,
            ]);

            $guidanceSession->supervision->loadMissing('student');
            $guidanceSession->supervision->student->notify(new PortalEventNotification(
                'guidance_session_cancelled',
                'Sesi bimbingan dibatalkan dosen',
                'Dosen '.$actor->name.' membatalkan sesi "'.$guidanceSession->topic.'". Alasan: '.$trimmedReason,
                'guidance_session',
                (string) $guidanceSession->getKey(),
            ));

            $guidanceSession = $guidanceSession->refresh();
            $this->idempotency->remember($actor, 'session_cancel_lecturer', $idempotencyKey, $payload, $guidanceSession);

            return $guidanceSession;
        });
    }

    public function expirePending(?DateTimeInterface $now = null): int
    {
        $now ??= now();

        return DB::transaction(function () use ($now): int {
            if (DB::connection()->getDriverName() === 'pgsql') {
                DB::selectOne("SELECT set_config('app.current_user_role', 'admin', true)");
            }

            $sessions = GuidanceSession::query()
                ->where('status', GuidanceSessionStatus::Pending)
                ->where('scheduled_at', '<', $now)
                ->lockForUpdate()
                ->get();

            foreach ($sessions as $session) {
                $session->forceFill([
                    'status' => GuidanceSessionStatus::Expired,
                    'status_reason' => 'The pending session passed its scheduled time.',
                ])->save();
            }

            return $sessions->count();
        });
    }

    private function lockUser(User $user): User
    {
        $actor = User::query()->whereKey($user->getKey())->lockForUpdate()->first();

        if (! $actor instanceof User) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::ResourceNotFound,
                'The authenticated user was not found.',
            );
        }

        return $actor;
    }

    private function lockSession(string $sessionId): GuidanceSession
    {
        $session = GuidanceSession::query()->whereKey($sessionId)->lockForUpdate()->first();

        if (! $session instanceof GuidanceSession) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::ResourceNotFound,
                'The guidance session was not found.',
            );
        }

        return $session;
    }

    private function parseScheduledAt(string $value): Carbon
    {
        return Carbon::parse($value)->setTimezone($this->schedulingTimezone());
    }

    private function schedulingTimezone(): string
    {
        return (string) config('app.timezone', 'UTC');
    }

    private function availabilityFor(Supervision $supervision, Carbon $start, Carbon $end): LecturerAvailability
    {
        $localStart = $start->copy()->setTimezone($this->schedulingTimezone());
        $localEnd = $end->copy()->setTimezone($this->schedulingTimezone());
        $isException = LecturerAvailabilityException::query()
            ->where('lecturer_id', $supervision->lecturer_id)
            ->whereDate('exception_date', $localStart->toDateString())
            ->exists();
        if ($isException) {
            throw new SchedulingDomainException(SchedulingErrorCode::AvailabilityMismatch, 'The lecturer is unavailable on the requested date.');
        }

        $availability = LecturerAvailability::query()
            ->where('lecturer_id', $supervision->lecturer_id)
            ->where('day_of_week', $localStart->dayOfWeekIso)
            ->where('is_active', true)
            ->get()
            ->first(function (LecturerAvailability $candidate) use ($localStart, $localEnd): bool {
                return $this->rules->matchesAvailability(
                    new AvailabilityWindow($candidate->day_of_week, $candidate->start_time, $candidate->end_time, $this->schedulingTimezone()),
                    $localStart,
                    $localEnd,
                );
            });

        if (! $availability instanceof LecturerAvailability) {
            throw new SchedulingDomainException(SchedulingErrorCode::AvailabilityMismatch, 'No active lecturer availability matches the requested time.');
        }

        // Students cannot take FOR UPDATE locks on lecturer rows under RLS.
        // A transaction-scoped advisory lock serializes bookings per availability
        // without widening any row policy.
        if (DB::connection()->getDriverName() === 'pgsql') {
            DB::selectOne('SELECT pg_advisory_xact_lock(hashtext(?))', [(string) $availability->getKey()]);
        }

        return $availability;
    }

    private function bookedCount(LecturerAvailability $availability, Carbon $scheduledAt, ?string $excludeSessionId = null): int
    {
        $localScheduledAt = $scheduledAt->copy()->setTimezone($this->schedulingTimezone());
        $query = GuidanceSession::query()
            ->withoutGlobalScopes()
            ->where('availability_id', $availability->getKey())
            ->whereDate('scheduled_at', $localScheduledAt->toDateString())
            ->whereIn('status', [GuidanceSessionStatus::Pending, GuidanceSessionStatus::Approved, GuidanceSessionStatus::Rescheduled]);

        if ($excludeSessionId !== null) {
            $query->where($query->getModel()->getKeyName(), '!=', $excludeSessionId);
        }

        if (DB::connection()->getDriverName() === 'pgsql') {
            // RLS hides other students' sessions, so read the aggregate
            // occupancy counter instead of widening session policies.
            $count = DB::table('availability_occupancy')
                ->where('availability_id', $availability->getKey())
                ->where('local_date', $localScheduledAt->toDateString())
                ->value('booked_count');
            $booked = (int) ($count ?? 0);

            if ($excludeSessionId !== null && $this->occupiesSlot($excludeSessionId, $availability, $localScheduledAt)) {
                $booked = max(0, $booked - 1);
            }

            return $booked;
        }

        return $query->count();
    }

    private function occupiesSlot(string $sessionId, LecturerAvailability $availability, Carbon $scheduledAt): bool
    {
        return GuidanceSession::query()
            ->withoutGlobalScopes()
            ->whereKey($sessionId)
            ->where('availability_id', $availability->getKey())
            ->whereDate('scheduled_at', $scheduledAt->toDateString())
            ->whereIn('status', [GuidanceSessionStatus::Pending, GuidanceSessionStatus::Approved, GuidanceSessionStatus::Rescheduled])
            ->exists();
    }

    private function assertNoLecturerOverlap(int $lecturerId, Carbon $start, Carbon $end, ?string $excludeSessionId = null): void
    {
        $sessions = GuidanceSession::query()
            ->withoutGlobalScopes()
            ->whereIn('status', [GuidanceSessionStatus::Pending, GuidanceSessionStatus::Approved, GuidanceSessionStatus::Rescheduled])
            ->whereHas('supervision', fn ($query) => $query->withoutGlobalScopes()->where('lecturer_id', $lecturerId))
            ->when($excludeSessionId !== null, fn ($query) => $query->where($query->getModel()->getKeyName(), '!=', $excludeSessionId))
            ->lockForUpdate()
            ->get(['scheduled_at', 'duration_minutes']);

        foreach ($sessions as $existing) {
            $this->rules->assertNoOverlap(
                new TimeInterval($start, $end),
                new TimeInterval($existing->scheduled_at, $existing->scheduled_at->copy()->addMinutes($existing->duration_minutes)),
            );
        }
    }
}
