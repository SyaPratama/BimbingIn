/**
 * HTTP Client Wrapper
 * Centralized axios instance with interceptors
 */

import axios, {
    AxiosHeaders,
    type AxiosError,
    type AxiosInstance,
    type AxiosRequestConfig,
    type AxiosResponse,
} from 'axios';
import { AppError, ERROR_CODES } from '@/shared/types/errors';
import {
    API_ENDPOINTS,
    IDEMPOTENCY_CONFIG,
    REQUEST_CONFIG,
} from '@/shared/constants/api';
import { handleApiError } from '@/shared/utils/error-handler';
import { matchesApiPath } from '@/shared/utils/api-url';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type HttpClientRequestConfig<TData = unknown> =
    AxiosRequestConfig<TData> & {
        idempotencyKey?: string;
    };

export class HttpClient {
    private client: AxiosInstance;
    private csrfCookieReady = false;
    private csrfCookieRequest: Promise<void> | null = null;

    constructor() {
        this.client = axios.create({
            baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
            timeout: REQUEST_CONFIG.TIMEOUT,
            withCredentials: true,
            withXSRFToken: true,
            headers: {
                Accept: 'application/json',
            },
        });

        this.setupInterceptors();
    }

    private setupInterceptors(): void {
        this.client.interceptors.response.use(
            (response: AxiosResponse) => {
                return response.data;
            },
            (error: AxiosError) => {
                return Promise.reject(this.handleError(error));
            },
        );
    }

    private handleError(error: AxiosError<unknown>): AppError {
        if (error.code === 'ERR_CANCELED') {
            return new AppError(ERROR_CODES.UNKNOWN_ERROR, 0, {
                message: 'Request cancelled',
                cancelled: true,
            });
        }

        if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
            return new AppError(ERROR_CODES.TIMEOUT_ERROR, 0, {
                message: 'Request timeout',
            });
        }

        if (!error.response) {
            return new AppError(ERROR_CODES.NETWORK_ERROR, 0, {
                message: 'Network error or request timeout',
            });
        }

        if (error.response.status === 401) {
            if (this.shouldRedirectToLogin(error.config?.url)) {
                this.navigateToLogin();
            }

            return new AppError(ERROR_CODES.UNAUTHENTICATED, 401, {
                message: 'Session expired, please login again',
            });
        }

        return handleApiError(error);
    }

    private async ensureCsrfCookie(refresh = false): Promise<void> {
        if (refresh) {
            this.csrfCookieReady = false;
        }

        if (this.csrfCookieReady) {
            return;
        }

        if (!this.csrfCookieRequest) {
            this.csrfCookieRequest = this.client
                .get(API_ENDPOINTS.CSRF_COOKIE)
                .then(() => {
                    this.csrfCookieReady = true;
                })
                .finally(() => {
                    this.csrfCookieRequest = null;
                });
        }

        await this.csrfCookieRequest;
    }

    private shouldRedirectToLogin(url?: string): boolean {
        if (
            typeof window === 'undefined' ||
            window.location.pathname === '/login'
        ) {
            return false;
        }

        const path = new URL(
            url ?? '',
            this.client.defaults.baseURL ?? window.location.origin,
        ).pathname;

        return path.startsWith('/api/v1/') && !path.startsWith('/api/v1/auth/');
    }

    protected navigateToLogin(): void {
        window.location.href = '/login';
    }

    private prepareConfig<TData>(
        url: string,
        method: HttpMethod,
        config: HttpClientRequestConfig<TData>,
    ): AxiosRequestConfig<TData> {
        const { idempotencyKey, ...requestConfig } = config;
        const headers = new AxiosHeaders();

        if (requestConfig.headers) {
            Object.entries(requestConfig.headers).forEach(([name, value]) => {
                if (value !== undefined) {
                    headers.set(name, value);
                }
            });
        }

        const providedKey = idempotencyKey?.trim();

        if (providedKey) {
            headers.set(IDEMPOTENCY_CONFIG.HEADER, providedKey);
        }

        const headerKey = headers.get(IDEMPOTENCY_CONFIG.HEADER);
        const hasIdempotencyKey =
            typeof headerKey === 'string' && headerKey.trim().length > 0;
        const keyIsRequired = IDEMPOTENCY_CONFIG.REQUIRED_ENDPOINTS.some(
            (endpoint) =>
                endpoint.method === method &&
                matchesApiPath(endpoint.path, url),
        );

        if (keyIsRequired && !hasIdempotencyKey) {
            throw new AppError(ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED, 0, {
                message: 'An Idempotency-Key is required for this request',
            });
        }

        if (hasIdempotencyKey) {
            requestConfig.headers = headers;
        }

        return requestConfig;
    }

    private isRetryableError(error: unknown): boolean {
        if (!(error instanceof AppError) || error.details?.cancelled === true) {
            return false;
        }

        return (
            error.code === ERROR_CODES.NETWORK_ERROR ||
            error.code === ERROR_CODES.TIMEOUT_ERROR ||
            (error.code === ERROR_CODES.SERVER_ERROR && error.statusCode >= 500)
        );
    }

    private async request<T>(
        send: () => Promise<unknown>,
        retrySafe = false,
        retryAfterCsrfFailure = false,
    ): Promise<T> {
        let retries = 0;
        let csrfRetried = false;

        while (true) {
            try {
                return (await send()) as T;
            } catch (error) {
                if (
                    retryAfterCsrfFailure &&
                    !csrfRetried &&
                    error instanceof AppError &&
                    error.statusCode === 419
                ) {
                    csrfRetried = true;
                    await this.ensureCsrfCookie(true);
                    continue;
                }

                if (
                    !retrySafe ||
                    retries >= REQUEST_CONFIG.RETRY_ATTEMPTS ||
                    !this.isRetryableError(error)
                ) {
                    throw error;
                }

                retries += 1;
                await new Promise((resolve) =>
                    setTimeout(resolve, REQUEST_CONFIG.RETRY_DELAY),
                );
            }
        }
    }

    async get<T>(
        url: string,
        config: HttpClientRequestConfig = {},
    ): Promise<T> {
        const requestConfig = this.prepareConfig(url, 'GET', config);

        return this.request<T>(() => this.client.get(url, requestConfig), true);
    }

    async post<TResponse, TData = unknown>(
        url: string,
        data?: TData,
        config: HttpClientRequestConfig<TData> = {},
    ): Promise<TResponse> {
        const requestConfig = this.prepareConfig(url, 'POST', config);

        return this.request<TResponse>(
            () =>
                this.ensureCsrfCookie().then(() =>
                    this.client.post(url, data, requestConfig),
                ),
            false,
            true,
        );
    }

    async patch<TResponse, TData = unknown>(
        url: string,
        data?: TData,
        config: HttpClientRequestConfig<TData> = {},
    ): Promise<TResponse> {
        const requestConfig = this.prepareConfig(url, 'PATCH', config);

        return this.request<TResponse>(
            () =>
                this.ensureCsrfCookie().then(() =>
                    this.client.patch(url, data, requestConfig),
                ),
            false,
            true,
        );
    }

    async put<TResponse, TData = unknown>(
        url: string,
        data?: TData,
        config: HttpClientRequestConfig<TData> = {},
    ): Promise<TResponse> {
        const requestConfig = this.prepareConfig(url, 'PUT', config);

        return this.request<TResponse>(
            () =>
                this.ensureCsrfCookie().then(() =>
                    this.client.put(url, data, requestConfig),
                ),
            false,
            true,
        );
    }

    async delete<T>(
        url: string,
        config: HttpClientRequestConfig = {},
    ): Promise<T> {
        const requestConfig = this.prepareConfig(url, 'DELETE', config);

        return this.request<T>(
            () =>
                this.ensureCsrfCookie().then(() =>
                    this.client.delete(url, requestConfig),
                ),
            false,
            true,
        );
    }
}

// Export singleton instance
export const httpClient = new HttpClient();
