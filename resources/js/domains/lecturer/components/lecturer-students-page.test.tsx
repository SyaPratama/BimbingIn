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
import { LecturerStudentsPage } from './lecturer-students-page';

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
    overrides: Partial<LecturerStudent> & {
        supervision_id: string;
        name: string;
        identity_number: string;
    },
): LecturerStudent => {
    const { name, identity_number, supervision_id, ...rest } = overrides;

    return {
        supervision_id,
        role_type: 'pembimbing_1',
        thesis_title: 'Judul skripsi',
        verified_sessions: 2,
        last_guidance_at: '2026-12-20T10:00:00+07:00',
        is_passive: false,
        ...rest,
        student: {
            id: `user-${supervision_id}`,
            name,
            identity_number,
        },
    };
};

const makeEntry = (
    sessionId: string,
    supervisionId: string,
    status: 'verified' | 'submitted',
    noteId = `note-${sessionId}`,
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
        submitted_at: '2026-12-20T11:00:00+07:00',
        verified_at: status === 'verified' ? '2026-12-21T09:00:00+07:00' : null,
    },
});

const studentsData = (): LecturerStudentsData => ({
    students: [
        makeStudent({
            supervision_id: 'sup-1',
            name: 'Ahmad Fauzi',
            identity_number: '5210419022',
            thesis_title: 'Sistem Rekomendasi Skripsi',
            verified_sessions: 3,
            last_guidance_at: '2026-11-14T09:00:00+07:00',
            is_passive: true,
        }),
        makeStudent({
            supervision_id: 'sup-2',
            name: 'Siti Rahmawati',
            identity_number: '5210419008',
            thesis_title: 'Analisis Sentimen Publik',
            verified_sessions: 5,
            last_guidance_at: '2026-12-10T09:00:00+07:00',
        }),
        makeStudent({
            supervision_id: 'sup-3',
            name: 'Rina Prasetya',
            identity_number: '5210419011',
            thesis_title: 'Optimasi Basis Data',
            verified_sessions: 2,
            last_guidance_at: null,
        }),
    ],
    total: 3,
});

const logbookData = (): LogbookEntry[] => [
    makeEntry('session-1', 'sup-1', 'submitted', 'note-pending'),
    makeEntry('session-2', 'sup-1', 'verified'),
    makeEntry('session-3', 'sup-1', 'verified'),
    makeEntry('session-4', 'sup-1', 'verified'),
    makeEntry('session-5', 'sup-2', 'verified'),
    makeEntry('session-6', 'sup-2', 'verified'),
];

const serveStudents = (
    students: LecturerStudentsData = studentsData(),
    logbook: LogbookEntry[] | null = logbookData(),
) => {
    server.use(
        http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
            respond(students),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/logbook`, () =>
            logbook
                ? respond(logbook)
                : HttpResponse.json(
                      { success: false, message: 'Server error' },
                      { status: 400 },
                  ),
        ),
    );
};

const renderPage = () =>
    renderWithProviders(
        <LecturerStudentsPage
            userName="Dr. Budi Santoso"
            department="Informatika"
            teamSlug="tim-riset"
            initialTab="semua"
        />,
    );

describe('LecturerStudentsPage', () => {
    beforeEach(() => {
        routerPost.mockReset();
        serveStudents();
    });

    it('renders students, tabs, progress, and a link to the pending note', async () => {
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Mahasiswa bimbingan',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('3 mahasiswa · 1 catatan menunggu verifikasi'),
        ).toBeInTheDocument();

        const table = screen.getByRole('table', {
            name: 'Daftar mahasiswa bimbingan',
        });
        expect(within(table).getByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(
            within(table).getByText('5210419022 · Pembimbing 1'),
        ).toBeInTheDocument();
        expect(
            within(table).getByText('Sistem Rekomendasi Skripsi'),
        ).toBeInTheDocument();
        expect(within(table).getByText('Siti Rahmawati')).toBeInTheDocument();
        expect(within(table).getByText('Rina Prasetya')).toBeInTheDocument();

        const ahmadRow = within(table)
            .getByText('Ahmad Fauzi')
            .closest('tr') as HTMLElement;
        expect(
            within(ahmadRow).getByText('75% · 3 dari 4 sesi'),
        ).toBeInTheDocument();
        expect(
            within(ahmadRow).getByText('Perlu perhatian'),
        ).toBeInTheDocument();
        const reviewLink = within(ahmadRow).getByRole('link', {
            name: 'Tinjau catatan Ahmad Fauzi',
        });
        expect(reviewLink).toHaveAttribute(
            'href',
            '/tim-riset/lecturer/verification/note-pending',
        );

        const sitiRow = within(table)
            .getByText('Siti Rahmawati')
            .closest('tr') as HTMLElement;
        expect(
            within(sitiRow).getByText('100% · 5 dari 5 sesi'),
        ).toBeInTheDocument();
        expect(within(sitiRow).getByText('Aktif')).toBeInTheDocument();
        expect(
            within(sitiRow).getByText('Belum ada catatan'),
        ).toBeInTheDocument();

        const tabs = screen.getByRole('tablist', {
            name: 'Filter mahasiswa bimbingan',
        });
        expect(
            within(tabs).getByRole('tab', { name: 'Semua 3' }),
        ).toHaveAttribute('aria-selected', 'true');
        expect(
            within(tabs).getByRole('tab', { name: 'Aktif 2' }),
        ).toBeInTheDocument();
        expect(
            within(tabs).getByRole('tab', { name: 'Perlu perhatian 1' }),
        ).toBeInTheDocument();

        const nav = screen.getByRole('navigation', {
            name: 'Navigasi utama',
        });
        expect(
            within(nav).getByRole('link', { name: 'Mahasiswa' }),
        ).toHaveAttribute('aria-current', 'page');
        expect(
            within(nav).getByRole('link', { name: 'Verifikasi 1' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/verification');
        expect(screen.getByText('Dr. Budi Santoso')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Keluar' }));
        expect(routerPost).toHaveBeenCalledWith('/logout');
    });

    it('shows a simulated reminder result for a completed session without a note', async () => {
        serveStudents(studentsData(), [
            ...logbookData(),
            {
                session_id: 'session-no-note',
                supervision_id: 'sup-3',
                topic: 'Revisi metodologi',
                scheduled_at: '2026-12-05T10:00:00+07:00',
                session_status: 'completed',
                note: null,
            },
        ]);
        renderPage();

        await userEvent.click(
            await screen.findByRole('button', {
                name: 'Kirim pengingat kepada Rina Prasetya',
            }),
        );

        expect(
            await screen.findByRole('heading', {
                name: 'Pengingat terkirim',
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('Rina Prasetya')).toBeInTheDocument();
        expect(screen.getByText('Menunggu catatan')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Mode prototipe: notifikasi dan email belum dikirim.',
            ),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', { name: 'Kembali ke mahasiswa' }),
        );
        expect(
            screen.getByRole('heading', { name: 'Mahasiswa bimbingan' }),
        ).toBeInTheDocument();
    });

    it('filters students by search and attention tab', async () => {
        renderPage();
        await screen.findByRole('heading', { name: 'Mahasiswa bimbingan' });

        const search = screen.getByRole('searchbox', {
            name: 'Cari mahasiswa',
        });
        await userEvent.type(search, 'siti');
        expect(screen.getByText('Siti Rahmawati')).toBeInTheDocument();
        expect(screen.queryByText('Ahmad Fauzi')).toBeNull();

        await userEvent.clear(search);
        await userEvent.type(search, '5210419011');
        expect(screen.getByText('Rina Prasetya')).toBeInTheDocument();
        expect(screen.queryByText('Siti Rahmawati')).toBeNull();

        await userEvent.clear(search);
        await userEvent.click(
            screen.getByRole('tab', { name: 'Perlu perhatian 1' }),
        );
        expect(screen.getByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(screen.queryByText('Siti Rahmawati')).toBeNull();
        expect(screen.queryByText('Rina Prasetya')).toBeNull();
        expect(
            screen.getByRole('tab', { name: 'Perlu perhatian 1' }),
        ).toHaveAttribute('aria-selected', 'true');

        await userEvent.click(screen.getByRole('tab', { name: 'Aktif 2' }));
        expect(screen.getByText('Siti Rahmawati')).toBeInTheDocument();
        expect(screen.getByText('Rina Prasetya')).toBeInTheDocument();
        expect(screen.queryByText('Ahmad Fauzi')).toBeNull();
    });

    it('starts on the attention tab when requested', async () => {
        renderWithProviders(
            <LecturerStudentsPage
                userName="Dr. Budi Santoso"
                teamSlug="tim-riset"
                initialTab="perlu-perhatian"
            />,
        );

        expect(
            await screen.findByRole('tab', {
                name: 'Perlu perhatian 1',
            }),
        ).toHaveAttribute('aria-selected', 'true');
        expect(screen.getByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(screen.queryByText('Siti Rahmawati')).toBeNull();
    });

    it('shows an empty search state', async () => {
        renderPage();
        await screen.findByRole('heading', { name: 'Mahasiswa bimbingan' });

        await userEvent.type(
            screen.getByRole('searchbox', { name: 'Cari mahasiswa' }),
            'tidak ada',
        );

        expect(
            screen.getByText(
                'Tidak ada mahasiswa yang cocok dengan pencarian.',
            ),
        ).toBeInTheDocument();
    });

    it('shows a loading state while students are pending', async () => {
        let release!: () => void;
        const gate = new Promise<void>((resolve) => {
            release = resolve;
        });
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/students`, async () => {
                await gate;
                return respond(studentsData());
            }),
        );
        renderPage();

        expect(
            screen.getByRole('main', {
                name: 'Memuat mahasiswa bimbingan',
            }),
        ).toHaveAttribute('aria-busy', 'true');

        release();
        expect(
            await screen.findByRole('heading', {
                name: 'Mahasiswa bimbingan',
            }),
        ).toBeInTheDocument();
    });

    it('shows an error state and retries', async () => {
        let calls = 0;
        server.use(
            http.get(`${API_BASE}/api/v1/lecturer/students`, () => {
                calls += 1;
                return calls === 1
                    ? HttpResponse.json(
                          { success: false, message: 'Server error' },
                          { status: 400 },
                      )
                    : respond(studentsData());
            }),
        );
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Gagal memuat mahasiswa bimbingan',
            }),
        ).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', { name: 'Coba lagi' }),
        );

        expect(await screen.findByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(calls).toBe(2);
    });

    it('shows empty students and stays usable when logbook fails', async () => {
        serveStudents({ students: [], total: 0 }, null);
        renderPage();

        expect(
            await screen.findByRole('heading', {
                name: 'Mahasiswa bimbingan',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Belum ada mahasiswa bimbingan.'),
        ).toBeInTheDocument();
        expect(screen.getByText('0 mahasiswa')).toBeInTheDocument();
    });

    it('keeps students visible when only logbook fails', async () => {
        serveStudents(studentsData(), null);
        renderPage();

        expect(await screen.findByText('Ahmad Fauzi')).toBeInTheDocument();
        expect(
            screen.queryByRole('link', { name: /Tinjau catatan/ }),
        ).toBeNull();
        expect(screen.getByText('3 mahasiswa')).toBeInTheDocument();
    });

    it('displays defense eligibility and updates minimum sessions via API', async () => {
        let receivedPayload: unknown = null;
        serveStudents({
            students: [
                makeStudent({
                    supervision_id: 'sup-eligible',
                    name: 'Bima Sakti',
                    identity_number: '5210419099',
                    verified_sessions: 8,
                    minimum_sessions: 8,
                    defense_eligible: true,
                }),
            ],
            total: 1,
        });
        server.use(
            http.patch(
                `${API_BASE}/api/v1/lecturer/supervisions/sup-eligible/minimum-sessions`,
                async ({ request }) => {
                    receivedPayload = await request.json();
                    return respond({
                        id: 'sup-eligible',
                        minimum_sessions: 10,
                    });
                },
            ),
        );

        renderPage();
        expect(await screen.findByText('Layak sidang')).toBeInTheDocument();
        expect(screen.getByText('100% · 8 dari 8 sesi')).toBeInTheDocument();

        await userEvent.click(
            screen.getByRole('button', {
                name: 'Atur minimal sesi Bima Sakti',
            }),
        );
        const input = screen.getByRole('spinbutton', {
            name: 'Minimal sesi terverifikasi',
        });
        await userEvent.clear(input);
        await userEvent.type(input, '10');
        await userEvent.click(screen.getByRole('button', { name: 'Simpan' }));

        expect(await screen.findByRole('status')).toHaveTextContent(
            'Minimal sesi untuk Bima Sakti diperbarui menjadi 10 sesi.',
        );
        expect(receivedPayload).toEqual({ minimum_sessions: 10 });
    });
});
