<?php

namespace App\Domain\Scheduling;

use App\Exceptions\Domain\SchedulingDomainException;
use DateTimeImmutable;
use DateTimeInterface;

final readonly class StudentCancellationRule
{
    public function __construct(public int $cutoffHours = 24)
    {
        if ($this->cutoffHours < 0) {
            throw new \InvalidArgumentException('Cancellation cutoff hours cannot be negative.');
        }
    }

    public function isAllowed(DateTimeInterface $scheduledAt, DateTimeInterface $now): bool
    {
        $cutoff = DateTimeImmutable::createFromInterface($now)->modify(sprintf('+%d hours', $this->cutoffHours));

        return DateTimeImmutable::createFromInterface($scheduledAt) >= $cutoff;
    }

    public function assertAllowed(DateTimeInterface $scheduledAt, DateTimeInterface $now): void
    {
        if ($this->isAllowed($scheduledAt, $now)) {
            return;
        }

        throw new SchedulingDomainException(
            SchedulingErrorCode::SessionCancellationCutoff,
            sprintf(
                'A student may cancel only at least %d hours before the session starts.',
                $this->cutoffHours,
            ),
        );
    }
}
