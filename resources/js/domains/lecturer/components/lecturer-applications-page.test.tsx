import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import { LecturerApplicationsPage } from './lecturer-applications-page';

const routerPost = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/react', () => ({
    router: { post: routerPost },
    Link: 'a',
}));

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
        routerPost.mockReset();
    });

    it('shows demo applications and filters by search and status tabs', async () => {
        const user = userEvent.setup();
        renderPage();

        expect(
            screen.getByRole('heading', { name: 'Pengajuan masuk' }),
        ).toBeInTheDocument();
        const table = screen.getByRole('table', {
            name: 'Daftar pengajuan bimbingan',
        });
        expect(within(table).getByText('Rina Prasetya')).toBeInTheDocument();
        expect(within(table).getByText('Yoga Saputra')).toBeInTheDocument();
        expect(within(table).getByText('Intan Permata')).toBeInTheDocument();
        expect(within(table).getByText('Fajar Nugroho')).toBeInTheDocument();
        expect(within(table).getByText('Laras Wulandari')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Mode demo · keputusan tidak dikirim atau disimpan.',
            ),
        ).toBeInTheDocument();

        await user.type(
            screen.getByRole('searchbox', { name: 'Cari nama atau NIM' }),
            '5210419001',
        );
        expect(screen.getByText('Rina Prasetya')).toBeInTheDocument();
        expect(screen.queryByText('Yoga Saputra')).not.toBeInTheDocument();

        await user.clear(
            screen.getByRole('searchbox', { name: 'Cari nama atau NIM' }),
        );
        await user.click(screen.getByRole('tab', { name: 'Pengajuan (3)' }));
        expect(screen.getByText('Rina Prasetya')).toBeInTheDocument();
        expect(screen.getByText('Intan Permata')).toBeInTheDocument();
        expect(screen.queryByText('Fajar Nugroho')).not.toBeInTheDocument();

        await user.click(screen.getByRole('tab', { name: 'Aktif' }));
        expect(screen.getByText('Fajar Nugroho')).toBeInTheDocument();
        expect(screen.queryByText('Rina Prasetya')).not.toBeInTheDocument();
    });

    it('opens the details and shows an accept confirmation and result', async () => {
        const user = userEvent.setup();
        renderPage();

        await user.click(
            screen.getByRole('button', {
                name: 'Tinjau pengajuan Rina Prasetya',
            }),
        );
        expect(
            screen.getByRole('heading', {
                name: 'Aplikasi Peminjaman Alat Laboratorium Berbasis Web',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('GAMBARAN TOPIK', { exact: true }),
        ).toBeInTheDocument();
        expect(screen.getByText('Kuota bimbingan')).toBeInTheDocument();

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
        expect(screen.getByText('11 dari 12 terisi')).toBeInTheDocument();
        expect(
            screen.getByText(/Keputusan belum disimpan/),
        ).toBeInTheDocument();

        await user.click(
            screen.getByRole('button', { name: 'Pengajuan lain' }),
        );
        const acceptedRow = screen
            .getByText('Rina Prasetya')
            .closest('tr') as HTMLElement;
        expect(within(acceptedRow).getByText('Diterima')).toBeInTheDocument();
    });

    it('captures a reject reason and suggestion before showing the result', async () => {
        const user = userEvent.setup();
        renderPage();

        await user.click(
            screen.getByRole('button', {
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
        await user.clear(
            within(dialog).getByLabelText('Saran untuk mahasiswa'),
        );
        await user.type(
            within(dialog).getByLabelText('Saran untuk mahasiswa'),
            'Tambahkan batasan masalah dan tujuan penelitian.',
        );
        await user.click(
            within(dialog).getByRole('button', { name: 'Tolak pengajuan' }),
        );

        expect(
            screen.getByRole('heading', { name: 'Pengajuan ditolak' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Topik perlu diperjelas')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Tambahkan batasan masalah dan tujuan penelitian.',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByText(/tidak ada data yang dikirim/),
        ).toBeInTheDocument();
    });
});
