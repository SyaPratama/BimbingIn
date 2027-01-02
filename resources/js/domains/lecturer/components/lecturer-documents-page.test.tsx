import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import { LecturerDocumentsPage } from './lecturer-documents-page';

const renderPage = () =>
    renderWithProviders(
        <LecturerDocumentsPage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
        />,
    );

describe('LecturerDocumentsPage', () => {
    it('renders documents and filters by category and search term', async () => {
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Dokumen bimbingan',
            }),
        ).toBeInTheDocument();

        const table = screen.getByRole('table', {
            name: 'Daftar dokumen bimbingan',
        });
        expect(within(table).getByText('Proposal Skripsi')).toBeInTheDocument();
        expect(
            within(table).getByText('BAB I - Pendahuluan'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('2 berkas · 2 menunggu ditinjau'),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByRole('tab', { name: 'Proposal' }));
        expect(within(table).getByText('Proposal Skripsi')).toBeInTheDocument();
        expect(
            within(table).queryByText('BAB I - Pendahuluan'),
        ).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('tab', { name: 'Semua' }));
        await userEvent.type(
            screen.getByRole('searchbox', {
                name: 'Cari dokumen atau mahasiswa',
            }),
            'BAB I',
        );
        expect(
            within(table).getByText('BAB I - Pendahuluan'),
        ).toBeInTheDocument();
        expect(
            within(table).queryByText('Proposal Skripsi'),
        ).not.toBeInTheDocument();
    });

    it('requires feedback for revisions and persists a review decision', async () => {
        renderPage();

        const reviewButtons = await screen.findAllByRole('button', {
            name: 'Tinjau',
        });
        await userEvent.click(reviewButtons[0]);

        expect(
            screen.getByRole('dialog', { name: 'Tinjau dokumen' }),
        ).toBeInTheDocument();
        await userEvent.click(
            screen.getByRole('button', { name: 'Minta revisi' }),
        );
        expect(screen.getByRole('alert')).toHaveTextContent(
            'Umpan balik wajib diisi untuk meminta revisi.',
        );

        await userEvent.type(
            screen.getByRole('textbox', {
                name: 'Umpan balik untuk mahasiswa',
            }),
            'Perjelas metodologi',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Minta revisi' }),
        );

        expect(await screen.findByText('Perlu Revisi')).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
