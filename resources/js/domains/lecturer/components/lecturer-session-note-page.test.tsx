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
import { LecturerSessionNotePage } from './lecturer-session-note-page';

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

const student: LecturerStudent = {
    supervision_id: 'supervision-1',
    role_type: 'pembimbing_1',
    thesis_title: 'Sistem Informasi Bimbingan',
    verified_sessions: 3,
    last_guidance_at: '2026-12-08T10:00:00+07:00',
    is_passive: false,
    student: {
        id: 'student-1',
        name: 'Ahmad Fauzi',
        identity_number: '5210419014',
    },
};

const entries: LogbookEntry[] = [
    {
        session_id: 'session-note',
        supervision_id: 'supervision-1',
        topic: 'Revisi Bab 3 · metode penelitian',
        scheduled_at: '2026-12-11T10:00:00+07:00',
        session_status: 'completed',
        note: null,
    },
];

const studentsData = (): LecturerStudentsData => ({
    students: [student],
    total: 1,
});

const serveNoteEntry = () => {
    server.use(
        http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
            respond(studentsData()),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/logbook`, () => respond(entries)),
    );
};

const renderPage = (sessionId = 'session-note') =>
    renderWithProviders(
        <LecturerSessionNotePage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
            sessionId={sessionId}
        />,
    );

describe('LecturerSessionNotePage', () => {
    beforeEach(() => {
        routerPost.mockReset();
        serveNoteEntry();
    });

    it('renders the session note form and transitions to a local preview result', async () => {
        renderPage();

        expect(
            await screen.findByRole('heading', { name: 'Isi catatan sesi' }),
        ).toBeInTheDocument();
        expect(screen.getByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(
            screen.getByText('Topik: Revisi Bab 3 · metode penelitian'),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'Mode prototipe · catatan belum dikirim atau disimpan ke server.',
            ),
        ).toBeInTheDocument();

        await userEvent.type(
            screen.getByRole('textbox', { name: 'Ringkasan bimbingan' }),
            'Ringkasan sesi',
        );
        await userEvent.type(
            screen.getByRole('textbox', { name: 'Tugas tindak lanjut' }),
            'Perbaiki bab tiga',
        );
        await userEvent.type(
            screen.getByRole('textbox', { name: 'Arahan untuk mahasiswa' }),
            'Perjelas metodologi',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Kirim catatan (simulasi)' }),
        );

        expect(
            await screen.findByRole('heading', {
                name: 'Catatan sesi terkirim',
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('Menunggu verifikasi')).toBeInTheDocument();
        expect(
            screen.getByText(/Status ini hanya simulasi dan belum disimpan/),
        ).toBeInTheDocument();
    });

    it('does not present a note form for an unknown session', async () => {
        renderPage('missing-session');

        expect(
            await screen.findByRole('heading', {
                name: 'Sesi tidak tersedia untuk dicatat',
            }),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('button', {
                name: 'Kirim catatan (simulasi)',
            }),
        ).not.toBeInTheDocument();
    });
});
