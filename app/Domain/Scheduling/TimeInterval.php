<?php

namespace App\Domain\Scheduling;

use DateTimeImmutable;
use DateTimeInterface;
use InvalidArgumentException;

final readonly class TimeInterval
{
    public DateTimeImmutable $start;

    public DateTimeImmutable $end;

    public function __construct(DateTimeInterface $start, DateTimeInterface $end)
    {
        $normalizedStart = DateTimeImmutable::createFromInterface($start);
        $normalizedEnd = DateTimeImmutable::createFromInterface($end);

        if ($normalizedEnd <= $normalizedStart) {
            throw new InvalidArgumentException('An interval end must be after its start.');
        }

        $this->start = $normalizedStart;
        $this->end = $normalizedEnd;
    }

    public function overlaps(self $other): bool
    {
        return $this->start < $other->end && $other->start < $this->end;
    }

    public function contains(DateTimeInterface $instant): bool
    {
        $normalized = DateTimeImmutable::createFromInterface($instant);

        return $this->start <= $normalized && $normalized < $this->end;
    }

    public function durationSeconds(): int
    {
        return $this->end->getTimestamp() - $this->start->getTimestamp();
    }
}
