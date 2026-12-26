/**
 * Error Types
 * Custom error handling types
 */

export class AppError extends Error {
    constructor(
        public code: string,
        public statusCode: number,
        public details?: Record<string, any>,
    ) {
        super(code);
        this.name = 'AppError';
    }
}

export type ValidationError = {
    field: string;
    message: string;
};

export type ErrorResponse = {
    code: string;
    message: string;
    statusCode: number;
    validationErrors?: ValidationError[];
    details?: Record<string, any>;
};

export const ERROR_CODES = {
    // Client Errors
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    BAD_REQUEST: 'BAD_REQUEST',
    UNAUTHORIZED: 'UNAUTHORIZED',
    FORBIDDEN: 'FORBIDDEN',
    NOT_FOUND: 'NOT_FOUND',
    CONFLICT: 'CONFLICT',

    // Server Errors
    INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
    SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',

    // Network Errors
    NETWORK_ERROR: 'NETWORK_ERROR',
    TIMEOUT_ERROR: 'TIMEOUT_ERROR',

    // Unknown
    UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
