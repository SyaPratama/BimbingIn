import {
    AppError,
    CLIENT_ERROR_CODES,
    ERROR_CODES,
    isBackendErrorCode,
    type ErrorCode,
    type ValidationErrors,
} from '@/shared/types/errors';
import type { ErrorEnvelope } from '@/shared/types/http';
import { ERROR_MESSAGES } from '@/shared/constants/api';

const MESSAGE_BY_CODE: Partial<Record<ErrorCode, string>> = {
    [ERROR_CODES.UNAUTHENTICATED]: ERROR_MESSAGES.UNAUTHORIZED,
    [ERROR_CODES.VALIDATION_FAILED]: ERROR_MESSAGES.VALIDATION_ERROR,
    [ERROR_CODES.PORTAL_ROLE_FORBIDDEN]: ERROR_MESSAGES.FORBIDDEN,
    [ERROR_CODES.ACCOUNT_INACTIVE]: 'Akun Anda tidak aktif',
    [ERROR_CODES.ARCHIVE_READ_ONLY]: 'Data arsip hanya dapat dibaca',
    [ERROR_CODES.RESOURCE_NOT_FOUND]: ERROR_MESSAGES.NOT_FOUND,
    [ERROR_CODES.SUPERVISION_NOT_FOUND]: 'Data bimbingan tidak ditemukan',
    [ERROR_CODES.SUPERVISION_INACTIVE]: 'Bimbingan tidak aktif',
    [ERROR_CODES.SLOT_CONFLICT]: 'Jadwal bentrok dengan jadwal lain',
    [ERROR_CODES.SLOT_QUOTA_EXCEEDED]: 'Kuota slot sudah penuh',
    [ERROR_CODES.SESSION_CANCELLATION_CUTOFF]:
        'Sesi tidak dapat dibatalkan lagi',
    [ERROR_CODES.INVALID_STATE_TRANSITION]: 'Status tidak dapat diubah',
    [ERROR_CODES.INVALID_DURATION]: 'Durasi sesi tidak valid',
    [ERROR_CODES.AVAILABILITY_MISMATCH]: 'Jadwal tidak tersedia',
    [ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED]: 'Kunci permintaan wajib diisi',
    [ERROR_CODES.IDEMPOTENCY_KEY_REUSED]:
        'Kunci permintaan sudah digunakan untuk data lain',
    [ERROR_CODES.NOTE_SESSION_NOT_APPROVED]:
        'Sesi belum disetujui sehingga catatan belum dapat disimpan',
    [ERROR_CODES.NOTE_SESSION_NOT_STARTED]:
        'Sesi belum dimulai sehingga catatan belum dapat disimpan',
    [ERROR_CODES.NOTE_ACCESS_DENIED]: ERROR_MESSAGES.FORBIDDEN,
    [ERROR_CODES.NOTE_CONTENT_REQUIRED]: 'Isi catatan wajib diisi',
    [ERROR_CODES.NOTE_FEEDBACK_REQUIRED]: 'Umpan balik wajib diisi',
    [ERROR_CODES.NOTE_VERIFIED_LOCKED]:
        'Catatan yang sudah diverifikasi tidak dapat diubah',
    [ERROR_CODES.DOCUMENT_ACCESS_DENIED]: ERROR_MESSAGES.FORBIDDEN,
    [ERROR_CODES.DOCUMENT_APPROVED_LOCKED]:
        'Dokumen yang sudah disetujui tidak dapat diubah',
    [ERROR_CODES.DOCUMENT_REVISION_REQUIRED]:
        'Dokumen memerlukan permintaan revisi',
    [ERROR_CODES.DOCUMENT_FILE_INVALID]:
        'File dokumen tidak valid atau bukan PDF/DOCX',
    [ERROR_CODES.DOCUMENT_FILE_TOO_LARGE]: ERROR_MESSAGES.FILE_TOO_LARGE,
    [ERROR_CODES.DOCUMENT_PRIVATE_STORAGE_REQUIRED]:
        'Penyimpanan dokumen privat belum tersedia',
    [ERROR_CODES.DOCUMENT_VERSION_INVALID]: 'Versi dokumen tidak valid',
    [ERROR_CODES.DOCUMENT_ANNOTATION_UNAVAILABLE]:
        'File anotasi tidak tersedia',
    [ERROR_CODES.NETWORK_ERROR]: ERROR_MESSAGES.NETWORK_ERROR,
    [ERROR_CODES.TIMEOUT_ERROR]: 'Permintaan waktu habis, silakan coba lagi',
    [ERROR_CODES.RATE_LIMITED]:
        'Terlalu banyak percobaan, silakan coba lagi nanti',
    [ERROR_CODES.SERVER_ERROR]: ERROR_MESSAGES.SERVER_ERROR,
    [ERROR_CODES.UNKNOWN_ERROR]: ERROR_MESSAGES.UNKNOWN_ERROR,
};

type ErrorResponseShape = {
    message?: string;
    data?: {
        error_code?: unknown;
        errors?: ValidationErrors;
    };
};

type ErrorWithResponse = {
    response?: {
        status?: number;
        data?: ErrorResponseShape;
    };
};

function fallbackCodeForStatus(status: number): ErrorCode {
    if (status === 401) return ERROR_CODES.UNAUTHENTICATED;
    if (status === 403) return ERROR_CODES.PORTAL_ROLE_FORBIDDEN;
    if (status === 404) return ERROR_CODES.RESOURCE_NOT_FOUND;
    if (status === 409) return ERROR_CODES.INVALID_STATE_TRANSITION;
    if (status === 422) return ERROR_CODES.VALIDATION_FAILED;
    if (status === 429) return ERROR_CODES.RATE_LIMITED;
    if (status >= 500) return CLIENT_ERROR_CODES.SERVER_ERROR;
    return CLIENT_ERROR_CODES.UNKNOWN_ERROR;
}

export function handleApiError(error: unknown): AppError {
    if (error instanceof AppError) {
        return error;
    }

    if (typeof error === 'object' && error !== null && 'response' in error) {
        const response = (error as ErrorWithResponse).response;
        const status = response?.status ?? 0;
        const payload = response?.data;
        const errorCode = payload?.data?.error_code;
        const code: ErrorCode = isBackendErrorCode(errorCode)
            ? errorCode
            : fallbackCodeForStatus(status);

        return new AppError(code, status, {
            message:
                payload?.message ??
                (code in MESSAGE_BY_CODE
                    ? MESSAGE_BY_CODE[code]
                    : ERROR_MESSAGES.UNKNOWN_ERROR),
            errors: payload?.data?.errors,
        });
    }

    if (error instanceof Error) {
        return new AppError(ERROR_CODES.UNKNOWN_ERROR, 0, {
            message: error.message,
        });
    }

    return new AppError(ERROR_CODES.UNKNOWN_ERROR, 0, {
        message: ERROR_MESSAGES.UNKNOWN_ERROR,
    });
}

export function getUserFriendlyMessage(error: AppError): string {
    return (
        MESSAGE_BY_CODE[error.code] ??
        error.details?.message ??
        ERROR_MESSAGES.UNKNOWN_ERROR
    );
}

export function getValidationErrors(
    error: AppError,
): Record<string, string> | null {
    if (error.code !== ERROR_CODES.VALIDATION_FAILED) {
        return null;
    }

    if (!error.details?.errors) {
        return null;
    }

    const validationErrors: Record<string, string> = {};

    Object.entries(error.details.errors).forEach(([field, messages]) => {
        if (Array.isArray(messages) && messages.length > 0) {
            validationErrors[field] = messages[0];
        }
    });

    return validationErrors;
}

export function logErrorToService(error: AppError): void {
    if (import.meta.env.DEV) {
        console.error('[AppError]', {
            code: error.code,
            statusCode: error.statusCode,
            details: error.details,
        });
    }
}

export function isApiErrorEnvelope(value: unknown): value is ErrorEnvelope {
    if (typeof value !== 'object' || value === null) {
        return false;
    }

    const envelope = value as Partial<ErrorEnvelope>;

    return (
        envelope.success === false &&
        typeof envelope.message === 'string' &&
        typeof envelope.data === 'object' &&
        envelope.data !== null &&
        isBackendErrorCode(envelope.data.error_code)
    );
}
