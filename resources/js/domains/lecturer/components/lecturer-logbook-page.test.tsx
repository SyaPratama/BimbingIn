import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '@/test/setup';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import type {
    LecturerStudent,
    LecturerStudentsData,
    LogbookEntry,
} from '@/shared/types/api';
import * as downloadBlob from '@/shared/utils/download-blob';
import * as lecturerPortalService from '../services/lecturer-portal-service';
import { LecturerLogbookPage } from './lecturer-logbook-page';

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

const makeStudent = (supervisionId: string, name: string): LecturerStudent => ({
    supervision_id: supervisionId,
    role_type: 'pembimbing_1',
    thesis_title: 'Judul skripsi',
    verified_sessions: 2,
    last_guidance_at: '2026-12-20T10:00:00+07:00',
    is_passive: false,
    student: {
        id: `user-${supervisionId}`,
        name,
        identity_number: '5210419022',
    },
});

const makeEntry = (
    sessionId: string,
    supervisionId: string,
    noteId: string,
    status: 'submitted' | 'verified' | 'revision_needed',
    topic: string,
    submittedAt: string,
): LogbookEntry => ({
    session_id: sessionId,
    supervision_id: supervisionId,
    topic,
    scheduled_at: '2026-12-12T10:00:00+07:00',
    session_status: 'completed',
    note: {
        id: noteId,
        verification_status: status,
        discussion_summary: 'Ringkasan diskusi',
        next_action_plan: 'Rencana tindak lanjut',
        lecturer_feedback: null,
        submitted_at: submittedAt,
        verified_at: status === 'verified' ? submittedAt : null,
    },
});

const studentsData = (): LecturerStudentsData => ({
    students: [
        makeStudent('sup-ahmad', 'Ahmad Fauzi'),
        makeStudent('sup-siti', 'Siti Rahmawati'),
        makeStudent('sup-nadia', 'Nadia Aulia'),
    ],
    total: 3,
});

const logbookData = (): LogbookEntry[] => [
    makeEntry(
        'session-ahmad',
        'sup-ahmad',
        'note-ahmad',
        'submitted',
        'Revisi Bab 3 · metode penelitian',
        '2026-12-13T10:00:00+07:00',
    ),
    makeEntry(
        'session-siti',
        'sup-siti',
        'note-siti',
        'verified',
        'Seminar proposal · pembahasan instrumen',
        '2026-12-12T10:00:00+07:00',
    ),
    makeEntry(
        'session-nadia',
        'sup-nadia',
        'note-nadia',
        'revision_needed',
        'Perbaikan rumusan masalah',
        '2026-12-11T10:00:00+07:00',
    ),
];

const serveLogbook = (entries = logbookData()) => {
    server.use(
        http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
            respond(studentsData()),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/logbook`, () => respond(entries)),
    );
};

const renderPage = () =>
    renderWithProviders(
        <LecturerLogbookPage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
        />,
    );

describe('LecturerLogbookPage', () => {
    beforeEach(() => {
        routerPost.mockReset();
        serveLogbook();
    });

    it('shows all note statuses and filters the logbook by status', async () => {
        renderPage();

        expect(
            await screen.findByRole('heading', { name: 'Logbook bimbingan' }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('3 catatan · 1 menunggu verifikasi'),
        ).toBeInTheDocument();

        const table = screen.getByRole('table', {
            name: 'Daftar logbook bimbingan',
        });
        expect(within(table).getByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(within(table).getByText('Siti Rahmawati')).toBeInTheDocument();
        expect(within(table).getByText('Nadia Aulia')).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('tab', { name: 'Menunggu verifikasi' }),
        );

        expect(within(table).getByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(
            within(table).queryByText('Siti Rahmawati'),
        ).not.toBeInTheDocument();
        expect(
            within(table).queryByText('Nadia Aulia'),
        ).not.toBeInTheDocument();
        expect(
            within(table).getByRole('link', {
                name: 'Tinjau catatan Ahmad Fauzi',
            }),
        ).toHaveAttribute(
            'href',
            '/tim-riset/lecturer/verification/note-ahmad',
        );
    });

    it('searches by topic and marks Logbook as the active navigation item', async () => {
        renderPage();

        const search = await screen.findByRole('searchbox', {
            name: 'Cari mahasiswa atau topik',
        });
        await userEvent.type(search, 'rumusan masalah');

        const table = screen.getByRole('table', {
            name: 'Daftar logbook bimbingan',
        });
        expect(within(table).getByText('Nadia Aulia')).toBeInTheDocument();
        expect(
            within(table).queryByText('Ahmad Fauzi'),
        ).not.toBeInTheDocument();

        const nav = screen.getByRole('navigation', {
            name: 'Navigasi utama',
        });
        expect(
            within(nav).getByRole('link', { name: 'Logbook' }),
        ).toHaveAttribute('aria-current', 'page');
    });

    it('filters by student and triggers PDF and Excel exports', async () => {
        const pdfBlob = new Blob(['%PDF-1.4'], { type: 'application/pdf' });
        const xlsxBlob = new Blob(['xlsx-bytes'], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const exportSpy = vi
            .spyOn(lecturerPortalService, 'exportLecturerLogbook')
            .mockImplementation(async (format) =>
                format === 'xlsx' ? xlsxBlob : pdfBlob,
            );
        const saveSpy = vi
            .spyOn(downloadBlob, 'saveBlobAsFile')
            .mockImplementation(() => {});

        try {
            renderPage();
            await screen.findByRole('heading', { name: 'Logbook bimbingan' });

            await userEvent.selectOptions(
                screen.getByRole('combobox', { name: 'Filter mahasiswa' }),
                'sup-siti',
            );
            const table = screen.getByRole('table', {
                name: 'Daftar logbook bimbingan',
            });
            expect(
                within(table).getByText('Siti Rahmawati'),
            ).toBeInTheDocument();
            expect(
                within(table).queryByText('Ahmad Fauzi'),
            ).not.toBeInTheDocument();

            await userEvent.click(
                screen.getByRole('button', { name: 'Ekspor PDF' }),
            );
            expect(await screen.findByRole('status')).toHaveTextContent(
                'Berhasil mengekspor logbook (PDF).',
            );
            await userEvent.click(
                screen.getByRole('button', { name: 'Ekspor Excel' }),
            );
            expect(await screen.findByRole('status')).toHaveTextContent(
                'Berhasil mengekspor logbook (XLSX).',
            );
            expect(exportSpy.mock.calls.map((call) => call[0])).toEqual([
                'pdf',
                'xlsx',
            ]);
            expect(saveSpy).toHaveBeenCalledTimes(2);
            expect(saveSpy).toHaveBeenNthCalledWith(
                1,
                pdfBlob,
                'logbook-bimbingan.pdf',
            );
            expect(saveSpy).toHaveBeenNthCalledWith(
                2,
                xlsxBlob,
                'logbook-bimbingan.xlsx',
            );
        } finally {
            exportSpy.mockRestore();
            saveSpy.mockRestore();
        }
    });
});
