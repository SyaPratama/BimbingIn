<?php

namespace App\Domain\Scheduling;

use App\Exceptions\Domain\SchedulingDomainException;
use InvalidArgumentException;

final class QuotaCalculator
{
    public function remaining(int $maxQuota, int $bookedCount): int
    {
        $this->assertInputs($maxQuota, $bookedCount);

        return max(0, $maxQuota - $bookedCount);
    }

    public function hasRemaining(int $maxQuota, int $bookedCount): bool
    {
        return $this->remaining($maxQuota, $bookedCount) > 0;
    }

    public function assertAvailable(int $maxQuota, int $bookedCount): void
    {
        if ($this->hasRemaining($maxQuota, $bookedCount)) {
            return;
        }

        throw new SchedulingDomainException(
            SchedulingErrorCode::SlotQuotaExceeded,
            'The lecturer availability quota is full for this slot.',
        );
    }

    private function assertInputs(int $maxQuota, int $bookedCount): void
    {
        if ($maxQuota < 1) {
            throw new InvalidArgumentException('Maximum quota must be greater than zero.');
        }

        if ($bookedCount < 0) {
            throw new InvalidArgumentException('Booked count cannot be negative.');
        }
    }
}
