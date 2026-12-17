<?php

namespace App\Domain\Documents;

enum DocumentErrorCode: string
{
    case InvalidFile = 'DOCUMENT_FILE_INVALID';
    case FileTooLarge = 'DOCUMENT_FILE_TOO_LARGE';
    case PrivateStorageRequired = 'DOCUMENT_PRIVATE_STORAGE_REQUIRED';
    case AccessDenied = 'DOCUMENT_ACCESS_DENIED';
    case ApprovedLocked = 'DOCUMENT_APPROVED_LOCKED';
    case RevisionRequired = 'DOCUMENT_REVISION_REQUIRED';
    case AnnotationUnavailable = 'DOCUMENT_ANNOTATION_UNAVAILABLE';
    case InvalidVersion = 'DOCUMENT_VERSION_INVALID';
}
