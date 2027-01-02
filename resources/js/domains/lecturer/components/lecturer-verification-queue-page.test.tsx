import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '@/test/setup';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import type {
    BatchVerifyRequest,
    BatchVerifyResult,
    LecturerStudent,
    LecturerStudentsData,
    LogbookEntry,
} from '@/shared/types/api';
import { LecturerVerificationQueuePage } from './lecturer-verification-queue-page';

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

const makeStudent = (
    supervisionId: string,
    name: string,
    identityNumber: string,
): LecturerStudent => ({
    supervision_id: supervisionId,
    role_type: 'pembimbing_1',
    thesis_title: 'Judul skripsi',
    verified_sessions: 2,
    last_guidance_at: '2026-12-20T10:00:00+07:00',
    is_passive: false,
    student: {
        id: `user-${supervisionId}`,
        name,
        identity_number: identityNumber,
    },
});

const makeEntry = (
    sessionId: string,
    supervisionId: string,
    noteId: string,
    status: 'verified' | 'submitted',
    submittedAt: string | null,
): LogbookEntry => ({
    session_id: sessionId,
    supervision_id: supervisionId,
    topic: 'Topik bimbingan',
    scheduled_at: '2026-12-20T10:00:00+07:00',
    session_status: 'completed',
    note: {
        id: noteId,
        verification_status: status,
        discussion_summary: 'Ringkasan',
        next_action_plan: 'Rencana',
        lecturer_feedback: null,
        submitted_at: submittedAt,
        verified_at: status === 'verified' ? '2026-12-21T09:00:00+07:00' : null,
    },
});

const studentsData = (): LecturerStudentsData => ({
    students: [
        makeStudent('sup-1', 'Ahmad Fauzi', '5210419022'),
        makeStudent('sup-2', 'Siti Rahmawati', '5210419008'),
    ],
    total: 2,
});

const queueLogbook = (): LogbookEntry[] => [
    makeEntry(
        'session-2',
        'sup-2',
        'note-newer',
        'submitted',
        '2026-12-21T11:00:00+07:00',
    ),
    makeEntry(
        'session-1',
        'sup-1',
        'note-older',
        'submitted',
        '2026-12-20T11:00:00+07:00',
    ),
    makeEntry(
        'session-3',
        'sup-1',
        'note-verified',
        'verified',
        '2026-12-19T11:00:00+07:00',
    ),
];

const serveQueue = (logbook: LogbookEntry[] = queueLogbook()) => {
    server.use(
        http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
            respond(studentsData()),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/logbook`, () => respond(logbook)),
    );
};

let batchPayload: BatchVerifyRequest | null = null;
let batchIdempotencyKey: string | null = null;

const serveBatchVerification = (logbook: LogbookEntry[]) => {
    server.use(
        http.post(
            `${API_BASE}/api/v1/lecturer/logbook/batch-verify`,
            async ({ request }) => {
                const body = (await request.json()) as BatchVerifyRequest;
                batchPayload = body;
                batchIdempotencyKey = request.headers.get('Idempotency-Key');
                let updated = 0;
                logbook.forEach((entry) => {
                    if (
                        entry.note &&
                        body.note_ids.includes(entry.note.id) &&
                        entry.note.verification_status === 'submitted'
                    ) {
                        entry.note.verification_status = body.decision;
                        entry.note.lecturer_feedback =
                            body.lecturer_feedback ?? null;
                        entry.note.verified_at =
                            body.decision === 'verified'
                                ? new Date().toISOString()
                                : null;
                        updated += 1;
                    }
                });
                const result: BatchVerifyResult = {
                    requested: body.note_ids.length,
                    verified: body.decision === 'verified' ? updated : 0,
                    revision_needed:
                        body.decision === 'revision_needed' ? updated : 0,
                    skipped: body.note_ids.length - updated,
                };

                return respond(result);
            },
        ),
    );
};

const renderPage = () =>
    renderWithProviders(
        <LecturerVerificationQueuePage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
        />,
    );

describe('LecturerVerificationQueuePage', () => {
    beforeEach(() => {
        routerPost.mockReset();
        batchPayload = null;
        batchIdempotencyKey = null;
        serveQueue();
    });

    it('lists pending notes oldest first with the Verifikasi nav item active', async () => {
        renderPage();

        expect(
            await screen.findByRole('heading', { name: 'Antrean verifikasi' }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('2 catatan menunggu verifikasi'),
        ).toBeInTheDocument();

        const list = screen.getByRole('list', {
            name: 'Daftar catatan menunggu verifikasi',
        });
        const links = within(list).getAllByRole('link');
        expect(links).toHaveLength(2);
        expect(links[0]).toHaveAttribute(
            'href',
            '/tim-riset/lecturer/verification/note-older',
        );
        expect(links[0]).toHaveAccessibleName('Tinjau catatan Ahmad Fauzi');
        expect(links[1]).toHaveAttribute(
            'href',
            '/tim-riset/lecturer/verification/note-newer',
        );
        expect(links[1]).toHaveAccessibleName('Tinjau catatan Siti Rahmawati');
        expect(within(list).getAllByText('Topik bimbingan')).toHaveLength(2);

        const nav = screen.getByRole('navigation', {
            name: 'Navigasi utama',
        });
        expect(
            within(nav).getByRole('link', { name: 'Verifikasi 2' }),
        ).toHaveAttribute('aria-current', 'page');
        expect(
            within(nav).getByRole('link', { name: 'Mahasiswa' }),
        ).not.toHaveAttribute('aria-current');
        expect(
            within(nav).getByRole('link', { name: 'Verifikasi 2' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/verification');
    });

    it('shows an empty state when no notes wait for verification', async () => {
        serveQueue([
            makeEntry(
                'session-3',
                'sup-1',
                'note-verified',
                'verified',
                '2026-12-19T11:00:00+07:00',
            ),
        ]);
        renderPage();

        expect(
            await screen.findByText(
                'Tidak ada catatan yang menunggu verifikasi.',
            ),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('link', { name: /Tinjau catatan/ }),
        ).toBeNull();
    });

    it('shows an error state when the logbook fails and retries', async () => {
        let calls = 0;
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
                respond(studentsData()),
            ),
            http.get(`${API_BASE}/api/v1/lecturer/logbook`, () => {
                calls += 1;
                return calls === 1
                    ? HttpResponse.json(
                          { success: false, message: 'Server error' },
                          { status: 400 },
                      )
                    : respond(queueLogbook());
            }),
        );
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Gagal memuat antrean verifikasi',
            }),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', { name: 'Coba lagi' }),
        );

        expect(
            await screen.findByRole('link', {
                name: 'Tinjau catatan Ahmad Fauzi',
            }),
        ).toBeInTheDocument();
        expect(calls).toBe(2);
    });

    it('batch verifies selected pending notes and refreshes the queue', async () => {
        const user = userEvent.setup();
        const logbook = queueLogbook();
        serveQueue(logbook);
        serveBatchVerification(logbook);
        renderPage();

        await screen.findByRole('heading', { name: 'Antrean verifikasi' });
        await user.click(
            screen.getByRole('checkbox', {
                name: 'Pilih semua maksimal 50 catatan tertua',
            }),
        );
        await user.click(
            screen.getByRole('button', { name: 'Verifikasi terpilih' }),
        );

        expect(
            await screen.findByText(/2 catatan diverifikasi/),
        ).toBeInTheDocument();
        expect(batchPayload).toEqual({
            note_ids: ['note-older', 'note-newer'],
            decision: 'verified',
        });
        expect(batchIdempotencyKey).toBeTruthy();
        expect(
            screen.getByText('0 catatan menunggu verifikasi'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Tidak ada catatan yang menunggu verifikasi.'),
        ).toBeInTheDocument();
    });

    it('requires feedback for bulk revision and updates only selected notes', async () => {
        const user = userEvent.setup();
        const logbook = queueLogbook();
        serveQueue(logbook);
        serveBatchVerification(logbook);
        renderPage();

        await screen.findByRole('heading', { name: 'Antrean verifikasi' });
        await user.click(
            screen.getByRole('checkbox', {
                name: 'Pilih catatan Ahmad Fauzi',
            }),
        );
        await user.click(screen.getByRole('button', { name: 'Minta revisi' }));

        const dialog = screen.getByRole('dialog');
        const submit = within(dialog).getByRole('button', {
            name: 'Kirim permintaan revisi',
        });
        expect(submit).toBeDisabled();
        await user.type(
            within(dialog).getByRole('textbox', {
                name: 'Umpan balik revisi massal',
            }),
            'Lengkapi analisis metode.',
        );
        await user.click(submit);

        expect(await screen.findByText(/1 diminta revisi/)).toBeInTheDocument();
        expect(batchPayload).toEqual({
            note_ids: ['note-older'],
            decision: 'revision_needed',
            lecturer_feedback: 'Lengkapi analisis metode.',
        });
        expect(batchIdempotencyKey).toBeTruthy();
        expect(
            screen.getByText('1 catatan menunggu verifikasi'),
        ).toBeInTheDocument();
        expect(
            screen.queryByRole('link', {
                name: 'Tinjau catatan Ahmad Fauzi',
            }),
        ).toBeNull();
        expect(
            screen.getByRole('link', {
                name: 'Tinjau catatan Siti Rahmawati',
            }),
        ).toBeInTheDocument();
    });
});
