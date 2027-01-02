<?php

namespace App\Domain\Supervision;

enum SupervisionApplicationErrorCode: string
{
    case ResourceNotFound = 'RESOURCE_NOT_FOUND';
    case LecturerUnavailable = 'LECTURER_UNAVAILABLE';
    case QuotaExceeded = 'SUPERVISION_QUOTA_EXCEEDED';
    case DuplicateApplication = 'DUPLICATE_SUPERVISION_APPLICATION';
    case SameLecturerMultipleRoles = 'LECTURER_ALREADY_ASSIGNED_TO_OTHER_ROLE';
    case InvalidTransition = 'INVALID_SUPERVISION_APPLICATION_TRANSITION';
    case ReasonRequired = 'SUPERVISION_REASON_REQUIRED';
    case QuotaBelowCurrentAssignments = 'QUOTA_BELOW_CURRENT_ASSIGNMENTS';
}
