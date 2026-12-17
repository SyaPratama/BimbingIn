<?php

namespace App\Domain\Scheduling;

use DateTimeImmutable;
use DateTimeInterface;

final readonly class SessionTransitionData
{
    public ?DateTimeImmutable $rescheduledAt;

    public ?DateTimeImmutable $now;

    public function __construct(
        public ?string $reason = null,
        ?DateTimeInterface $rescheduledAt = null,
        ?DateTimeInterface $now = null,
    ) {
        $this->rescheduledAt = $rescheduledAt === null
            ? null
            : DateTimeImmutable::createFromInterface($rescheduledAt);
        $this->now = $now === null
            ? null
            : DateTimeImmutable::createFromInterface($now);
    }

    public static function withReason(string $reason): self
    {
        return new self(reason: $reason);
    }

    public static function forReschedule(
        DateTimeInterface $rescheduledAt,
        DateTimeInterface $now,
        ?string $reason = null,
    ): self {
        return new self($reason, $rescheduledAt, $now);
    }
}
