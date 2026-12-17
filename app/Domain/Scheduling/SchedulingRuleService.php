<?php

namespace App\Domain\Scheduling;

use App\Enums\GuidanceSessionStatus;
use App\Enums\SupervisionStatus;
use App\Exceptions\Domain\SchedulingDomainException;
use DateTimeInterface;

final class SchedulingRuleService
{
    public function __construct(
        private readonly ScheduleOverlapEvaluator $overlapEvaluator = new ScheduleOverlapEvaluator,
        private readonly DurationBounds $durationBounds = new DurationBounds,
        private readonly StudentCancellationRule $cancellationRule = new StudentCancellationRule,
        private readonly QuotaCalculator $quotaCalculator = new QuotaCalculator,
    ) {}

    public function isSupervisionActive(SupervisionStatus|string $status): bool
    {
        return $status instanceof SupervisionStatus
            ? $status === SupervisionStatus::Active
            : $status === SupervisionStatus::Active->value;
    }

    public function assertSupervisionActive(SupervisionStatus|string $status): void
    {
        if ($this->isSupervisionActive($status)) {
            return;
        }

        throw new SchedulingDomainException(
            SchedulingErrorCode::SupervisionInactive,
            'Scheduling requires an active supervision relationship.',
        );
    }

    public function isDurationValid(int $durationMinutes): bool
    {
        return $this->durationBounds->isValid($durationMinutes);
    }

    public function assertDuration(int $durationMinutes): void
    {
        $this->durationBounds->assertValid($durationMinutes);
    }

    public function matchesAvailability(
        AvailabilityWindow $availability,
        DateTimeInterface $scheduledAt,
        ?DateTimeInterface $sessionEnd = null,
    ): bool {
        if ($sessionEnd === null) {
            return $availability->matches($scheduledAt);
        }

        return $availability->containsInterval(new TimeInterval($scheduledAt, $sessionEnd));
    }

    public function assertAvailabilityMatch(
        AvailabilityWindow $availability,
        DateTimeInterface $scheduledAt,
        ?DateTimeInterface $sessionEnd = null,
    ): void {
        if ($this->matchesAvailability($availability, $scheduledAt, $sessionEnd)) {
            return;
        }

        throw new SchedulingDomainException(
            SchedulingErrorCode::AvailabilityMismatch,
            'The requested session does not fit the lecturer availability window.',
        );
    }

    public function hasOverlap(TimeInterval $first, TimeInterval $second): bool
    {
        return $this->overlapEvaluator->overlaps($first, $second);
    }

    public function assertNoOverlap(TimeInterval $first, TimeInterval $second): void
    {
        if (! $this->hasOverlap($first, $second)) {
            return;
        }

        throw new SchedulingDomainException(
            SchedulingErrorCode::SlotConflict,
            'The requested session interval overlaps an existing session.',
        );
    }

    public function isStudentCancellationAllowed(
        GuidanceSessionStatus|string $status,
        DateTimeInterface $scheduledAt,
        DateTimeInterface $now,
    ): bool {
        return $this->isSessionStatus($status, GuidanceSessionStatus::Pending)
            || ($this->isSessionStatus($status, GuidanceSessionStatus::Approved)
                && $this->cancellationRule->isAllowed($scheduledAt, $now));
    }

    public function assertStudentCancellationAllowed(
        GuidanceSessionStatus|string $status,
        DateTimeInterface $scheduledAt,
        DateTimeInterface $now,
    ): void {
        if ($this->isSessionStatus($status, GuidanceSessionStatus::Pending)) {
            return;
        }

        if (! $this->isSessionStatus($status, GuidanceSessionStatus::Approved)) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                'Only a pending or approved session can be cancelled by a student.',
            );
        }

        $this->cancellationRule->assertAllowed($scheduledAt, $now);
    }

    public function remainingQuota(int $maxQuota, int $bookedCount): int
    {
        return $this->quotaCalculator->remaining($maxQuota, $bookedCount);
    }

    public function hasQuotaRemaining(int $maxQuota, int $bookedCount): bool
    {
        return $this->quotaCalculator->hasRemaining($maxQuota, $bookedCount);
    }

    public function assertQuotaAvailable(int $maxQuota, int $bookedCount): void
    {
        $this->quotaCalculator->assertAvailable($maxQuota, $bookedCount);
    }

    private function isSessionStatus(GuidanceSessionStatus|string $status, GuidanceSessionStatus $expected): bool
    {
        return $status instanceof GuidanceSessionStatus
            ? $status === $expected
            : $status === $expected->value;
    }
}
