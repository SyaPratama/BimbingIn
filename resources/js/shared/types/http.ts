import type { BackendErrorCode, ErrorCode, ValidationErrors } from './errors';

export type Pagination = {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
};

export type PaginationMeta = Pagination;

export type BadgeCounts = {
    unread_notifications: number;
    pending_schedules: number;
    unverified_notes: number;
    pending_documents: number;
};

export type ApiMeta = {
    timestamp: string;
    badges?: BadgeCounts;
    pagination?: Pagination;
    idempotency_replayed?: boolean;
};

export type SuccessEnvelope<T> = {
    success: true;
    message: string;
    data: T;
    meta: ApiMeta;
};

export type ErrorData = {
    error_code: BackendErrorCode | ErrorCode;
    errors: ValidationErrors;
};

export type ErrorEnvelope = {
    success: false;
    message: string;
    data: ErrorData;
    meta: ApiMeta;
};

export type ApiResponse<T> = SuccessEnvelope<T>;

export type ApiErrorResponse = ErrorEnvelope;

export type ErrorResponse = ErrorEnvelope;

export type PaginatedResponse<T> = Omit<SuccessEnvelope<T[]>, 'meta'> & {
    meta: ApiMeta & { pagination: Pagination };
};

export type ApiRequest<T = unknown> = {
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT';
    url: string;
    data?: T;
    params?: Record<string, unknown>;
    headers?: Record<string, string>;
};

export type PaginationParams = {
    page?: number;
    per_page?: number;
};
