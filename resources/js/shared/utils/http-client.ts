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
    type InternalAxiosRequestConfig,
} from 'axios';
import { AppError, ERROR_CODES } from '@/shared/types/errors';
import { IDEMPOTENCY_CONFIG, REQUEST_CONFIG } from '@/shared/constants/api';
import { handleApiError } from '@/shared/utils/error-handler';
import { matchesApiPath } from '@/shared/utils/api-url';

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';

export type HttpClientRequestConfig<TData = unknown> =
    AxiosRequestConfig<TData> & {
        idempotencyKey?: string;
    };

export class HttpClient {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
            timeout: REQUEST_CONFIG.TIMEOUT,
            headers: {
                Accept: 'application/json',
            },
        });

        this.setupInterceptors();
    }

    private setupInterceptors(): void {
        // Request Interceptor: Add auth token
        this.client.interceptors.request.use(
            (config: InternalAxiosRequestConfig) => {
                const token = this.getAuthToken();
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
            },
            (error: AxiosError) => {
                return Promise.reject(this.handleError(error));
            },
        );

        // Response Interceptor: Handle success & errors
        this.client.interceptors.response.use(
            (response: AxiosResponse) => {
                return response.data;
            },
            (error: AxiosError) => {
                return Promise.reject(this.handleError(error));
            },
        );
    }

    private getAuthToken(): string | null {
        // Try to get from localStorage first
        let token = localStorage.getItem('auth_token');

        // Try to get from sessionStorage as fallback
        if (!token) {
            token = sessionStorage.getItem('auth_token');
        }

        return token;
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
            this.clearAuthAndRedirect();
            return new AppError(ERROR_CODES.UNAUTHENTICATED, 401, {
                message: 'Session expired, please login again',
            });
        }

        return handleApiError(error);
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

    private clearAuthAndRedirect(): void {
        localStorage.removeItem('auth_token');
        sessionStorage.removeItem('auth_token');
        window.location.href = '/login';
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
    ): Promise<T> {
        let retries = 0;

        while (true) {
            try {
                return (await send()) as T;
            } catch (error) {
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

        return this.request<TResponse>(() =>
            this.client.post(url, data, requestConfig),
        );
    }

    async patch<TResponse, TData = unknown>(
        url: string,
        data?: TData,
        config: HttpClientRequestConfig<TData> = {},
    ): Promise<TResponse> {
        const requestConfig = this.prepareConfig(url, 'PATCH', config);

        return this.request<TResponse>(() =>
            this.client.patch(url, data, requestConfig),
        );
    }

    async put<TResponse, TData = unknown>(
        url: string,
        data?: TData,
        config: HttpClientRequestConfig<TData> = {},
    ): Promise<TResponse> {
        const requestConfig = this.prepareConfig(url, 'PUT', config);

        return this.request<TResponse>(() =>
            this.client.put(url, data, requestConfig),
        );
    }

    async delete<T>(
        url: string,
        config: HttpClientRequestConfig = {},
    ): Promise<T> {
        const requestConfig = this.prepareConfig(url, 'DELETE', config);

        return this.request<T>(() => this.client.delete(url, requestConfig));
    }

    setAuthToken(token: string): void {
        localStorage.setItem('auth_token', token);
    }

    clearAuthToken(): void {
        localStorage.removeItem('auth_token');
        sessionStorage.removeItem('auth_token');
    }
}

// Export singleton instance
export const httpClient = new HttpClient();
