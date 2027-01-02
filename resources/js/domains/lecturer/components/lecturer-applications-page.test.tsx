import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { API_ENDPOINTS } from '@/shared/constants/api';
import type { LecturerSupervisionApplication } from '@/shared/types/api';
import { server } from '@/test/setup';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import { LecturerApplicationsPage } from './lecturer-applications-page';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
let decisionPayload: unknown;
let endPayload: unknown;

const createApplication = (
    overrides: Partial<LecturerSupervisionApplication> = {},
): LecturerSupervisionApplication => ({
    id: 'application-rina',
    student: { id: 'student-rina', name: 'Rina Prasetya' },
    guidance_type: 'skripsi',
    role_type: 'pembimbing_1',
    thesis_title: 'Aplikasi Peminjaman Alat Laboratorium Berbasis Web',
    reason: 'Topik saya sesuai dengan bidang penelitian dosen.',
    status: 'submitted',
    decision_reason: null,
    submitted_at: '2026-09-14T08:00:00+07:00',
    supervision_id: null,
    ...overrides,
});

const respond = <T,>(data: T) =>
    HttpResponse.json({
        success: true,
        message: 'OK',
        data,
        meta: { timestamp: '2026-09-14T08:00:00Z' },
    });

const mockApplications = (applications: LecturerSupervisionApplication[]) => {
    server.use(
        http.get(
            `${API_BASE}${API_ENDPOINTS.LECTURER.SUPERVISION_APPLICATIONS}`,
            () => respond(applications),
        ),
    );
};

const renderPage = () =>
    renderWithProviders(
        <LecturerApplicationsPage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
        />,
    );

describe('LecturerApplicationsPage', () => {
    beforeEach(() => {
        decisionPayload = undefined;
        endPayload = undefined;
    });

    it('shows applications from the API and filters them by search and status', async () => {
        const user = userEvent.setup();
        mockApplications([
            createApplication(),
            createApplication({
                id: 'application-yoga',
                student: { id: 'student-yoga', name: 'Yoga Saputra' },
                thesis_title: 'Sistem Antrean Layanan Administrasi Kampus',
                status: 'accepted',
                supervision_id: 'supervision-yoga',
            }),
        ]);
        renderPage();

        expect(
            await screen.findByRole('heading', { name: 'Pengajuan masuk' }),
        ).toBeInTheDocument();
        const table = screen.getByRole('table', {
            name: 'Daftar pengajuan bimbingan',
        });
        expect(within(table).getByText('Rina Prasetya')).toBeInTheDocument();
        expect(within(table).getByText('Yoga Saputra')).toBeInTheDocument();

        await user.type(
            screen.getByRole('searchbox', { name: 'Cari nama atau judul' }),
            'Rina',
        );
        expect(screen.getByText('Rina Prasetya')).toBeInTheDocument();
        expect(screen.queryByText('Yoga Saputra')).not.toBeInTheDocument();

        await user.clear(
            screen.getByRole('searchbox', { name: 'Cari nama atau judul' }),
        );
        await user.click(screen.getByRole('tab', { name: 'Pengajuan (1)' }));
        expect(screen.getByText('Rina Prasetya')).toBeInTheDocument();
        expect(screen.queryByText('Yoga Saputra')).not.toBeInTheDocument();

        await user.click(screen.getByRole('tab', { name: 'Aktif' }));
        expect(screen.getByText('Yoga Saputra')).toBeInTheDocument();
        expect(screen.queryByText('Rina Prasetya')).not.toBeInTheDocument();
    });

    it('accepts a submitted application through the API', async () => {
        const user = userEvent.setup();
        const pendingApplication = createApplication();
        mockApplications([pendingApplication]);
        server.use(
            http.patch(
                `${API_BASE}${API_ENDPOINTS.LECTURER.SUPERVISION_APPLICATION_DECISION.replace(':applicationId', ':applicationId')}`,
                async ({ request }) => {
                    decisionPayload = await request.json();
                    return respond(
                        createApplication({
                            status: 'accepted',
                            supervision_id: 'supervision-rina',
                        }),
                    );
                },
            ),
        );
        renderPage();

        await user.click(
            await screen.findByRole('button', {
                name: 'Tinjau pengajuan Rina Prasetya',
            }),
        );
        expect(screen.getByText('ALASAN MEMILIH DOSEN')).toBeInTheDocument();

        await user.click(
            screen.getByRole('button', { name: 'Terima pengajuan' }),
        );
        const dialog = screen.getByRole('dialog');
        expect(
            within(dialog).getByText(
                'Terima Rina sebagai mahasiswa bimbingan?',
            ),
        ).toBeInTheDocument();
        await user.click(
            within(dialog).getByRole('button', { name: 'Ya, terima' }),
        );

        expect(
            screen.getByRole('heading', { name: 'Pengajuan diterima' }),
        ).toBeInTheDocument();
        expect(decisionPayload).toEqual({ decision: 'accepted' });

        await user.click(
            screen.getByRole('button', { name: 'Pengajuan lain' }),
        );
        const acceptedRow = screen
            .getByText('Rina Prasetya')
            .closest('tr') as HTMLElement;
        expect(within(acceptedRow).getByText('Aktif')).toBeInTheDocument();
    });

    it('sends the selected rejection reason to the API', async () => {
        const user = userEvent.setup();
        mockApplications([createApplication()]);
        server.use(
            http.patch(
                `${API_BASE}${API_ENDPOINTS.LECTURER.SUPERVISION_APPLICATION_DECISION.replace(':applicationId', ':applicationId')}`,
                async ({ request }) => {
                    decisionPayload = await request.json();
                    return respond(
                        createApplication({
                            status: 'rejected',
                            decision_reason: 'Topik perlu diperjelas',
                            decided_at: '2026-09-15T08:00:00+07:00',
                        }),
                    );
                },
            ),
        );
        renderPage();

        await user.click(
            await screen.findByRole('button', {
                name: 'Tinjau pengajuan Rina Prasetya',
            }),
        );
        await user.click(
            screen.getByRole('button', { name: 'Tolak pengajuan' }),
        );

        const dialog = screen.getByRole('dialog');
        await user.click(
            within(dialog).getByRole('radio', {
                name: 'Topik perlu diperjelas',
            }),
        );
        await user.click(
            within(dialog).getByRole('button', { name: 'Tolak pengajuan' }),
        );

        expect(
            screen.getByRole('heading', { name: 'Pengajuan ditolak' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Topik perlu diperjelas')).toBeInTheDocument();
        expect(decisionPayload).toEqual({
            decision: 'rejected',
            decision_reason: 'Topik perlu diperjelas',
        });
    });

    it('requires and sends a reason when ending an active supervision', async () => {
        const user = userEvent.setup();
        mockApplications([
            createApplication({
                status: 'accepted',
                supervision_id: 'supervision-rina',
            }),
        ]);
        server.use(
            http.patch(
                `${API_BASE}${API_ENDPOINTS.LECTURER.SUPERVISION_APPLICATION_END.replace(':applicationId', ':applicationId')}`,
                async ({ request }) => {
                    endPayload = await request.json();
                    return respond(
                        createApplication({
                            status: 'terminated',
                            supervision_id: 'supervision-rina',
                            decision_reason: 'Mahasiswa pindah pembimbing.',
                            ended_at: '2026-09-16T08:00:00+07:00',
                        }),
                    );
                },
            ),
        );
        renderPage();

        await user.click(
            await screen.findByRole('button', {
                name: 'Lihat pengajuan Rina Prasetya',
            }),
        );
        await user.click(
            screen.getByRole('button', { name: 'Akhiri bimbingan' }),
        );

        const dialog = screen.getByRole('dialog');
        const submit = within(dialog).getByRole('button', {
            name: 'Akhiri bimbingan',
        });
        expect(submit).toBeDisabled();
        await user.type(
            within(dialog).getByLabelText('Alasan mengakhiri bimbingan'),
            'Mahasiswa pindah pembimbing.',
        );
        await user.click(submit);

        expect(
            screen.getByRole('heading', { name: 'Bimbingan diakhiri' }),
        ).toBeInTheDocument();
        expect(endPayload).toEqual({
            reason: 'Mahasiswa pindah pembimbing.',
        });
    });
});
