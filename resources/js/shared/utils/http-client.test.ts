import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_ENDPOINTS } from '@/shared/constants/api';
import { server } from '@/test/setup';
import { HttpClient } from './http-client';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const CSRF_URL = `${API_BASE}/sanctum/csrf-cookie`;
const SUCCESS_BODY = {
    success: true,
    message: 'OK',
    data: {},
    meta: { timestamp: new Date().toISOString() },
};

class RecordingHttpClient extends HttpClient {
    public loginRedirects = 0;

    protected navigateToLogin(): void {
        this.loginRedirects += 1;
    }
}

function setXsrfCookie(value: string): void {
    document.cookie = `XSRF-TOKEN=${value}; path=/`;
}

function clearXsrfCookie(): void {
    document.cookie =
        'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
}

beforeEach(() => {
    clearXsrfCookie();
    localStorage.clear();
    sessionStorage.clear();
    window.history.replaceState({}, '', '/');
});

afterEach(() => {
    clearXsrfCookie();
    localStorage.clear();
    sessionStorage.clear();
});

describe('HttpClient cookie auth', () => {
    it('fetches the csrf cookie once before mutations and sends the xsrf token with credentials', async () => {
        setXsrfCookie('test-xsrf-token');
        const events: string[] = [];
        const xsrfHeaders: Array<string | null> = [];

        server.use(
            http.get(CSRF_URL, () => {
                events.push('csrf');
                return new HttpResponse(null, { status: 204 });
            }),
            http.post(
                `${API_BASE}${API_ENDPOINTS.AUTH.LOGOUT}`,
                ({ request }) => {
                    events.push('mutation');
                    xsrfHeaders.push(request.headers.get('X-XSRF-TOKEN'));
                    return HttpResponse.json(SUCCESS_BODY);
                },
            ),
        );

        const client = new HttpClient();
        const axiosInstance = Reflect.get(client, 'client') as {
            defaults: {
                withCredentials?: boolean;
                withXSRFToken?: boolean;
            };
        };

        await client.post(API_ENDPOINTS.AUTH.LOGOUT);
        await client.post(API_ENDPOINTS.AUTH.LOGOUT);

        expect(events).toEqual(['csrf', 'mutation', 'mutation']);
        expect(xsrfHeaders).toEqual(['test-xsrf-token', 'test-xsrf-token']);
        expect(axiosInstance.defaults.withCredentials).toBe(true);
        expect(axiosInstance.defaults.withXSRFToken).toBe(true);
    });

    it('refreshes the csrf cookie and retries once on a 419 response', async () => {
        let csrfCalls = 0;
        let attempts = 0;
        const xsrfHeaders: Array<string | null> = [];

        server.use(
            http.get(CSRF_URL, () => {
                csrfCalls += 1;
                setXsrfCookie(`refreshed-${csrfCalls}`);
                return new HttpResponse(null, { status: 204 });
            }),
            http.post(
                `${API_BASE}${API_ENDPOINTS.AUTH.LOGOUT}`,
                ({ request }) => {
                    attempts += 1;
                    xsrfHeaders.push(request.headers.get('X-XSRF-TOKEN'));

                    if (attempts === 1) {
                        return new HttpResponse(null, { status: 419 });
                    }

                    return HttpResponse.json(SUCCESS_BODY);
                },
            ),
        );

        const client = new HttpClient();
        await expect(
            client.post(API_ENDPOINTS.AUTH.LOGOUT),
        ).resolves.toMatchObject({ success: true });

        expect(csrfCalls).toBe(2);
        expect(attempts).toBe(2);
        expect(xsrfHeaders).toEqual(['refreshed-1', 'refreshed-2']);
    });

    it('does not retry more than once when the refreshed csrf cookie is rejected', async () => {
        let csrfCalls = 0;
        let attempts = 0;

        server.use(
            http.get(CSRF_URL, () => {
                csrfCalls += 1;
                return new HttpResponse(null, { status: 204 });
            }),
            http.post(`${API_BASE}${API_ENDPOINTS.AUTH.LOGOUT}`, () => {
                attempts += 1;
                return new HttpResponse(null, { status: 419 });
            }),
        );

        await expect(
            new HttpClient().post(API_ENDPOINTS.AUTH.LOGOUT),
        ).rejects.toMatchObject({ statusCode: 419 });

        expect(csrfCalls).toBe(2);
        expect(attempts).toBe(2);
    });

    it('does not send a stale bearer token from local storage', async () => {
        localStorage.setItem('auth_token', 'stale-token');
        let authorization: string | null = null;

        server.use(
            http.get(
                `${API_BASE}${API_ENDPOINTS.STUDENT.DASHBOARD}`,
                ({ request }) => {
                    authorization = request.headers.get('Authorization');
                    return HttpResponse.json(SUCCESS_BODY);
                },
            ),
        );

        await new HttpClient().get(API_ENDPOINTS.STUDENT.DASHBOARD);

        expect(authorization).toBeNull();
    });

    it('redirects to login when an authenticated request returns 401', async () => {
        server.use(
            http.get(
                `${API_BASE}${API_ENDPOINTS.STUDENT.DASHBOARD}`,
                () => new HttpResponse(null, { status: 401 }),
            ),
        );

        const client = new RecordingHttpClient();

        await expect(
            client.get(API_ENDPOINTS.STUDENT.DASHBOARD),
        ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });
        expect(client.loginRedirects).toBe(1);
    });

    it('does not redirect on 401 from auth endpoints or when already on login', async () => {
        server.use(
            http.post(
                `${API_BASE}${API_ENDPOINTS.AUTH.SPA_LOGIN}`,
                () => new HttpResponse(null, { status: 401 }),
            ),
            http.get(
                `${API_BASE}${API_ENDPOINTS.STUDENT.DASHBOARD}`,
                () => new HttpResponse(null, { status: 401 }),
            ),
        );

        const client = new RecordingHttpClient();

        await expect(
            client.post(API_ENDPOINTS.AUTH.SPA_LOGIN, {
                identity_number: '123',
                password: 'wrong',
            }),
        ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });

        window.history.replaceState({}, '', '/login');
        await expect(
            client.get(API_ENDPOINTS.STUDENT.DASHBOARD),
        ).rejects.toMatchObject({ code: 'UNAUTHENTICATED' });

        expect(client.loginRedirects).toBe(0);
    });
});
