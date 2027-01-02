import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { server } from '@/test/setup';
import type { DocumentSummary } from '@/shared/types/api';
import {
    mockDocuments,
    mockIds,
    mockLecturerStudents,
} from '@/test/mocks/data';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import * as lecturerDocumentService from '../services/lecturer-document-service';
import { LecturerDocumentsPage } from './lecturer-documents-page';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const renderPage = () =>
    renderWithProviders(
        <LecturerDocumentsPage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
        />,
    );

describe('LecturerDocumentsPage', () => {
    it('renders documents and filters by category, status, and search term', async () => {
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
        await userEvent.click(screen.getByRole('tab', { name: 'Disetujui' }));
        expect(
            within(table).getByText('Dokumen tidak ditemukan.'),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('tab', { name: 'Semua status' }),
        );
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

    it('requires feedback for revisions, persists decision, and displays feedback in list', async () => {
        renderPage();

        const reviewButtons = await screen.findAllByRole('button', {
            name: 'Tinjau',
        });
        await userEvent.click(reviewButtons[0]);

        expect(
            screen.getByRole('dialog', { name: 'Tinjau dokumen' }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Perbaikan rumusan masalah'),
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

        expect(
            await screen.findByText(
                'Permintaan revisi dikirim untuk dokumen "Proposal Skripsi".',
            ),
        ).toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

        const table = screen.getByRole('table', {
            name: 'Daftar dokumen bimbingan',
        });
        expect(within(table).getByText('Perlu Revisi')).toBeInTheDocument();
        expect(
            within(table).getByText('Perjelas metodologi'),
        ).toBeInTheDocument();
        // revision_needed should switch action to read-only Lihat
        expect(
            within(table).getByRole('button', { name: 'Lihat' }),
        ).toBeInTheDocument();
    });

    it('supports marking submitted document as under_review and approving with feedback', async () => {
        const requests: Array<{
            decision: string | null;
            reviewerNote: string | null;
        }> = [];
        let documentsState: DocumentSummary[] = mockDocuments.map((doc) => ({
            ...doc,
            versions: doc.versions?.map((v) => ({ ...v })),
        }));

        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/documents`, () =>
                HttpResponse.json({
                    success: true,
                    message: 'OK',
                    data: documentsState,
                    meta: { timestamp: new Date().toISOString() },
                }),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
                HttpResponse.json({
                    success: true,
                    message: 'OK',
                    data: mockLecturerStudents,
                    meta: { timestamp: new Date().toISOString() },
                }),
            ),
            http.post(
                `${API_BASE}/api/v1/lecturer/documents/:documentId/review`,
                async ({ params, request }) => {
                    const formData = await request.formData();
                    const rawDecision = formData.get('decision');
                    const decision =
                        typeof rawDecision === 'string' ? rawDecision : '';
                    const note = formData.get('reviewer_note');
                    requests.push({
                        decision,
                        reviewerNote: typeof note === 'string' ? note : null,
                    });

                    let updatedDoc!: DocumentSummary;
                    documentsState = documentsState.map((doc) => {
                        if (doc.id !== params.documentId) {
                            return doc;
                        }
                        updatedDoc = {
                            ...doc,
                            review_status:
                                decision as DocumentSummary['review_status'],
                            versions: doc.versions?.map((v) => ({
                                ...v,
                                reviewer_note:
                                    typeof note === 'string'
                                        ? note
                                        : v.reviewer_note,
                            })),
                        };
                        return updatedDoc;
                    });

                    return HttpResponse.json({
                        success: true,
                        message: 'OK',
                        data: updatedDoc,
                        meta: { timestamp: new Date().toISOString() },
                    });
                },
            ),
        );

        renderPage();
        const reviewButtons = await screen.findAllByRole('button', {
            name: 'Tinjau',
        });
        // Second row is BAB I (status: submitted) -> shows Tandai ditinjau
        await userEvent.click(reviewButtons[1]);
        await userEvent.click(
            screen.getByRole('button', { name: 'Tandai ditinjau' }),
        );
        expect(
            await screen.findByText(
                'Dokumen "BAB I - Pendahuluan" ditandai sedang ditinjau.',
            ),
        ).toBeInTheDocument();

        // Approve BAB I with optional feedback
        const updatedReviewButtons = screen.getAllByRole('button', {
            name: 'Tinjau',
        });
        await userEvent.click(updatedReviewButtons[1]);
        expect(
            screen.queryByRole('button', { name: 'Tandai ditinjau' }),
        ).not.toBeInTheDocument();

        await userEvent.type(
            screen.getByRole('textbox', {
                name: 'Umpan balik untuk mahasiswa',
            }),
            'Sudah baik, lanjutkan.',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Setujui dokumen' }),
        );

        expect(
            await screen.findByText(
                'Dokumen "BAB I - Pendahuluan" telah disetujui.',
            ),
        ).toBeInTheDocument();
        expect(requests).toEqual([
            {
                decision: 'under_review',
                reviewerNote: null,
            },
            {
                decision: 'approved',
                reviewerNote: 'Sudah baik, lanjutkan.',
            },
        ]);
    });

    it('forwards optional annotated PDF and rejects invalid annotated files', async () => {
        const reviewSpy = vi
            .spyOn(lecturerDocumentService, 'reviewLecturerDocument')
            .mockResolvedValue({
                ...mockDocuments[0],
                review_status: 'approved',
                versions: mockDocuments[0].versions?.map((v) => ({
                    ...v,
                    reviewer_note: 'Cek anotasi.',
                    annotated: true,
                })),
            });

        renderPage();
        const reviewButtons = await screen.findAllByRole('button', {
            name: 'Tinjau',
        });
        await userEvent.click(reviewButtons[0]);

        const fileInput = screen.getByLabelText(/Berkas anotasi/i);
        const invalidFile = new File(['abc'], 'catatan.txt', {
            type: 'text/plain',
        });
        await userEvent.upload(fileInput, invalidFile, {
            applyAccept: false,
        });
        expect(screen.getByRole('alert')).toHaveTextContent(
            'Berkas anotasi harus berupa PDF.',
        );

        const pdf = new File(['%PDF-1.4'], 'anotasi-proposal.pdf', {
            type: 'application/pdf',
        });
        await userEvent.upload(fileInput, pdf);
        await userEvent.type(
            screen.getByRole('textbox', {
                name: 'Umpan balik untuk mahasiswa',
            }),
            'Cek anotasi.',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Setujui dokumen' }),
        );

        expect(
            await screen.findByText(
                'Dokumen "Proposal Skripsi" telah disetujui.',
            ),
        ).toBeInTheDocument();
        expect(reviewSpy).toHaveBeenCalledTimes(1);
        expect(reviewSpy.mock.calls[0][0]).toEqual({
            documentId: mockDocuments[0].id,
            decision: 'approved',
            reviewerNote: 'Cek anotasi.',
            annotatedFile: pdf,
        });
        reviewSpy.mockRestore();
    });

    it('shows read-only detail dialog with feedback and version history for revision_needed and approved documents', async () => {
        const docs: DocumentSummary[] = [
            {
                id: mockIds.document,
                supervision_id: mockIds.supervision,
                title: 'Draft Bab 2',
                stage: 'bab_2',
                latest_version_number: 2,
                review_status: 'revision_needed',
                versions: [
                    {
                        id: mockIds.version,
                        version_number: 2,
                        original_filename: 'bab-2-v2.docx',
                        file_size_bytes: 204800,
                        uploader_note: 'Menambah referensi terbaru',
                        reviewer_note: 'Rapikan tinjauan pustaka',
                        annotated: false,
                        created_at: '2026-12-26T10:00:00+07:00',
                    },
                    {
                        id: mockIds.otherVersion,
                        version_number: 1,
                        original_filename: 'bab-2-v1.docx',
                        file_size_bytes: 102400,
                        uploader_note: 'Versi awal',
                        reviewer_note: 'Kurang sitasi jurnal',
                        annotated: false,
                        created_at: '2026-12-20T10:00:00+07:00',
                    },
                ],
            },
        ];

        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/documents`, () =>
                HttpResponse.json({
                    success: true,
                    message: 'OK',
                    data: docs,
                    meta: { timestamp: new Date().toISOString() },
                }),
            ),
        );

        renderPage();
        expect(await screen.findByText('Draft Bab 2')).toBeInTheDocument();
        expect(screen.getByText(/BAB 2 · DOCX/)).toBeInTheDocument();
        expect(
            screen.getByText('Rapikan tinjauan pustaka'),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Lihat' }));
        const dialog = screen.getByRole('dialog', { name: 'Detail dokumen' });
        expect(
            within(dialog).getByText(
                'Menunggu mahasiswa mengunggah versi baru sebelum dapat ditinjau ulang.',
            ),
        ).toBeInTheDocument();
        expect(
            within(dialog).getByText(/Kurang sitasi jurnal/),
        ).toBeInTheDocument();
        expect(
            within(dialog).queryByRole('button', { name: 'Setujui dokumen' }),
        ).not.toBeInTheDocument();
        expect(
            within(dialog).queryByRole('button', { name: 'Minta revisi' }),
        ).not.toBeInTheDocument();
    });

    it('shows error state and retries when loading documents fails', async () => {
        let calls = 0;
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/documents`, () => {
                calls += 1;
                return calls === 1
                    ? HttpResponse.json(
                          { success: false, message: 'Server error' },
                          { status: 400 },
                      )
                    : HttpResponse.json({
                          success: true,
                          message: 'OK',
                          data: mockDocuments,
                          meta: { timestamp: new Date().toISOString() },
                      });
            }),
        );

        renderPage();
        expect(
            await screen.findByRole('heading', {
                name: 'Gagal memuat dokumen',
            }),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', { name: 'Coba lagi' }),
        );
        expect(
            await screen.findByRole('heading', {
                name: 'Dokumen bimbingan',
            }),
        ).toBeInTheDocument();
        expect(calls).toBe(2);
    });
});
