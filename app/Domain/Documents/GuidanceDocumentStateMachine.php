<?php

namespace App\Domain\Documents;

use App\Enums\DocumentReviewStatus;
use App\Exceptions\Domain\DocumentDomainException;

/**
 * Pure review transitions for a guidance document stage.
 */
final class GuidanceDocumentStateMachine
{
    /** @var array<string, list<DocumentReviewStatus>> */
    private const array TRANSITIONS = [
        'submitted' => [DocumentReviewStatus::UnderReview, DocumentReviewStatus::RevisionNeeded, DocumentReviewStatus::Approved],
        'under_review' => [DocumentReviewStatus::RevisionNeeded, DocumentReviewStatus::Approved],
        'revision_needed' => [DocumentReviewStatus::Submitted],
        'approved' => [],
    ];

    public function assertTransition(DocumentReviewStatus|string $from, DocumentReviewStatus|string $to): void
    {
        $fromStatus = $this->status($from);
        $toStatus = $this->status($to);
        $allowed = self::TRANSITIONS[$fromStatus->value];

        if (! in_array($toStatus, $allowed, true)) {
            throw new DocumentDomainException(
                $fromStatus === DocumentReviewStatus::Approved
                    ? DocumentErrorCode::ApprovedLocked
                    : DocumentErrorCode::InvalidVersion,
                sprintf('Guidance document cannot transition from %s to %s.', $fromStatus->value, $toStatus->value),
            );
        }
    }

    private function status(DocumentReviewStatus|string $status): DocumentReviewStatus
    {
        if ($status instanceof DocumentReviewStatus) {
            return $status;
        }

        $parsed = DocumentReviewStatus::tryFrom($status);

        if ($parsed === null) {
            throw new DocumentDomainException(
                DocumentErrorCode::InvalidVersion,
                sprintf('Unknown document review status [%s].', $status),
            );
        }

        return $parsed;
    }
}
