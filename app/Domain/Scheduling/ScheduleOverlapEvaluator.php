<?php

namespace App\Domain\Scheduling;

use App\Exceptions\Domain\SchedulingDomainException;
use DateTimeInterface;

final class ScheduleOverlapEvaluator
{
    public function hasOverlap(
        DateTimeInterface $firstStart,
        DateTimeInterface $firstEnd,
        DateTimeInterface $secondStart,
        DateTimeInterface $secondEnd,
    ): bool {
        return (new TimeInterval($firstStart, $firstEnd))->overlaps(
            new TimeInterval($secondStart, $secondEnd),
        );
    }

    public function overlaps(TimeInterval $first, TimeInterval $second): bool
    {
        return $first->overlaps($second);
    }

    public function assertNoOverlap(
        DateTimeInterface $firstStart,
        DateTimeInterface $firstEnd,
        DateTimeInterface $secondStart,
        DateTimeInterface $secondEnd,
    ): void {
        if (! $this->hasOverlap($firstStart, $firstEnd, $secondStart, $secondEnd)) {
            return;
        }

        throw new SchedulingDomainException(
            SchedulingErrorCode::SlotConflict,
            'The requested session interval overlaps an existing session.',
        );
    }
}
