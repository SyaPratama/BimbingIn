import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '@/test/setup';
import { renderWithProviders, screen } from '@/test/utils/render';
import type {
    LecturerStudent,
    LecturerStudentsData,
    LogbookEntry,
} from '@/shared/types/api';
import { LecturerSchedulePage } from './lecturer-schedule-page';

const mocks = vi.hoisted(() => ({
    routerPost: vi.fn(),
    createIdempotencyKey: vi.fn(() => 'schedule-decision-key'),
}));

vi.mock('@inertiajs/react', () => ({
    router: { post: mocks.routerPost },
    Link: 'a',
}));

vi.mock('@/shared/utils/idempotency', () => ({
    createIdempotencyKey: mocks.createIdempotencyKey,
}));

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const respond = <T,>(data: T) =>
    HttpResponse.json({
        success: true,
        message: 'OK',
        data,
        meta: { timestamp: '2027-01-02T01:00:00Z' },
    });

const student: LecturerStudent = {
    supervision_id: 'supervision-1',
    role_type: 'pembimbing_1',
    thesis_title: 'Thesis',
    verified_sessions: 1,
    last_guidance_at: null,
    is_passive: false,
    student: {
        id: 'student-1',
        name: 'Rizky Aditya',
        identity_number: '12345',
    },
};

const request: LogbookEntry = {
    session_id: 'session-1',
    supervision_id: 'supervision-1',
    topic: 'Diskusi instrumen kuesioner',
    scheduled_at: '2027-01-06T03:00:00.000Z',
    session_status: 'pending',
    note: null,
};

const studentData: LecturerStudentsData = {
    students: [student],
    total: 1,
};

const serveSchedule = () => {
    server.use(
        http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
            respond(studentData),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
            respond([request]),
        ),
    );
};

const renderPage = () =>
    renderWithProviders(
        <LecturerSchedulePage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
        />,
    );

describe('LecturerSchedulePage', () => {
    beforeEach(() => {
        mocks.routerPost.mockReset();
        mocks.createIdempotencyKey.mockClear();
        serveSchedule();
    });

    it('shows pending requests and confirms one with an idempotency key', async () => {
        let receivedKey: string | null = null;
        server.use(
            http.patch(
                `${API_BASE}/api/v1/lecturer/sessions/session-1/decide`,
                async ({ request: httpRequest }) => {
                    receivedKey = httpRequest.headers.get('Idempotency-Key');
                    expect(await httpRequest.json()).toEqual({
                        decision: 'approved',
                    });

                    return respond({
                        id: request.session_id,
                        supervision_id: request.supervision_id,
                        topic: request.topic,
                        scheduled_at: request.scheduled_at,
                        duration_minutes: 30,
                        mode: 'online',
                        location_or_url: null,
                        status: 'approved',
                        status_badge: { label: 'Approved', variant: 'success' },
                    });
                },
            ),
        );
        const user = userEvent.setup();
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Permintaan menunggu',
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('Rizky Aditya')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Terima' }));

        expect(
            await screen.findByRole('heading', {
                name: 'Permintaan jadwal diterima',
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('Diskusi instrumen kuesioner')).toBeVisible();
        expect(receivedKey).toBe('schedule-decision-key');
        expect(mocks.createIdempotencyKey).toHaveBeenCalledOnce();
    });

    it('requires a rejection reason and shows the rejection result', async () => {
        let receivedPayload: unknown;
        let receivedKey: string | null = null;
        server.use(
            http.patch(
                `${API_BASE}/api/v1/lecturer/sessions/session-1/decide`,
                async ({ request: httpRequest }) => {
                    receivedKey = httpRequest.headers.get('Idempotency-Key');
                    receivedPayload = await httpRequest.json();

                    return respond({
                        id: request.session_id,
                        supervision_id: request.supervision_id,
                        topic: request.topic,
                        scheduled_at: request.scheduled_at,
                        duration_minutes: 30,
                        mode: 'online',
                        location_or_url: null,
                        status: 'rejected',
                        status_badge: { label: 'Rejected', variant: 'danger' },
                    });
                },
            ),
        );
        const user = userEvent.setup();
        renderPage();

        await user.click(await screen.findByRole('button', { name: 'Tolak' }));
        const submit = screen.getByRole('button', {
            name: 'Tolak permintaan',
        });
        expect(submit).toBeDisabled();
        await user.type(
            screen.getByRole('textbox', { name: 'Alasan penolakan' }),
            'Jadwal bentrok.',
        );
        await user.click(submit);

        expect(
            await screen.findByRole('heading', {
                name: 'Permintaan jadwal ditolak',
            }),
        ).toBeInTheDocument();
        expect(receivedPayload).toEqual({
            decision: 'rejected',
            status_reason: 'Jadwal bentrok.',
        });
        expect(receivedKey).toBe('schedule-decision-key');
    });
});
