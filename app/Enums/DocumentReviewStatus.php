<?php

namespace App\Enums;

enum DocumentReviewStatus: string
{
    case Submitted = 'submitted';
    case UnderReview = 'under_review';
    case RevisionNeeded = 'revision_needed';
    case Approved = 'approved';

    public function isApproved(): bool
    {
        return $this === self::Approved;
    }

    public function allowsStudentUpload(): bool
    {
        return $this === self::Submitted || $this === self::RevisionNeeded;
    }
}
