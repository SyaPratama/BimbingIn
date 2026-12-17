<?php

namespace App\Domain\Scheduling;

use App\Enums\GuidanceSessionStatus;
use App\Exceptions\Domain\SchedulingDomainException;

final class GuidanceSessionStateMachine
{
    /** @var array<string, list<GuidanceSessionStatus>> */
    private const array TRANSITIONS = [
        'pending' => [
            GuidanceSessionStatus::Approved,
            GuidanceSessionStatus::Rejected,
            GuidanceSessionStatus::Rescheduled,
            GuidanceSessionStatus::Cancelled,
            GuidanceSessionStatus::Expired,
        ],
        'approved' => [
            GuidanceSessionStatus::Cancelled,
            GuidanceSessionStatus::Completed,
            GuidanceSessionStatus::NoShow,
        ],
        'rejected' => [],
        'rescheduled' => [],
        'completed' => [],
        'cancelled' => [],
        'expired' => [],
        'no_show' => [],
    ];

    public function canTransition(
        GuidanceSessionStatus|string $from,
        GuidanceSessionStatus|string $to,
        ?SessionTransitionData $context = null,
    ): bool {
        try {
            $this->assertTransition($from, $to, $context);

            return true;
        } catch (SchedulingDomainException) {
            return false;
        }
    }

    public function assertTransition(
        GuidanceSessionStatus|string $from,
        GuidanceSessionStatus|string $to,
        ?SessionTransitionData $context = null,
    ): void {
        $fromStatus = $this->status($from);
        $toStatus = $this->status($to);
        $allowed = self::transitions()[$fromStatus->value] ?? [];

        if (! in_array($toStatus, $allowed, true)) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                sprintf(
                    'Session cannot transition from %s to %s.',
                    $fromStatus->value,
                    $toStatus->value,
                ),
            );
        }

        if (in_array($toStatus, [
            GuidanceSessionStatus::Rejected,
            GuidanceSessionStatus::Rescheduled,
            GuidanceSessionStatus::NoShow,
        ], true) && ! $this->hasReason($context?->reason)) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                sprintf('A reason is required when transitioning to %s.', $toStatus->value),
            );
        }

        if ($toStatus !== GuidanceSessionStatus::Rescheduled) {
            return;
        }

        $rescheduledAt = $context?->rescheduledAt;
        $now = $context?->now;

        if ($rescheduledAt === null || $now === null) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                'A rescheduled session requires a future scheduled datetime.',
            );
        }

        if ($rescheduledAt <= $now) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                'A rescheduled session must use a future scheduled datetime.',
            );
        }
    }

    /**
     * Return the target status after validating the transition and its context.
     *
     * The machine intentionally does not mutate an Eloquent model. A booking or
     * decision service can persist the returned status inside its transaction.
     */
    public function transition(
        GuidanceSessionStatus|string $from,
        GuidanceSessionStatus|string $to,
        ?SessionTransitionData $context = null,
    ): GuidanceSessionStatus {
        $this->assertTransition($from, $to, $context);

        return $this->status($to);
    }

    /**
     * @return list<GuidanceSessionStatus>
     */
    public function allowedTransitions(GuidanceSessionStatus|string $from): array
    {
        return self::transitions()[$this->status($from)->value] ?? [];
    }

    /** @return array<string, list<GuidanceSessionStatus>> */
    private static function transitions(): array
    {
        return self::TRANSITIONS;
    }

    private function hasReason(?string $reason): bool
    {
        return $reason !== null && trim($reason) !== '';
    }

    private function status(GuidanceSessionStatus|string $status): GuidanceSessionStatus
    {
        if ($status instanceof GuidanceSessionStatus) {
            return $status;
        }

        $normalized = GuidanceSessionStatus::tryFrom($status);

        if ($normalized !== null) {
            return $normalized;
        }

        throw new SchedulingDomainException(
            SchedulingErrorCode::InvalidStateTransition,
            sprintf('Unknown session status "%s".', $status),
        );
    }
}
