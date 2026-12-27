import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { API_ENDPOINTS } from '@/shared/constants/api';
import { server } from '@/test/setup';
import { mockStudentProfile } from '@/test/mocks/data';
import type { LoginData, SuccessEnvelope } from '@/shared/types';
import { AppError, ERROR_CODES } from '@/shared/types/errors';
import { httpClient } from './http-client';
import { buildApiUrl } from './api-url';
import {
    getValidationErrors,
    getUserFriendlyMessage,
    handleApiError,
    isApiErrorEnvelope,
} from './error-handler';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

describe('error-handler', () => {
    it('maps a backend validation envelope to AppError', () => {
        const envelope = {
            success: false,
            message: 'The submitted data is invalid.',
            data: {
                error_code: 'VALIDATION_FAILED',
                errors: { topic: ['Topik wajib diisi'] },
            },
            meta: { timestamp: '2026-12-26T10:00:00+07:00' },
        };

        const error = handleApiError({
            response: { status: 422, data: envelope },
        });

        expect(error).toBeInstanceOf(AppError);
        expect(error.code).toBe(ERROR_CODES.VALIDATION_FAILED);
        expect(error.statusCode).toBe(422);
        expect(getValidationErrors(error)).toEqual({
            topic: 'Topik wajib diisi',
        });
        expect(getUserFriendlyMessage(error)).toBe(
            'Data tidak valid, silakan periksa kembali',
        );
        expect(isApiErrorEnvelope(envelope)).toBe(true);
    });

    it('falls back to status code when backend payload is missing', () => {
        const error = handleApiError({
            response: { status: 409, data: undefined },
        });

        expect(error.code).toBe(ERROR_CODES.INVALID_STATE_TRANSITION);
        expect(error.statusCode).toBe(409);
    });

    it('keeps an existing AppError unchanged', () => {
        const original = new AppError(ERROR_CODES.SLOT_CONFLICT, 409);
        expect(handleApiError(original)).toBe(original);
    });
});

describe('API URL builder', () => {
    it('encodes path parameters and rejects missing or unused values', () => {
        expect(
            buildApiUrl('/api/v1/student/sessions/:sessionId', {
                sessionId: 'id/with space',
            }),
        ).toBe('/api/v1/student/sessions/id%2Fwith%20space');

        expect(() =>
            buildApiUrl('/api/v1/student/sessions/:sessionId'),
        ).toThrow('Missing path parameter "sessionId"');
        expect(() =>
            buildApiUrl('/api/v1/student/sessions', { sessionId: '123' }),
        ).toThrow('Unexpected path parameter');
    });
});

describe('httpClient + MSW contract mocks', () => {
    it('unwraps a success envelope from the SPA login mock', async () => {
        const response = await httpClient.post<SuccessEnvelope<LoginData>>(
            API_ENDPOINTS.AUTH.SPA_LOGIN,
            {
                identity_number: '123456789',
                password: 'password',
            },
        );

        expect(response.success).toBe(true);
        expect(response.data.user).toEqual(mockStudentProfile);
        expect(response.data.auth_mode).toBe('spa_cookie');
        expect(response.meta.timestamp).toEqual(expect.any(String));
    });

    it('maps a mocked error envelope into AppError', async () => {
        server.use(
            http.post(`${API_BASE}${API_ENDPOINTS.STUDENT.SESSIONS}`, () =>
                HttpResponse.json(
                    {
                        success: false,
                        message: 'The submitted data is invalid.',
                        data: {
                            error_code: 'VALIDATION_FAILED',
                            errors: { topic: ['Topik wajib diisi'] },
                        },
                        meta: {
                            timestamp: '2026-12-26T10:00:00+07:00',
                        },
                    },
                    { status: 422 },
                ),
            ),
        );

        await expect(
            httpClient.post(
                API_ENDPOINTS.STUDENT.SESSIONS,
                {},
                { idempotencyKey: 'student-session-create-test' },
            ),
        ).rejects.toMatchObject({
            code: ERROR_CODES.VALIDATION_FAILED,
            statusCode: 422,
        });
    });

    it('requires idempotency keys only for operations that require them', async () => {
        await expect(
            httpClient.post(API_ENDPOINTS.STUDENT.SESSIONS, {}),
        ).rejects.toMatchObject({
            code: ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED,
        });

        const key = 'student-session-create-test';
        let receivedKey: string | null = null;
        server.use(
            http.post(
                `${API_BASE}${API_ENDPOINTS.STUDENT.SESSIONS}`,
                ({ request }) => {
                    receivedKey = request.headers.get('Idempotency-Key');
                    return HttpResponse.json({
                        success: true,
                        message: 'OK',
                        data: {},
                        meta: { timestamp: new Date().toISOString() },
                    });
                },
            ),
        );

        await httpClient.post(
            API_ENDPOINTS.STUDENT.SESSIONS,
            {},
            { idempotencyKey: key },
        );
        expect(receivedKey).toBe(key);

        const cancelUrl = API_ENDPOINTS.STUDENT.SESSION_CANCEL.replace(
            ':sessionId',
            '22222222-2222-4222-8222-222222222222',
        );

        await expect(httpClient.patch(cancelUrl, {})).rejects.toMatchObject({
            code: ERROR_CODES.IDEMPOTENCY_KEY_REQUIRED,
        });
        await expect(
            httpClient.patch(
                cancelUrl,
                {},
                { idempotencyKey: 'student-session-cancel-test' },
            ),
        ).resolves.toMatchObject({ success: true });
    });

    it('preserves multipart form data and its generated boundary', async () => {
        let contentType: string | null = null;
        server.use(
            http.post(
                `${API_BASE}${API_ENDPOINTS.STUDENT.DOCUMENTS}`,
                ({ request }) => {
                    contentType = request.headers.get('content-type');

                    return HttpResponse.json({
                        success: true,
                        message: 'OK',
                        data: {},
                        meta: { timestamp: new Date().toISOString() },
                    });
                },
            ),
        );

        const formData = new FormData();
        formData.append('file', '%PDF-1.4 mock');

        await httpClient.post(API_ENDPOINTS.STUDENT.DOCUMENTS, formData);

        expect(contentType).toMatch(/^multipart\/form-data; boundary=/);
    });

    it('retries safe GET requests after server errors', async () => {
        let attempts = 0;
        server.use(
            http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.DASHBOARD}`, () => {
                attempts += 1;

                if (attempts === 1) {
                    return HttpResponse.json(
                        { success: false, message: 'Unavailable' },
                        { status: 503 },
                    );
                }

                return HttpResponse.json({
                    success: true,
                    message: 'OK',
                    data: mockStudentProfile,
                    meta: { timestamp: new Date().toISOString() },
                });
            }),
        );

        await httpClient.get(API_ENDPOINTS.STUDENT.DASHBOARD);

        expect(attempts).toBe(2);
    });

    it('does not retry mutating requests after server errors', async () => {
        let attempts = 0;
        server.use(
            http.post(`${API_BASE}${API_ENDPOINTS.STUDENT.SESSIONS}`, () => {
                attempts += 1;
                return HttpResponse.json(
                    { success: false, message: 'Unavailable' },
                    { status: 503 },
                );
            }),
        );

        await expect(
            httpClient.post(
                API_ENDPOINTS.STUDENT.SESSIONS,
                {},
                { idempotencyKey: 'student-session-create-test' },
            ),
        ).rejects.toMatchObject({ statusCode: 503 });

        expect(attempts).toBe(1);
    });

    it('returns paginated student sessions with meta.pagination', async () => {
        const response = await httpClient.get<SuccessEnvelope<unknown[]>>(
            API_ENDPOINTS.STUDENT.SESSIONS,
            {
                params: { page: 1, per_page: 1 },
            },
        );

        expect(response.success).toBe(true);
        expect(response.data).toHaveLength(1);
        expect(response.meta.pagination).toEqual({
            current_page: 1,
            per_page: 1,
            total: 2,
            last_page: 2,
        });
    });
});
