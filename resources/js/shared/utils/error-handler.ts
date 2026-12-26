/**
 * Error Handler Utility
 * Transform errors into user-friendly messages
 */

import { AppError, ERROR_CODES } from '@/shared/types/errors';
import { ERROR_MESSAGES } from '@/shared/constants/api';

export function handleApiError(error: any): AppError {
    if (error instanceof AppError) {
        return error;
    }

    if (error.response?.status) {
        return error;
    }

    return new AppError(ERROR_CODES.UNKNOWN_ERROR, 500, {
        message: 'An unknown error occurred',
    });
}

export function getUserFriendlyMessage(error: AppError): string {
    const messages: Record<string, string> = {
        [ERROR_CODES.VALIDATION_ERROR]: ERROR_MESSAGES.VALIDATION_ERROR,
        [ERROR_CODES.UNAUTHORIZED]: ERROR_MESSAGES.UNAUTHORIZED,
        [ERROR_CODES.FORBIDDEN]: ERROR_MESSAGES.FORBIDDEN,
        [ERROR_CODES.NOT_FOUND]: ERROR_MESSAGES.NOT_FOUND,
        [ERROR_CODES.CONFLICT]: 'Data sudah ada',
        [ERROR_CODES.INTERNAL_SERVER_ERROR]: ERROR_MESSAGES.SERVER_ERROR,
        [ERROR_CODES.SERVICE_UNAVAILABLE]: ERROR_MESSAGES.SERVER_ERROR,
        [ERROR_CODES.NETWORK_ERROR]: ERROR_MESSAGES.NETWORK_ERROR,
        [ERROR_CODES.TIMEOUT_ERROR]: 'Request timeout, coba lagi',
        [ERROR_CODES.UNKNOWN_ERROR]: ERROR_MESSAGES.UNKNOWN_ERROR,
    };

    return messages[error.code] || messages[ERROR_CODES.UNKNOWN_ERROR];
}

export function getValidationErrors(
    error: AppError,
): Record<string, string> | null {
    if (error.code !== ERROR_CODES.VALIDATION_ERROR) {
        return null;
    }

    if (!error.details?.errors) {
        return null;
    }

    // Transform Laravel validation errors format
    const validationErrors: Record<string, string> = {};

    Object.entries(error.details.errors).forEach(([field, messages]) => {
        if (Array.isArray(messages) && messages.length > 0) {
            validationErrors[field] = messages[0];
        }
    });

    return validationErrors;
}

export function logErrorToService(error: AppError): void {
    // In production, send error to logging service (e.g., Sentry)
    if (import.meta.env.DEV) {
        console.error('[AppError]', {
            code: error.code,
            statusCode: error.statusCode,
            details: error.details,
        });
    }
}
