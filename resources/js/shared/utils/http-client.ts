/**
 * HTTP Client Wrapper
 * Centralized axios instance with interceptors
 */

import axios, {
    AxiosInstance,
    AxiosError,
    AxiosResponse,
    InternalAxiosRequestConfig,
} from 'axios';
import { AppError, ERROR_CODES } from '@/shared/types/errors';
import { REQUEST_CONFIG } from '@/shared/constants/api';

export class HttpClient {
    private client: AxiosInstance;

    constructor() {
        this.client = axios.create({
            baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
            timeout: REQUEST_CONFIG.TIMEOUT,
            headers: {
                'Content-Type': 'application/json',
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

    private handleError(error: AxiosError<any>): AppError {
        if (!error.response) {
            // Network or timeout error
            return new AppError(ERROR_CODES.NETWORK_ERROR, 0, {
                message: 'Network error or request timeout',
            });
        }

        const status = error.response.status;
        const data = error.response.data;

        switch (status) {
            case 400:
                return new AppError(ERROR_CODES.BAD_REQUEST, 400, {
                    message: data?.message || 'Bad request',
                });

            case 401:
                // Clear auth and redirect to login
                this.clearAuthAndRedirect();
                return new AppError(ERROR_CODES.UNAUTHORIZED, 401, {
                    message: 'Session expired, please login again',
                });

            case 403:
                return new AppError(ERROR_CODES.FORBIDDEN, 403, {
                    message: data?.message || 'Access forbidden',
                });

            case 404:
                return new AppError(ERROR_CODES.NOT_FOUND, 404, {
                    message: data?.message || 'Resource not found',
                });

            case 409:
                return new AppError(ERROR_CODES.CONFLICT, 409, {
                    message: data?.message || 'Resource already exists',
                });

            case 422:
                // Validation error
                return new AppError(ERROR_CODES.VALIDATION_ERROR, 422, {
                    message: data?.message || 'Validation error',
                    errors: data?.errors,
                });

            case 500:
            case 502:
            case 503:
            case 504:
                return new AppError(ERROR_CODES.INTERNAL_SERVER_ERROR, status, {
                    message: data?.message || 'Server error',
                });

            default:
                return new AppError(ERROR_CODES.UNKNOWN_ERROR, status, {
                    message: data?.message || 'Unknown error occurred',
                });
        }
    }

    private clearAuthAndRedirect(): void {
        localStorage.removeItem('auth_token');
        sessionStorage.removeItem('auth_token');
        window.location.href = '/login';
    }

    private async request<T>(response: Promise<unknown>): Promise<T> {
        return (await response) as T;
    }

    async get<T>(url: string, config?: any): Promise<T> {
        return this.request<T>(this.client.get(url, config));
    }

    async post<T>(url: string, data?: any, config?: any): Promise<T> {
        return this.request<T>(this.client.post(url, data, config));
    }

    async patch<T>(url: string, data?: any, config?: any): Promise<T> {
        return this.request<T>(this.client.patch(url, data, config));
    }

    async put<T>(url: string, data?: any, config?: any): Promise<T> {
        return this.request<T>(this.client.put(url, data, config));
    }

    async delete<T>(url: string, config?: any): Promise<T> {
        return this.request<T>(this.client.delete(url, config));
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
