import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { mockSessionDetail } from '@/test/mocks/data';
import { server } from '@/test/setup';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import type { SessionDetail, StudentDashboard } from '@/shared/types/api';
import { StudentDashboard as StudentDashboardPage } from './student-dashboard';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const SESSION_ID = '55555555-5555-4555-8555-555555555555';

const respond = <T,>(data: T) =>
    HttpResponse.json({
        success: true,
        message: 'OK',
        data,
        meta: { timestamp: '2026-12-14T01:00:00Z' },
    });

const baseDashboard = (): StudentDashboard => ({
    has_active_supervision: true,
    empty_state: null,
    nearest_session: {
        id: SESSION_ID,
        topic: 'Revisi BAB I',
        scheduled_at: '2099-12-17T10:00:00+07:00',
        status: 'approved',
        lecturer_name: 'Dr. Budi Santoso',
    },
    verified_sessions_by_lecturer: [
        {
            supervision_id: 'supervision-1',
            lecturer_name: 'Dr. Budi Santoso',
            role_type: 'pembimbing_1',
            verified_count: 4,
        },
        {
            supervision_id: 'supervision-2',
            lecturer_name: 'Jane Smith',
            role_type: 'pembimbing_2',
            verified_count: 2,
        },
    ],
    latest_document: {
        id: 'document-1',
        title: 'BAB I',
        stage: 'bab_1',
        review_status: 'revision_needed',
    },
    badges: {
        unread_notifications: 2,
        pending_schedules: 1,
        unverified_notes: 0,
        pending_documents: 0,
    },
});

const sessionDetail = (): SessionDetail => ({
    ...mockSessionDetail,
    id: SESSION_ID,
    topic: 'Revisi BAB I',
    scheduled_at: '2099-12-17T10:00:00+07:00',
    mode: 'offline',
    location_or_url: 'Ruang 3.2',
});

const serveDashboard = (
    dashboard: StudentDashboard = baseDashboard(),
    detailResponse: () => Response = () => respond(sessionDetail()),
) => {
    server.use(
        http.get(`${API_BASE}/api/v1/student/dashboard`, () =>
            respond(dashboard),
        ),
        http.get(`${API_BASE}/api/v1/student/sessions/:sessionId`, () =>
            detailResponse(),
        ),
    );
};

describe('StudentDashboard', () => {
    beforeEach(() => {
        serveDashboard();
    });

    it('renders the student home sections from the dashboard API', async () => {
<<<<<<< HEAD
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" teamSlug="acme-corp" />);
=======
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" />);
>>>>>>> origin/main

        expect(screen.getByText('Halo, Rina')).toBeInTheDocument();
        expect(screen.getByText('RP')).toBeInTheDocument();

        expect(await screen.findByText('Revisi BAB I')).toBeInTheDocument();
        expect(
            screen.getByRole('img', { name: '2 notifikasi belum dibaca' }),
        ).toBeInTheDocument();
        expect(screen.getByText(/10\.00 WIB/)).toBeInTheDocument();
        expect(screen.getByText('Dijadwalkan')).toBeInTheDocument();
        expect(
            screen.getByText('Dr. Budi Santoso · Ruang 3.2'),
        ).toBeInTheDocument();

        expect(screen.getByText('6 sesi')).toBeInTheDocument();
        expect(
            screen.getByText('Diverifikasi oleh Dr. Budi Santoso, Jane Smith'),
        ).toBeInTheDocument();

        const main = screen.getByRole('main');
        expect(
            within(main).getByText('Dr. Budi Santoso, Jane Smith'),
        ).toBeInTheDocument();
        expect(within(main).getByText('1 menunggu')).toBeInTheDocument();
        expect(within(main).getByText('6 terverifikasi')).toBeInTheDocument();
        expect(within(main).getByText('Perlu revisi')).toBeInTheDocument();
        expect(
            within(main).getByText('Belum ada tugas mendatang'),
        ).toBeInTheDocument();
    });

    it('keeps unavailable destinations disabled and marks Beranda current', async () => {
<<<<<<< HEAD
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" teamSlug="acme-corp" />);
=======
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" />);
>>>>>>> origin/main
        await screen.findByText('Revisi BAB I');

        const main = screen.getByRole('main');
        for (const name of [
            'Lihat detail',
            'Lihat logbook',
            'Lihat semua',
<<<<<<< HEAD
=======
            /^Jadwal/,
            /^Logbook/,
>>>>>>> origin/main
            /^Dokumen/,
        ]) {
            expect(within(main).getByRole('button', { name })).toBeDisabled();
        }
        expect(
            within(main).queryByRole('button', { name: /Dosen pembimbing/ }),
        ).toBeNull();

<<<<<<< HEAD
        // Jadwal dan Logbook sekarang adalah links, bukan buttons
        expect(
            within(main).getByRole('link', { name: /^Jadwal/ }),
        ).toHaveAttribute('href', expect.stringContaining('/student/schedule'));
        expect(
            within(main).getByRole('link', { name: /^Logbook/ }),
        ).toHaveAttribute('href', expect.stringContaining('/student/logbook'));

=======
>>>>>>> origin/main
        const nav = screen.getByRole('navigation', {
            name: 'Navigasi utama',
        });
        expect(within(nav).getByText('Beranda')).toHaveAttribute(
            'aria-current',
            'page',
        );
<<<<<<< HEAD
        // Jadwal dan Logbook di nav sekarang adalah links, tidak disabled buttons
        expect(
            within(nav).getByRole('link', { name: 'Jadwal' }),
        ).toHaveAttribute('href', expect.stringContaining('/student/schedule'));
        expect(
            within(nav).getByRole('link', { name: 'Logbook' }),
        ).toHaveAttribute('href', expect.stringContaining('/student/logbook'));
        // Dokumen dan Profil masih disabled buttons
        for (const name of ['Dokumen', 'Profil']) {
=======
        for (const name of ['Jadwal', 'Logbook', 'Dokumen', 'Profil']) {
>>>>>>> origin/main
            expect(within(nav).getByRole('button', { name })).toBeDisabled();
        }
    });

    it('shows the no-supervisor state instead of dashboard cards', async () => {
        serveDashboard({
            ...baseDashboard(),
            has_active_supervision: false,
            empty_state: 'NO_SUPERVISOR_ASSIGNED',
            nearest_session: null,
        });

<<<<<<< HEAD
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" teamSlug="acme-corp" />);
=======
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" />);
>>>>>>> origin/main

        expect(
            await screen.findByText('Belum ada dosen pembimbing'),
        ).toBeInTheDocument();
        expect(screen.queryByText('Revisi BAB I')).not.toBeInTheDocument();
        expect(screen.queryByText('Tugas mendatang')).not.toBeInTheDocument();
        expect(
            screen.getByRole('navigation', { name: 'Navigasi utama' }),
        ).toBeInTheDocument();
    });

    it('keeps the session banner when session detail cannot be loaded', async () => {
        serveDashboard(baseDashboard(), () =>
            HttpResponse.json(
                { success: false, message: 'Not found' },
                { status: 404 },
            ),
        );

<<<<<<< HEAD
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" teamSlug="acme-corp" />);
=======
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" />);
>>>>>>> origin/main

        expect(await screen.findByText('Revisi BAB I')).toBeInTheDocument();
        expect(screen.getByText('Dr. Budi Santoso')).toBeInTheDocument();
    });

    it('shows an error state and retries the dashboard request', async () => {
        let dashboardCalls = 0;
        server.use(
            http.get(`${API_BASE}/api/v1/student/dashboard`, () => {
                dashboardCalls += 1;

                return dashboardCalls === 1
                    ? HttpResponse.json(
                          { success: false, message: 'Bad request' },
                          { status: 400 },
                      )
                    : respond(baseDashboard());
            }),
            http.get(`${API_BASE}/api/v1/student/sessions/:sessionId`, () =>
                respond(sessionDetail()),
            ),
        );

<<<<<<< HEAD
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" teamSlug="acme-corp" />);
=======
        renderWithProviders(<StudentDashboardPage userName="Rina Pratama" />);
>>>>>>> origin/main

        expect(
            await screen.findByRole('heading', {
                name: 'Gagal memuat beranda',
            }),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', { name: 'Coba lagi' }),
        );

        expect(await screen.findByText('Revisi BAB I')).toBeInTheDocument();
        expect(dashboardCalls).toBe(2);
    });
});
