/**
 * MSW Request Handlers
 * Mock API responses untuk testing
 */

import { http, HttpResponse } from 'msw';
import { API_ENDPOINTS } from '@/shared/constants/api';
import {
    mockSessions,
    mockDocuments,
    mockUsers,
    mockAvailabilities,
} from './data';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

export const handlers = [
    // Authentication
    http.post(`${API_BASE}${API_ENDPOINTS.AUTH.SPA_LOGIN}`, () => {
        return HttpResponse.json({
            data: {
                token: 'mock-token-12345',
                user: mockUsers[0],
            },
        });
    }),

    http.post(`${API_BASE}${API_ENDPOINTS.AUTH.LOGOUT}`, () => {
        return HttpResponse.json({
            message: 'Logged out successfully',
        });
    }),

    // Student Sessions
    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.SESSIONS}`, () => {
        return HttpResponse.json({
            data: mockSessions,
            pagination: {
                total: mockSessions.length,
                per_page: 10,
                current_page: 1,
                last_page: 1,
                from: 1,
                to: mockSessions.length,
            },
        });
    }),

    http.post(`${API_BASE}${API_ENDPOINTS.STUDENT.SESSIONS}`, () => {
        return HttpResponse.json({
            data: {
                ...mockSessions[0],
            },
            message: 'Session booked successfully',
        });
    }),

    // Student Availabilities
    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.AVAILABILITIES}`, () => {
        return HttpResponse.json({
            data: mockAvailabilities,
            pagination: {
                total: mockAvailabilities.length,
                per_page: 20,
                current_page: 1,
                last_page: 1,
                from: 1,
                to: mockAvailabilities.length,
            },
        });
    }),

    // Student Documents
    http.get(`${API_BASE}${API_ENDPOINTS.STUDENT.DOCUMENTS}`, () => {
        return HttpResponse.json({
            data: mockDocuments,
            pagination: {
                total: mockDocuments.length,
                per_page: 10,
                current_page: 1,
                last_page: 1,
                from: 1,
                to: mockDocuments.length,
            },
        });
    }),

    http.post(`${API_BASE}${API_ENDPOINTS.STUDENT.DOCUMENTS}`, () => {
        return HttpResponse.json({
            data: {
                ...mockDocuments[0],
            },
            message: 'Document uploaded successfully',
        });
    }),

    // Fallback - return 404 for unhandled requests
    http.all('*', ({ request }) => {
        console.warn(`Unhandled ${request.method} request: ${request.url}`);
        return HttpResponse.json({ message: 'Not found' }, { status: 404 });
    }),
];
