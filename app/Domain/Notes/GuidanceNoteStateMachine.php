<?php

namespace App\Domain\Notes;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Enums\VerificationStatus;
use App\Exceptions\Domain\SchedulingDomainException;

/**
 * Pure transition rules for a post-session guidance note.
 *
 * Persistence and actor/ownership checks belong to NoteVerificationService;
 * this class only validates adjacent state transitions and transition data.
 */
final class GuidanceNoteStateMachine
{
    /** @var array<string, list<VerificationStatus>> */
    private const array TRANSITIONS = [
        'draft' => [VerificationStatus::Submitted],
        'submitted' => [VerificationStatus::Verified, VerificationStatus::RevisionNeeded],
        'verified' => [],
        'revision_needed' => [VerificationStatus::Submitted],
    ];

    public function canTransition(
        VerificationStatus|string $from,
        VerificationStatus|string $to,
        ?string $lecturerFeedback = null,
    ): bool {
        try {
            $this->assertTransition($from, $to, $lecturerFeedback);

            return true;
        } catch (SchedulingDomainException) {
            return false;
        }
    }

    public function assertTransition(
        VerificationStatus|string $from,
        VerificationStatus|string $to,
        ?string $lecturerFeedback = null,
    ): void {
        $fromStatus = $this->status($from);
        $toStatus = $this->status($to);
        $allowed = self::TRANSITIONS[$fromStatus->value];

        if (! in_array($toStatus, $allowed, true)) {
            $code = $fromStatus === VerificationStatus::Verified
                ? SchedulingErrorCode::NoteVerifiedLocked
                : SchedulingErrorCode::InvalidStateTransition;

            throw new SchedulingDomainException(
                $code,
                sprintf(
                    'Guidance note cannot transition from %s to %s.',
                    $fromStatus->value,
                    $toStatus->value,
                ),
            );
        }

        if ($toStatus === VerificationStatus::RevisionNeeded
            && ($lecturerFeedback === null || trim($lecturerFeedback) === '')) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::NoteFeedbackRequired,
                'Lecturer feedback is required when requesting a revision.',
            );
        }
    }

    public function transition(
        VerificationStatus|string $from,
        VerificationStatus|string $to,
        ?string $lecturerFeedback = null,
    ): VerificationStatus {
        $this->assertTransition($from, $to, $lecturerFeedback);

        return $this->status($to);
    }

    /** @return list<VerificationStatus> */
    public function allowedTransitions(VerificationStatus|string $from): array
    {
        return self::TRANSITIONS[$this->status($from)->value];
    }

    private function status(VerificationStatus|string $status): VerificationStatus
    {
        if ($status instanceof VerificationStatus) {
            return $status;
        }

        $parsed = VerificationStatus::tryFrom($status);

        if ($parsed === null) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                sprintf('Unknown guidance note status [%s].', $status),
            );
        }

        return $parsed;
    }
}
