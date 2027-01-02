import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '@/test/setup';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import type {
    LecturerDashboard,
    LecturerStudent,
    LecturerSupervisionApplication,
    LecturerStudentsData,
    LogbookEntry,
} from '@/shared/types/api';
import { LecturerDashboard as LecturerDashboardPage } from './lecturer-dashboard';

const routerPost = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/react', () => ({
    router: { post: routerPost },
    Link: 'a',
}));

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const respond = <T,>(data: T) =>
    HttpResponse.json({
        success: true,
        message: 'OK',
        data,
        meta: { timestamp: '2026-12-14T01:00:00Z' },
    });

const baseDashboard = (): LecturerDashboard => ({
    active_students: 12,
    pending_sessions: 2,
    submitted_notes: 2,
    pending_documents: 1,
    today_agenda: [
        {
            id: 'session-1',
            student_name: 'Ahmad Fauzi',
            topic: 'Revisi Bab 3 · metode penelitian',
            scheduled_at: '2026-12-14T09:00:00+07:00',
            status: 'approved',
        },
        {
            id: 'session-2',
            student_name: 'Siti Rahmawati',
            topic: 'Seminar proposal',
            scheduled_at: '2026-12-14T13:30:00+07:00',
            status: 'rescheduled',
        },
    ],
    badges: {
        unread_notifications: 3,
        pending_schedules: 2,
        unverified_notes: 2,
        pending_documents: 1,
    },
});

const baseStudents = (): LecturerStudentsData => ({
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
            last_guidance_at: '2026-11-14T09:00:00+07:00',
            is_passive: true,
        },
        {
            supervision_id: 'supervision-2',
            student: {
                id: 'student-2',
                name: 'Siti Rahmawati',
                identity_number: '5210419008',
            },
            role_type: 'pembimbing_1',
            thesis_title: 'Judul',
            verified_sessions: 5,
            last_guidance_at: '2026-12-10T09:00:00+07:00',
            is_passive: false,
        },
        {
            supervision_id: 'supervision-3',
            student: {
                id: 'student-3',
                name: 'Rina Prasetya',
                identity_number: '5210419011',
            },
            role_type: 'pembimbing_1',
            thesis_title: 'Judul',
            verified_sessions: 2,
            last_guidance_at: '2026-12-08T09:00:00+07:00',
            is_passive: false,
        },
        {
            supervision_id: 'supervision-4',
            student: {
                id: 'student-4',
                name: 'Dimas Prakoso',
                identity_number: '5210419012',
            },
            role_type: 'pembimbing_1',
            thesis_title: 'Judul',
            verified_sessions: 1,
            last_guidance_at: '2026-12-05T09:00:00+07:00',
            is_passive: false,
        },
    ],
    total: 4,
});

const noteEntry = (
    sessionId: string,
    supervisionId: string,
    status: 'submitted' | 'verified',
    submittedAt: string,
    verifiedAt: string | null,
    scheduledAt: string,
): LogbookEntry => ({
    session_id: sessionId,
    supervision_id: supervisionId,
    topic: 'Topik',
    scheduled_at: scheduledAt,
    session_status: 'completed',
    note: {
        id: `note-${sessionId}`,
        verification_status: status,
        discussion_summary: 'Ringkasan',
        next_action_plan: 'Rencana',
        lecturer_feedback: null,
        submitted_at: submittedAt,
        verified_at: verifiedAt,
    },
});

const baseLogbook = (): LogbookEntry[] => [
    {
        session_id: 'session-request-1',
        supervision_id: 'supervision-2',
        topic: 'Diskusi proposal',
        scheduled_at: '2026-12-14T15:00:00+07:00',
        session_status: 'pending',
        note: null,
    },
    {
        session_id: 'session-request-2',
        supervision_id: 'supervision-1',
        topic: 'Revisi Bab 2',
        scheduled_at: '2026-12-15T09:00:00+07:00',
        session_status: 'pending',
        note: null,
    },
    noteEntry(
        'session-b',
        'supervision-2',
        'submitted',
        '2026-12-13T09:00:00+07:00',
        null,
        '2026-12-12T10:00:00+07:00',
    ),
    noteEntry(
        'session-a',
        'supervision-1',
        'submitted',
        '2026-12-12T09:00:00+07:00',
        null,
        '2026-12-11T10:00:00+07:00',
    ),
    noteEntry(
        'session-c',
        'supervision-3',
        'verified',
        '2026-12-08T09:00:00+07:00',
        '2026-12-09T09:00:00+07:00',
        '2026-12-08T10:00:00+07:00',
    ),
    noteEntry(
        'session-d',
        'supervision-4',
        'verified',
        '2026-12-05T09:00:00+07:00',
        '2026-12-06T09:00:00+07:00',
        '2026-12-05T10:00:00+07:00',
    ),
];

const baseApplications = (): LecturerSupervisionApplication[] => [
    {
        id: 'application-1',
        student: {
            id: 'student-new',
            name: 'Fajar Pratama',
        },
        guidance_type: 'skripsi',
        role_type: 'pembimbing_1',
        thesis_title: 'Sistem Informasi Bimbingan',
        reason: null,
        status: 'submitted',
        submitted_at: '2026-12-13T09:00:00+07:00',
    },
];

const serveLecturer = (
    dashboard: LecturerDashboard = baseDashboard(),
    logbook: LogbookEntry[] | null = baseLogbook(),
    students: LecturerStudent[] | null = baseStudents().students,
    applications: LecturerSupervisionApplication[] | null = baseApplications(),
) => {
    server.use(
        http.get(`${API_BASE}/api/v1/lecturer/dashboard`, () =>
            respond(dashboard),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
            logbook
                ? respond(logbook)
                : HttpResponse.json(
                      { success: false, message: 'Not found' },
                      { status: 404 },
                  ),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
            students
                ? respond({ students, total: students.length })
                : HttpResponse.json(
                      { success: false, message: 'Not found' },
                      { status: 404 },
                  ),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/supervision-applications`, () =>
            applications
                ? respond(applications)
                : HttpResponse.json(
                      { success: false, message: 'Not found' },
                      { status: 404 },
                  ),
        ),
    );
};

const renderDashboard = () =>
    renderWithProviders(
        <LecturerDashboardPage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
        />,
    );

describe('LecturerDashboard', () => {
    beforeEach(() => {
        routerPost.mockReset();
        serveLecturer();
    });

    it('renders the lecturer home from dashboard, logbook, and students data', async () => {
        renderDashboard();

        expect(
            await screen.findByRole('heading', {
                name: /^Selamat (pagi|siang|sore|malam), Dr\. Budi$/,
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                '12 mahasiswa bimbingan · 2 catatan menunggu verifikasi',
            ),
        ).toBeInTheDocument();
        expect(screen.getByText('Dr. Budi Santoso')).toBeInTheDocument();
        expect(screen.getByText('Dosen · Informatika')).toBeInTheDocument();
        expect(screen.getAllByText('BS').length).toBeGreaterThanOrEqual(2);
        expect(
            screen.getByRole('button', {
                name: '3 notifikasi belum dibaca',
            }),
        ).toBeEnabled();

        const banner = screen.getByRole('region', {
            name: 'Catatan menunggu verifikasi',
        });
        expect(
            within(banner).getByRole('heading', {
                name: '2 catatan menunggu verifikasi',
            }),
        ).toBeInTheDocument();
        expect(
            within(banner).getByText(
                /Terlama menunggu .* — Ahmad Fauzi, sesi 11 Desember 2026/,
            ),
        ).toBeInTheDocument();
        expect(
            within(banner).getByRole('link', { name: 'Tinjau antrean' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/verification');

        const agenda = screen.getByRole('region', {
            name: 'Jadwal hari ini',
        });
        expect(
            within(agenda).getByRole('heading', { name: 'Jadwal hari ini' }),
        ).toBeInTheDocument();
        expect(within(agenda).getByText('09.00')).toBeInTheDocument();
        expect(within(agenda).getByText('13.30')).toBeInTheDocument();
        expect(within(agenda).getAllByText('WIB')).toHaveLength(2);
        expect(within(agenda).getAllByText('Dijadwalkan')).toHaveLength(2);
        expect(
            within(agenda).getAllByRole('button', { name: 'Lihat detail' }),
        ).toHaveLength(2);
        for (const button of within(agenda).getAllByRole('button', {
            name: 'Lihat detail',
        })) {
            expect(button).toBeDisabled();
        }
        expect(
            within(agenda).getByRole('link', { name: 'Buka kalender' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/schedule');

        const requests = screen.getByRole('region', {
            name: 'Permintaan jadwal baru',
        });
        expect(within(requests).getByText('2 menunggu')).toBeInTheDocument();
        expect(
            within(requests).getByText('Siti Rahmawati'),
        ).toBeInTheDocument();
        expect(
            within(requests).getByText('Diskusi proposal · 14 Des · 15.00'),
        ).toBeInTheDocument();
        expect(
            within(requests).getByRole('link', { name: 'Buka kalender' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/schedule');

        const applications = screen.getByRole('region', {
            name: 'Pengajuan pembimbing masuk',
        });
        expect(
            within(applications).getByText('Fajar Pratama'),
        ).toBeInTheDocument();
        expect(
            within(applications).getByText(
                'Sistem Informasi Bimbingan · skripsi · Pembimbing 1',
            ),
        ).toBeInTheDocument();
        expect(
            within(applications).getByRole('link', { name: 'Lihat semua' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/applications');

        const queue = screen.getByRole('region', {
            name: 'Antrean verifikasi',
        });
        expect(
            within(queue).getByRole('heading', { name: 'Antrean verifikasi' }),
        ).toBeInTheDocument();
        expect(within(queue).getByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(within(queue).getByText('Siti Rahmawati')).toBeInTheDocument();
        expect(
            within(queue).getAllByText('Sesi 11 Des · catatan dikirim 12 Des'),
        ).toHaveLength(1);
        expect(within(queue).getAllByText('menunggu')).toHaveLength(2);
        expect(
            within(queue).getByRole('link', { name: 'Lihat semua' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/verification');

        const attention = screen.getByRole('region', {
            name: 'Perlu perhatian',
        });
        expect(within(attention).getByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(
            within(attention).getByText(/3 bimbingan terverifikasi/),
        ).toBeInTheDocument();
        expect(
            within(attention).getByRole('button', { name: 'Jadwalkan sesi' }),
        ).toBeDisabled();

        const verified = screen.getByRole('region', {
            name: 'Baru diverifikasi',
        });
        expect(within(verified).getByText('Rina Prasetya')).toBeInTheDocument();
        expect(within(verified).getByText('Dimas Prakoso')).toBeInTheDocument();
        expect(
            within(verified).getByText('Sesi 8 Des · diverifikasi 9 Des'),
        ).toBeInTheDocument();
        expect(
            within(verified).getByRole('link', { name: 'Logbook' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/logbook');

        const nav = screen.getByRole('navigation', {
            name: 'Navigasi utama',
        });
        expect(
            within(nav).getByRole('link', { name: 'Beranda' }),
        ).toHaveAttribute('aria-current', 'page');
        expect(
            within(nav).getByRole('link', { name: 'Mahasiswa' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/students');
        expect(
            within(nav).getByRole('link', { name: 'Verifikasi 2' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/verification');
        expect(
            within(nav).getByRole('link', { name: 'Logbook' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/logbook');
        expect(
            within(nav).getByRole('link', { name: 'Jadwal' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/schedule');
        expect(
            within(nav).getByRole('link', { name: 'Dokumen' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/documents');

        await userEvent.click(screen.getByRole('button', { name: 'Keluar' }));
        expect(routerPost).toHaveBeenCalledWith('/logout');
    });

    it('links a completed session without a note to the note-entry screen', async () => {
        serveLecturer(
            {
                ...baseDashboard(),
                today_agenda: [
                    {
                        id: 'session-note',
                        student_name: 'Ahmad Fauzi',
                        topic: 'Revisi Bab 3',
                        scheduled_at: '2026-12-14T09:00:00+07:00',
                        status: 'completed',
                    },
                ],
            },
            [
                ...baseLogbook(),
                {
                    session_id: 'session-note',
                    supervision_id: 'supervision-1',
                    topic: 'Revisi Bab 3',
                    scheduled_at: '2026-12-14T09:00:00+07:00',
                    session_status: 'completed',
                    note: null,
                },
            ],
        );
        renderDashboard();

        const agenda = await screen.findByRole('region', {
            name: 'Jadwal hari ini',
        });
        expect(
            within(agenda).getByText('Menunggu catatan'),
        ).toBeInTheDocument();
        expect(
            within(agenda).getByRole('link', {
                name: 'Isi catatan untuk Ahmad Fauzi',
            }),
        ).toHaveAttribute(
            'href',
            '/tim-riset/lecturer/session-notes/session-note',
        );
    });

    it('shows a loading state while the dashboard request is pending', async () => {
        let releaseDashboard!: () => void;
        const dashboardGate = new Promise<void>((resolve) => {
            releaseDashboard = resolve;
        });

        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/dashboard`, async () => {
                await dashboardGate;

                return respond(baseDashboard());
            }),
        );
        renderDashboard();

        const loading = screen.getByRole('main', {
            name: 'Memuat beranda',
        });
        expect(loading).toHaveAttribute('aria-busy', 'true');

        releaseDashboard();

        expect(
            await screen.findByText(
                '12 mahasiswa bimbingan · 2 catatan menunggu verifikasi',
            ),
        ).toBeInTheDocument();
    });

    it('keeps the dashboard usable when logbook and students fail', async () => {
        serveLecturer(baseDashboard(), null, null);
        renderDashboard();

        const queue = await screen.findByRole('region', {
            name: 'Antrean verifikasi',
        });
        expect(
            within(queue).getByText('Antrean verifikasi belum dapat dimuat.'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('region', { name: 'Perlu perhatian' }),
        ).toHaveTextContent('Data mahasiswa belum dapat dimuat.');
        expect(
            screen.getByRole('region', { name: 'Baru diverifikasi' }),
        ).toHaveTextContent('Riwayat verifikasi belum dapat dimuat.');

        const banner = screen.getByRole('region', {
            name: 'Catatan menunggu verifikasi',
        });
        expect(
            within(banner).getByText(
                'Buka Logbook untuk meninjau catatan yang dikirim mahasiswa.',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                '12 mahasiswa bimbingan · 2 catatan menunggu verifikasi',
            ),
        ).toBeInTheDocument();
    });

    it('keeps the students section when only logbook fails', async () => {
        serveLecturer(baseDashboard(), null, baseStudents().students);
        renderDashboard();

        const queue = await screen.findByRole('region', {
            name: 'Antrean verifikasi',
        });
        expect(
            within(queue).getByText('Antrean verifikasi belum dapat dimuat.'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('region', { name: 'Perlu perhatian' }),
        ).toHaveTextContent('Ahmad Fauzi');
        expect(
            screen.getByRole('region', { name: 'Baru diverifikasi' }),
        ).toHaveTextContent('Riwayat verifikasi belum dapat dimuat.');
        expect(
            screen.getByRole('region', {
                name: 'Catatan menunggu verifikasi',
            }),
        ).toHaveTextContent(
            'Buka Logbook untuk meninjau catatan yang dikirim mahasiswa.',
        );
    });

    it('keeps the dashboard usable when only students fail', async () => {
        serveLecturer(baseDashboard(), baseLogbook(), null);
        renderDashboard();

        expect(
            await screen.findByText('Data mahasiswa belum dapat dimuat.'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('region', { name: 'Antrean verifikasi' }),
        ).toHaveTextContent('Antrean verifikasi belum dapat dimuat.');
        expect(
            screen.getByRole('region', { name: 'Baru diverifikasi' }),
        ).toHaveTextContent('Riwayat verifikasi belum dapat dimuat.');
        expect(
            screen.getByRole('region', {
                name: 'Catatan menunggu verifikasi',
            }),
        ).toHaveTextContent(
            'Buka Logbook untuk meninjau catatan yang dikirim mahasiswa.',
        );
        expect(
            screen.getByText(
                '12 mahasiswa bimbingan · 2 catatan menunggu verifikasi',
            ),
        ).toBeInTheDocument();
    });

    it('shows empty states when there is nothing to act on', async () => {
        serveLecturer(
            {
                active_students: 0,
                pending_sessions: 0,
                submitted_notes: 0,
                pending_documents: 0,
                today_agenda: [],
                badges: {
                    unread_notifications: 0,
                    pending_schedules: 0,
                    unverified_notes: 0,
                    pending_documents: 0,
                },
            },
            [],
            [],
            [],
        );
        renderDashboard();

        expect(
            await screen.findByText('Belum ada jadwal bimbingan hari ini.'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Tidak ada permintaan jadwal baru.'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Tidak ada pengajuan baru.'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('region', { name: 'Antrean verifikasi' }),
        ).toHaveTextContent('Tidak ada catatan yang menunggu verifikasi.');
        expect(
            screen.getByRole('region', { name: 'Perlu perhatian' }),
        ).toHaveTextContent('Semua mahasiswa bimbingan aktif.');
        expect(
            screen.getByText('Belum ada catatan yang baru diverifikasi.'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', {
                name: 'Tidak ada notifikasi belum dibaca',
            }),
        ).toBeEnabled();
        expect(
            screen.queryByRole('region', {
                name: 'Catatan menunggu verifikasi',
            }),
        ).toBeNull();
    });

    it('shows an error state and retries the dashboard request', async () => {
        let dashboardCalls = 0;
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/dashboard`, () => {
                dashboardCalls += 1;

                return dashboardCalls === 1
                    ? HttpResponse.json(
                          { success: false, message: 'Bad request' },
                          { status: 400 },
                      )
                    : respond(baseDashboard());
            }),
        );
        renderDashboard();

        expect(
            await screen.findByRole('heading', {
                name: 'Gagal memuat beranda',
            }),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', { name: 'Coba lagi' }),
        );

        expect(
            await screen.findByText(
                '12 mahasiswa bimbingan · 2 catatan menunggu verifikasi',
            ),
        ).toBeInTheDocument();
        expect(dashboardCalls).toBe(2);
    });
});
