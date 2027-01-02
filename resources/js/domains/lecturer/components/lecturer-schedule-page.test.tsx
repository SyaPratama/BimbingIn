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

    it('opens reschedule dialog and submits rescheduled payload with reason', async () => {
        let receivedPayload: unknown;
        server.use(
            http.patch(
                `${API_BASE}/api/v1/lecturer/sessions/session-1/decide`,
                async ({ request: httpRequest }) => {
                    receivedPayload = await httpRequest.json();
                    return respond({
                        id: request.session_id,
                        supervision_id: request.supervision_id,
                        topic: request.topic,
                        scheduled_at: '2027-01-10T10:00:00+07:00',
                        duration_minutes: 45,
                        mode: 'online',
                        location_or_url: 'https://meet.example.com/resched',
                        status: 'rescheduled',
                        status_badge: {
                            label: 'Rescheduled',
                            variant: 'info',
                        },
                    });
                },
            ),
        );

        const user = userEvent.setup();
        renderPage();
        await user.click(
            await screen.findByRole('button', { name: 'Usul ulang' }),
        );
        const dialog = screen.getByRole('dialog', {
            name: 'Usulkan jadwal ulang',
        });
        await user.type(
            dialog.querySelector('input[type="datetime-local"]')!,
            '2027-01-10T10:00',
        );
        const duration = screen.getByRole('spinbutton', {
            name: 'Durasi (menit)',
        });
        await user.clear(duration);
        await user.type(duration, '45');
        await user.selectOptions(
            screen.getByRole('combobox', { name: 'Mode' }),
            'online',
        );
        await user.type(
            screen.getByRole('textbox', { name: 'Lokasi / tautan' }),
            'https://meet.example.com/resched',
        );
        await user.type(
            screen.getByRole('textbox', { name: 'Alasan penjadwalan ulang' }),
            'Ada rapat fakultas.',
        );
        await user.click(screen.getByRole('button', { name: 'Kirim usulan' }));

        expect(
            await screen.findByRole('heading', {
                name: 'Jadwal diusulkan ulang',
            }),
        ).toBeInTheDocument();
        expect(receivedPayload).toEqual({
            decision: 'rescheduled',
            status_reason: 'Ada rapat fakultas.',
            rescheduled_at: '2027-01-10T10:00:00+07:00',
            duration_minutes: 45,
            mode: 'online',
            location_or_url: 'https://meet.example.com/resched',
        });
    });

    it('manages recurring availability slots and date exceptions', async () => {
        let savedSlots: unknown = null;
        let savedException: unknown = null;
        server.use(
            http.put(
                `${API_BASE}/api/v1/lecturer/availabilities`,
                async ({ request: httpRequest }) => {
                    savedSlots = await httpRequest.json();
                    return respond([]);
                },
            ),
            http.post(
                `${API_BASE}/api/v1/lecturer/availability-exceptions`,
                async ({ request: httpRequest }) => {
                    savedException = await httpRequest.json();
                    return respond({
                        id: 'exc-1',
                        exception_date: '2027-01-15',
                        reason: 'Rapat senat',
                    });
                },
            ),
        );

        const user = userEvent.setup();
        renderPage();
        await user.click(
            await screen.findByRole('button', { name: 'Atur slot & libur' }),
        );
        await user.click(screen.getByRole('button', { name: 'Simpan slot' }));
        expect(await screen.findByRole('status')).toHaveTextContent(
            'Slot ketersediaan berulang berhasil disimpan.',
        );
        expect(savedSlots).toEqual({
            availabilities: [
                {
                    day_of_week: 1,
                    start_time: '09:00',
                    end_time: '12:00',
                    max_quota: 3,
                    default_mode: 'offline',
                    default_location: null,
                    is_active: true,
                },
            ],
        });

        await user.click(
            screen.getByRole('tab', { name: 'Pengecualian tanggal' }),
        );
        const dateInput = screen
            .getByRole('dialog')
            .querySelector('input[type="date"]')!;
        await user.type(dateInput, '2027-01-15');
        await user.type(
            screen.getByRole('textbox', { name: 'Alasan (opsional)' }),
            'Rapat senat',
        );
        await user.click(screen.getByRole('button', { name: 'Tambah' }));
        expect(await screen.findByRole('status')).toHaveTextContent(
            'Tanggal libur / pengecualian ditambahkan.',
        );
        expect(savedException).toEqual({
            exception_date: '2027-01-15',
            reason: 'Rapat senat',
        });
    });

    it('cancels an approved session with a required reason', async () => {
        const now = new Date();
        const approvedEntry: LogbookEntry = {
            session_id: 'session-approved',
            supervision_id: 'supervision-1',
            topic: 'Review Bab 4',
            scheduled_at: now.toISOString(),
            session_status: 'approved',
            note: null,
        };
        let receivedPayload: unknown = null;
        let receivedKey: string | null = null;

        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
                respond([approvedEntry]),
            ),
            http.patch(
                `${API_BASE}/api/v1/lecturer/sessions/session-approved/cancel`,
                async ({ request: httpRequest }) => {
                    receivedKey = httpRequest.headers.get('Idempotency-Key');
                    receivedPayload = await httpRequest.json();
                    return respond({
                        id: approvedEntry.session_id,
                        supervision_id: approvedEntry.supervision_id,
                        topic: approvedEntry.topic,
                        scheduled_at: approvedEntry.scheduled_at,
                        duration_minutes: 30,
                        mode: 'offline',
                        location_or_url: 'Ruang 101',
                        status: 'cancelled',
                        status_badge: {
                            label: 'Dibatalkan',
                            variant: 'danger',
                        },
                    });
                },
            ),
        );

        const user = userEvent.setup();
        renderPage();
        await user.click(
            await screen.findByRole('button', {
                name: 'Batalkan sesi Rizky Aditya',
            }),
        );
        const submit = screen.getByRole('button', { name: 'Batalkan sesi' });
        expect(submit).toBeDisabled();
        await user.type(
            screen.getByRole('textbox', { name: 'Alasan pembatalan' }),
            'Dinas luar kota.',
        );
        await user.click(submit);

        expect(
            await screen.findByRole('heading', {
                name: 'Sesi bimbingan dibatalkan',
            }),
        ).toBeInTheDocument();
        expect(receivedPayload).toEqual({ reason: 'Dinas luar kota.' });
        expect(receivedKey).toBe('schedule-decision-key');
    });
});
