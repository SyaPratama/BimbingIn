<?php

namespace App\Services;

use App\Enums\GuidanceSessionStatus;
use App\Enums\VerificationStatus;
use App\Models\GuidanceDocument;
use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

/**
 * Aggregates the small, read-only counters shared by dashboards and badge metadata.
 */
final class PortalBadgeService
{
    /** @return array{pending_schedules: int, unverified_notes: int, pending_documents: int, unread_notifications: int} */
    public function for(User $user): array
    {
        $supervisionIds = $this->supervisionIds($user);

        return [
            'pending_schedules' => $this->pendingSchedules($supervisionIds),
            'unverified_notes' => $this->unverifiedNotes($supervisionIds),
            'pending_documents' => $this->pendingDocuments($supervisionIds),
            'unread_notifications' => $user->unreadNotifications()->count(),
        ];
    }

    /** @return array<int, string> */
    private function supervisionIds(User $user): array
    {
        return Supervision::query()
            ->withoutGlobalScopes()
            ->where(fn (Builder $query) => $query
                ->where('student_id', $user->getKey())
                ->orWhere('lecturer_id', $user->getKey()))
            ->pluck('id')
            ->map(static fn (mixed $id): string => (string) $id)
            ->all();
    }

    /** @param array<int, string> $supervisionIds */
    private function pendingSchedules(array $supervisionIds): int
    {
        return GuidanceSession::query()
            ->withoutGlobalScopes()
            ->whereIn('supervision_id', $supervisionIds)
            ->where('status', GuidanceSessionStatus::Pending->value)
            ->count();
    }

    /** @param array<int, string> $supervisionIds */
    private function unverifiedNotes(array $supervisionIds): int
    {
        return GuidanceNote::query()
            ->withoutGlobalScopes()
            ->whereIn('supervision_id', $supervisionIds)
            ->where('verification_status', VerificationStatus::Submitted->value)
            ->count();
    }

    /** @param array<int, string> $supervisionIds */
    private function pendingDocuments(array $supervisionIds): int
    {
        return GuidanceDocument::query()
            ->withoutGlobalScopes()
            ->whereIn('supervision_id', $supervisionIds)
            ->whereIn('review_status', ['submitted', 'under_review'])
            ->count();
    }
}
