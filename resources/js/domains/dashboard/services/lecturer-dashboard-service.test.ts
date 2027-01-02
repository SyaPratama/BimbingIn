import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { mockLecturerDashboard } from '@/test/mocks/data';
import { server } from '@/test/setup';
import type {
    LecturerStudentsData,
    LecturerSupervisionApplication,
    LogbookEntry,
} from '@/shared/types/api';
import { fetchLecturerDashboard } from './lecturer-dashboard-service';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const respond = <T>(data: T) =>
    HttpResponse.json({
        success: true,
        message: 'OK',
        data,
        meta: { timestamp: '2026-12-14T01:00:00Z' },
    });

const logbook: LogbookEntry[] = [
    {
        session_id: 'session-1',
        supervision_id: 'supervision-1',
        topic: 'Revisi Bab 3',
        scheduled_at: '2026-12-11T10:00:00+07:00',
        session_status: 'completed',
        note: {
            id: 'note-1',
            verification_status: 'submitted',
            discussion_summary: 'Ringkasan',
            next_action_plan: 'Rencana',
            lecturer_feedback: null,
            submitted_at: '2026-12-12T09:00:00+07:00',
            verified_at: null,
        },
    },
];

const students: LecturerStudentsData = {
    students: [
        {
            supervision_id: 'supervision-1',
            student: {
                id: 'student-1',
                name: 'Ahmad Fauzi',
                identity_number: '5210419022',
            },
            role_type: 'pembimbing_1',
            thesis_title: 'Judul',
            verified_sessions: 3,
            last_guidance_at: '2026-12-10T09:00:00+07:00',
            is_passive: true,
        },
    ],
    total: 1,
};

const applications: LecturerSupervisionApplication[] = [
    {
        id: 'application-1',
        student: { id: 'student-2', name: 'Siti Rahmawati' },
        guidance_type: 'skripsi',
        role_type: 'pembimbing_1',
        thesis_title: 'Sistem Informasi Bimbingan',
        reason: null,
        status: 'submitted',
        submitted_at: '2026-12-13T09:00:00+07:00',
    },
];

describe('fetchLecturerDashboard', () => {
    it('returns the dashboard with supporting lecturer data', async () => {
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/dashboard`, () =>
                respond(mockLecturerDashboard),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
                respond(logbook),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
                respond(students),
            ),
            http.get(
                `${API_BASE}/api/v1/lecturer/supervision-applications`,
                () => respond(applications),
            ),
        );

        await expect(fetchLecturerDashboard()).resolves.toEqual({
            dashboard: mockLecturerDashboard,
            logbook,
            students: students.students,
            applications,
        });
    });

    it('keeps the dashboard when the logbook request fails', async () => {
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/dashboard`, () =>
                respond(mockLecturerDashboard),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
                HttpResponse.json(
                    { success: false, message: 'Not found' },
                    { status: 404 },
                ),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
                respond(students),
            ),
        );

        const data = await fetchLecturerDashboard();

        expect(data.dashboard).toEqual(mockLecturerDashboard);
        expect(data.logbook).toBeNull();
        expect(data.students).toEqual(students.students);
        expect(data.applications).toEqual([]);
    });

    it('keeps the dashboard and logbook when the students request fails', async () => {
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/dashboard`, () =>
                respond(mockLecturerDashboard),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
                respond(logbook),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
                HttpResponse.json(
                    { success: false, message: 'Not found' },
                    { status: 404 },
                ),
            ),
        );

        const data = await fetchLecturerDashboard();

        expect(data.dashboard).toEqual(mockLecturerDashboard);
        expect(data.logbook).toEqual(logbook);
        expect(data.students).toBeNull();
        expect(data.applications).toEqual([]);
    });

    it('keeps the dashboard when both optional requests fail', async () => {
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/dashboard`, () =>
                respond(mockLecturerDashboard),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
                HttpResponse.json(
                    { success: false, message: 'Not found' },
                    { status: 404 },
                ),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
                HttpResponse.json(
                    { success: false, message: 'Not found' },
                    { status: 404 },
                ),
            ),
        );

        const data = await fetchLecturerDashboard();

        expect(data.dashboard).toEqual(mockLecturerDashboard);
        expect(data.logbook).toBeNull();
        expect(data.students).toBeNull();
        expect(data.applications).toEqual([]);
    });

    it('keeps the dashboard when the applications request fails', async () => {
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/dashboard`, () =>
                respond(mockLecturerDashboard),
            ),
            http.get(
                `${API_BASE}/api/v1/lecturer/supervision-applications`,
                () =>
                    HttpResponse.json(
                        { success: false, message: 'Not found' },
                        { status: 404 },
                    ),
            ),
        );

        const data = await fetchLecturerDashboard();

        expect(data.dashboard).toEqual(mockLecturerDashboard);
        expect(data.applications).toBeNull();
    });

    it('rejects when the dashboard request fails', async () => {
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/dashboard`, () =>
                HttpResponse.json(
                    { success: false, message: 'Bad request' },
                    { status: 400 },
                ),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
                respond(logbook),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
                respond(students),
            ),
        );

        await expect(fetchLecturerDashboard()).rejects.toThrow();
    });
});
