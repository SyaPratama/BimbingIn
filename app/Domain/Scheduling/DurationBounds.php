<?php

namespace App\Domain\Scheduling;

use App\Exceptions\Domain\SchedulingDomainException;
use InvalidArgumentException;

final readonly class DurationBounds
{
    public function __construct(
        public int $minimumMinutes = 15,
        public int $maximumMinutes = 180,
    ) {
        if ($this->minimumMinutes < 1 || $this->maximumMinutes < $this->minimumMinutes) {
            throw new InvalidArgumentException('Duration bounds must be positive and ordered.');
        }
    }

    public function contains(int $minutes): bool
    {
        return $minutes >= $this->minimumMinutes && $minutes <= $this->maximumMinutes;
    }

    public function isValid(int $minutes): bool
    {
        return $this->contains($minutes);
    }

    public function assertValid(int $minutes): void
    {
        if ($this->contains($minutes)) {
            return;
        }

        throw new SchedulingDomainException(
            SchedulingErrorCode::InvalidDuration,
            sprintf(
                'Session duration must be between %d and %d minutes.',
                $this->minimumMinutes,
                $this->maximumMinutes,
            ),
        );
    }
}
