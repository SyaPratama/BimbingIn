/**
 * HTTP Request/Response Types
 * Core types untuk API communication
 */

export type ApiResponse<T> = {
    data: T;
    message?: string;
};

export type PaginatedResponse<T> = {
    data: T[];
    pagination: {
        total: number;
        per_page: number;
        current_page: number;
        last_page: number;
        from: number;
        to: number;
    };
    meta?: Record<string, any>;
};

export type ApiErrorResponse = {
    message: string;
    errors?: Record<string, string[]>;
    code?: string;
    statusCode?: number;
};

export type ApiRequest<T = any> = {
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT';
    url: string;
    data?: T;
    params?: Record<string, any>;
    headers?: Record<string, string>;
};

export type PaginationMeta = {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
    from: number;
    to: number;
};

export type ListRequestParams = {
    page?: number;
    per_page?: number;
    sort?: string;
    order?: 'asc' | 'desc';
    search?: string;
    filters?: Record<string, any>;
};
