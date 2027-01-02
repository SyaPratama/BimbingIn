import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '@/test/setup';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import type { NoteStatus } from '@/shared/constants/enums';
import type {
    GuidanceNote,
    LecturerStudent,
    LogbookEntry,
} from '@/shared/types/api';
import { LecturerVerificationPage } from './lecturer-verification-page';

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

const baseNote = (
    status: NoteStatus = 'submitted',
    feedback: string | null = null,
): GuidanceNote => ({
    id: 'note-1',
    session_id: 'session-1',
    supervision_id: 'sup-1',
    discussion_summary:
        'Membahas perbaikan rumusan masalah dan metode penelitian bab tiga.',
    next_action_plan:
        'Perbaiki sitasi dan tambahkan tabel perbandingan penelitian terdahulu.',
    lecturer_feedback: feedback,
    verification_status: status,
    submitted_at: '2026-12-12T09:00:00+07:00',
    verified_at: status === 'verified' ? '2026-12-13T10:00:00+07:00' : null,
});

const entryFor = (note: GuidanceNote | null = baseNote()): LogbookEntry => ({
    session_id: 'session-1',
    supervision_id: 'sup-1',
    topic: 'Revisi Bab 3',
    scheduled_at: '2026-12-11T10:00:00+07:00',
    session_status: 'completed',
    note: note
        ? {
              id: note.id,
              verification_status: note.verification_status,
              discussion_summary: note.discussion_summary,
              next_action_plan: note.next_action_plan,
              lecturer_feedback: note.lecturer_feedback ?? null,
              submitted_at: note.submitted_at ?? null,
              verified_at: note.verified_at ?? null,
          }
        : null,
});

const studentsData = (): LecturerStudent[] => [
    {
        supervision_id: 'sup-1',
        student: {
            id: 'student-1',
            name: 'Ahmad Fauzi',
            identity_number: '5210419022',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Sistem Rekomendasi Skripsi',
        verified_sessions: 3,
        last_guidance_at: '2026-12-11T10:00:00+07:00',
        is_passive: false,
    },
];

const logbookData = (): LogbookEntry[] => [
    entryFor(),
    {
        session_id: 'session-0',
        supervision_id: 'sup-1',
        topic: 'Seminar proposal',
        scheduled_at: '2026-12-01T10:00:00+07:00',
        session_status: 'completed',
        note: {
            id: 'note-0',
            verification_status: 'verified',
            discussion_summary: 'Ringkasan',
            next_action_plan: 'Rencana',
            lecturer_feedback: null,
            submitted_at: '2026-12-01T11:00:00+07:00',
            verified_at: '2026-12-02T10:00:00+07:00',
        },
    },
    {
        session_id: 'session-2',
        supervision_id: 'sup-1',
        topic: 'Revisi Bab 2',
        scheduled_at: '2026-12-05T10:00:00+07:00',
        session_status: 'completed',
        note: {
            id: 'note-2',
            verification_status: 'verified',
            discussion_summary: 'Ringkasan',
            next_action_plan: 'Rencana',
            lecturer_feedback: null,
            submitted_at: '2026-12-05T11:00:00+07:00',
            verified_at: '2026-12-06T10:00:00+07:00',
        },
    },
    {
        session_id: 'session-3',
        supervision_id: 'sup-1',
        topic: 'Revisi Bab 1',
        scheduled_at: '2026-12-02T10:00:00+07:00',
        session_status: 'completed',
        note: {
            id: 'note-3',
            verification_status: 'verified',
            discussion_summary: 'Ringkasan',
            next_action_plan: 'Rencana',
            lecturer_feedback: null,
            submitted_at: '2026-12-02T11:00:00+07:00',
            verified_at: '2026-12-03T10:00:00+07:00',
        },
    },
];

let patchBodies: Array<{
    decision?: string;
    lecturer_feedback?: string | null;
}> = [];
let patchIdempotencyKeys: Array<string | null> = [];
let currentLogbook: LogbookEntry[] = [];

const serveVerification = ({
    logbook = logbookData(),
    students = studentsData(),
    patchStatus = 200,
}: {
    logbook?: LogbookEntry[];
    students?: LecturerStudent[];
    patchStatus?: number;
} = {}) => {
    patchBodies = [];
    patchIdempotencyKeys = [];
    currentLogbook = logbook;
    server.use(
        http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
            respond({ students, total: students.length }),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
            respond(currentLogbook),
        ),
        http.patch(
            `${API_BASE}/api/v1/lecturer/notes/:noteId/verify`,
            async ({ request }) => {
                if (patchStatus !== 200) {
                    return HttpResponse.json(
                        { success: false, message: 'Gagal menyimpan' },
                        { status: patchStatus },
                    );
                }
                const body = (await request.json()) as {
                    decision: 'verified' | 'revision_needed';
                    lecturer_feedback?: string | null;
                };
                patchBodies.push(body);
                patchIdempotencyKeys.push(
                    request.headers.get('Idempotency-Key'),
                );
                currentLogbook = currentLogbook.map((entry) =>
                    entry.note?.id === 'note-1'
                        ? {
                              ...entry,
                              note: {
                                  ...entry.note,
                                  verification_status: body.decision,
                                  lecturer_feedback:
                                      body.lecturer_feedback ?? null,
                                  verified_at:
                                      body.decision === 'verified'
                                          ? new Date().toISOString()
                                          : null,
                              },
                          }
                        : entry,
                );
                return respond(
                    baseNote(body.decision, body.lecturer_feedback ?? null),
                );
            },
        ),
    );
};

const renderPage = () =>
    renderWithProviders(
        <LecturerVerificationPage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
            noteId="note-1"
        />,
    );

describe('LecturerVerificationPage', () => {
    beforeEach(() => {
        routerPost.mockReset();
        serveVerification();
    });

    it('renders the note, student, session, and guidance context', async () => {
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Verifikasi catatan',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { name: 'Ahmad Fauzi' }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('5210419022 · Pembimbing 1'),
        ).toBeInTheDocument();
        expect(screen.getByText('Menunggu Verifikasi')).toBeInTheDocument();
        expect(screen.getByText('Revisi Bab 3')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Membahas perbaikan rumusan masalah dan metode penelitian bab tiga.',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'Perbaiki sitasi dan tambahkan tabel perbandingan penelitian terdahulu.',
            ),
        ).toBeInTheDocument();

        const context = screen.getByRole('region', {
            name: 'Konteks bimbingan',
        });
        expect(
            within(context).getByText('Sistem Rekomendasi Skripsi'),
        ).toBeInTheDocument();
        expect(
            within(context).getByText('Sesi terverifikasi'),
        ).toBeInTheDocument();
        expect(within(context).getByText('3')).toBeInTheDocument();
        expect(within(context).getByText('Total sesi')).toBeInTheDocument();
        expect(within(context).getByText('4')).toBeInTheDocument();
        expect(
            within(context).getByRole('link', {
                name: 'Kembali ke mahasiswa bimbingan',
            }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/students');

        expect(
            screen.getByRole('button', { name: 'Verifikasi catatan' }),
        ).toBeEnabled();
        expect(
            screen.getByRole('button', { name: 'Minta revisi' }),
        ).toBeEnabled();
        expect(
            screen.getByRole('navigation', { name: 'Navigasi utama' }),
        ).toHaveTextContent('Verifikasi');
    });

    it('requires feedback before requesting revision', async () => {
        renderPage();
        await screen.findByRole('heading', { name: 'Verifikasi catatan' });

        await userEvent.click(
            screen.getByRole('button', { name: 'Minta revisi' }),
        );

        expect(
            screen.getByText('Umpan balik wajib diisi untuk meminta revisi.'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('textbox', {
                name: 'Umpan balik untuk mahasiswa',
            }),
        ).toHaveAttribute('aria-invalid', 'true');
        expect(patchBodies).toHaveLength(0);

        await userEvent.type(
            screen.getByRole('textbox', {
                name: 'Umpan balik untuk mahasiswa',
            }),
            'Tambahkan analisis perbandingan pada bab tiga.',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Minta revisi' }),
        );

        expect(
            await screen.findByText(
                'Permintaan revisi telah dikirim ke mahasiswa.',
            ),
        ).toBeInTheDocument();
        expect(patchBodies).toEqual([
            {
                decision: 'revision_needed',
                lecturer_feedback:
                    'Tambahkan analisis perbandingan pada bab tiga.',
            },
        ]);
        expect(patchIdempotencyKeys[0]).toBeTruthy();
        expect(
            screen.queryByRole('button', { name: 'Minta revisi' }),
        ).toBeNull();
    });

    it('verifies a note with optional feedback and an idempotency key', async () => {
        renderPage();
        await screen.findByRole('heading', { name: 'Verifikasi catatan' });

        await userEvent.type(
            screen.getByRole('textbox', {
                name: 'Umpan balik untuk mahasiswa',
            }),
            'Sudah sesuai, lanjutkan ke bab empat.',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Verifikasi catatan' }),
        );

        expect(
            await screen.findByText('Catatan telah diverifikasi.'),
        ).toBeInTheDocument();
        expect(patchBodies).toEqual([
            {
                decision: 'verified',
                lecturer_feedback: 'Sudah sesuai, lanjutkan ke bab empat.',
            },
        ]);
        expect(patchIdempotencyKeys[0]).toBeTruthy();
        expect(
            screen.queryByRole('button', { name: 'Verifikasi catatan' }),
        ).toBeNull();
    });

    it('shows an error when saving a decision fails and allows retry', async () => {
        serveVerification({ patchStatus: 500 });
        renderPage();
        await screen.findByRole('heading', { name: 'Verifikasi catatan' });

        await userEvent.click(
            screen.getByRole('button', { name: 'Verifikasi catatan' }),
        );

        expect(await screen.findByRole('alert')).toHaveTextContent(
            'Gagal menyimpan keputusan',
        );
        expect(
            screen.getByRole('button', { name: 'Verifikasi catatan' }),
        ).toBeEnabled();
    });

    it('shows read-only state for an already verified note', async () => {
        serveVerification({
            logbook: [entryFor(baseNote('verified', 'Catatan sudah lengkap.'))],
        });
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Verifikasi catatan',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Catatan telah diverifikasi.'),
        ).toBeInTheDocument();
        expect(screen.getByText('Catatan sudah lengkap.')).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'Verifikasi catatan' }),
        ).toBeNull();
        expect(
            screen.queryByRole('button', { name: 'Minta revisi' }),
        ).toBeNull();
    });

    it('unlocks a verified note with a required reason', async () => {
        let receivedPayload: unknown = null;
        let receivedKey: string | null = null;
        serveVerification({
            logbook: [entryFor(baseNote('verified', 'Catatan sudah lengkap.'))],
        });
        server.use(
            http.patch(
                `${API_BASE}/api/v1/lecturer/notes/note-1/unlock`,
                async ({ request }) => {
                    receivedKey = request.headers.get('Idempotency-Key');
                    receivedPayload = await request.json();
                    return respond(
                        baseNote(
                            'revision_needed',
                            'Perlu koreksi hasil pengujian.',
                        ),
                    );
                },
            ),
        );

        renderPage();
        await userEvent.click(
            await screen.findByRole('button', { name: 'Buka kunci catatan' }),
        );
        await userEvent.type(
            screen.getByRole('textbox', { name: 'Alasan membuka kunci' }),
            'Perlu koreksi hasil pengujian.',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Konfirmasi buka kunci' }),
        );

        expect(await screen.findByRole('status')).toHaveTextContent(
            'Kunci catatan dibuka dan dikembalikan ke status perlu perbaikan.',
        );
        expect(receivedPayload).toEqual({
            reason: 'Perlu koreksi hasil pengujian.',
        });
        expect(receivedKey).toBeTruthy();
    });

    it('shows a not-found state when the note is not in the logbook', async () => {
        serveVerification({ logbook: [] });
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Catatan tidak ditemukan',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', {
                name: 'Kembali ke mahasiswa bimbingan',
            }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/students');
    });

    it('shows loading state while logbook is pending', async () => {
        let release!: () => void;
        const gate = new Promise<void>((resolve) => {
            release = resolve;
        });
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, async () => {
                await gate;
                return respond(logbookData());
            }),
        );
        renderPage();

        expect(
            screen.getByRole('main', {
                name: 'Memuat verifikasi catatan',
            }),
        ).toHaveAttribute('aria-busy', 'true');

        release();
        expect(
            await screen.findByRole('heading', {
                name: 'Verifikasi catatan',
            }),
        ).toBeInTheDocument();
    });

    it('shows an error state and retries when logbook fails', async () => {
        let calls = 0;
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, () => {
                calls += 1;
                return calls === 1
                    ? HttpResponse.json(
                          { success: false, message: 'Server error' },
                          { status: 400 },
                      )
                    : respond(logbookData());
            }),
        );
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Gagal memuat verifikasi catatan',
            }),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', { name: 'Coba lagi' }),
        );

        expect(
            await screen.findByRole('heading', {
                name: 'Verifikasi catatan',
            }),
        ).toBeInTheDocument();
        expect(calls).toBe(2);
    });
});
