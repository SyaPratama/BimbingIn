<?php

namespace App\Enums;

enum VerificationStatus: string
{
    case Draft = 'draft';
    case Submitted = 'submitted';
    case Verified = 'verified';
    case RevisionNeeded = 'revision_needed';

    public function isVerified(): bool
    {
        return $this === self::Verified;
    }

    public function isSubmitted(): bool
    {
        return in_array($this, [self::Submitted, self::RevisionNeeded], true);
    }
}
