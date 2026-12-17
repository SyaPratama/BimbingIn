<?php

namespace App\Domain\Scheduling;

enum SchedulingErrorCode: string
{
    case SlotConflict = 'SLOT_CONFLICT';
    case SlotQuotaExceeded = 'SLOT_QUOTA_EXCEEDED';
    case InvalidStateTransition = 'INVALID_STATE_TRANSITION';
    case SupervisionInactive = 'SUPERVISION_INACTIVE';
    case SessionCancellationCutoff = 'SESSION_CANCELLATION_CUTOFF';
    case InvalidDuration = 'INVALID_DURATION';
    case AvailabilityMismatch = 'AVAILABILITY_MISMATCH';
}
