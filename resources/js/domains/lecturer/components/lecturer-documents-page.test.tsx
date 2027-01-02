import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { API_ENDPOINTS } from '@/shared/constants/api';
import type { DocumentSummary } from '@/shared/types/api';
import { server } from '@/test/setup';
import { mockDocuments } from '@/test/mocks/data';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import { LecturerDocumentsPage } from './lecturer-documents-page';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
    URL,
    'createObjectURL',
);
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
    URL,
    'revokeObjectURL',
);
const createObjectURLMock = vi.fn(() => 'blob:document-preview');

const renderPage = () =>
    renderWithProviders(
        <LecturerDocumentsPage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
        />,
    );

const respond = (data: unknown) =>
    HttpResponse.json({
        success: true,
        message: 'OK',
        data,
        meta: { timestamp: '2026-12-14T01:00:00Z' },
    });

describe('LecturerDocumentsPage', () => {
    beforeEach(() => {
        createObjectURLMock.mockClear();
        Object.defineProperty(URL, 'createObjectURL', {
            configurable: true,
            value: createObjectURLMock,
        });
        Object.defineProperty(URL, 'revokeObjectURL', {
            configurable: true,
            value: vi.fn(),
        });
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
            () => {},
        );
    });

    afterEach(() => {
        if (originalCreateObjectURL) {
            Object.defineProperty(
                URL,
                'createObjectURL',
                originalCreateObjectURL,
            );
        } else {
            Reflect.deleteProperty(URL, 'createObjectURL');
        }

        if (originalRevokeObjectURL) {
            Object.defineProperty(
                URL,
                'revokeObjectURL',
                originalRevokeObjectURL,
            );
        } else {
            Reflect.deleteProperty(URL, 'revokeObjectURL');
        }
        vi.restoreAllMocks();
    });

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

    it('downloads an approved document and shows the completion screen', async () => {
        const approvedDocument: DocumentSummary = {
            ...mockDocuments[0],
            review_status: 'approved',
            versions: [
                {
                    ...mockDocuments[0].versions![0],
                    original_filename: 'proposal-skripsi-v2.pdf',
                },
            ],
        };
        server.use(
            http.get(`${API_BASE}${API_ENDPOINTS.LECTURER.DOCUMENTS}`, () =>
                respond([approvedDocument]),
            ),
            http.get(
                `${API_BASE}${API_ENDPOINTS.DOCUMENTS.VERSION_DOWNLOAD}`,
                () =>
                    new HttpResponse(new Blob(['approved PDF content']), {
                        headers: {
                            'Content-Type': 'application/pdf',
                        },
                    }),
            ),
        );
        renderPage();

        await userEvent.click(
            await screen.findByRole('button', { name: 'Unduh' }),
        );

        expect(
            await screen.findByRole(
                'heading',
                {
                    name: 'Berkas siap diunduh',
                },
                { timeout: 5000 },
            ),
        ).toBeInTheDocument();
        expect(screen.getByText('Status unduhan')).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Buka Verifikasi' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/verification');
        expect(createObjectURLMock).toHaveBeenCalled();
    }, 10_000);
});
