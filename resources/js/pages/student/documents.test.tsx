import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentDocuments from './documents';
import * as studentPortalService from '@/domains/student/services/student-portal-service';
import type {
    StudentDocument,
    StudentDocumentVersion,
} from '@/domains/student/types';
import { renderWithProviders, screen, within } from '@/test/utils/render';

vi.mock('@inertiajs/react', async (importOriginal) => {
    const actual =
        (await importOriginal()) as typeof import('@inertiajs/react');

    return {
        ...actual,
        Head: () => null,
        usePage: () => ({
            props: {
                auth: { user: { name: 'Rina Pratama' } },
                teamSlug: 'tim-test',
            },
        }),
        Link: ({ href, children, ...props }: any) => (
            <a href={href} {...props}>
                {children}
            </a>
        ),
    };
});

vi.mock('@/domains/student/services/student-portal-service', () => ({
    cancelStudentSession: vi.fn(),
    createStudentSession: vi.fn(),
    fetchStudentAvailabilities: vi.fn(),
    fetchStudentDocument: vi.fn(),
    fetchStudentDocuments: vi.fn(),
    fetchStudentLogbook: vi.fn(),
    fetchStudentSession: vi.fn(),
    fetchStudentSessions: vi.fn(),
    fetchStudentSupervisions: vi.fn(),
    saveStudentNote: vi.fn(),
    uploadStudentDocument: vi.fn(),
    fetchDocumentVersionBlob: vi.fn(),
}));

const makeVersion = (
    overrides: Partial<StudentDocumentVersion>,
): StudentDocumentVersion => ({
    id: 'version-1',
    version_number: 1,
    original_filename: 'dokumen.pdf',
    file_size_bytes: 640 * 1024,
    sha256_hash: 'hash',
    uploader_note: null,
    reviewer_note: null,
    annotated: false,
    created_at: '2026-11-19T09:00:00+07:00',
    ...overrides,
});

const baseDocuments = (): StudentDocument[] => [
    {
        id: 'doc-bab2',
        supervision_id: 'sup-1',
        title: 'Bab 2 — Tinjauan Pustaka',
        stage: 'bab_2',
        latest_version_number: 3,
        review_status: 'revision_needed',
        versions: [
            makeVersion({
                id: 'ver-3',
                version_number: 3,
                original_filename: 'bab2-v3.pdf',
                file_size_bytes: 2.4 * 1024 * 1024,
                created_at: '2026-12-12T09:00:00+07:00',
                reviewer_note: 'Perbaiki bab 2.',
            }),
            makeVersion({
                id: 'ver-2',
                version_number: 2,
                original_filename: 'bab2-v2.pdf',
                created_at: '2026-11-24T09:00:00+07:00',
                reviewer_note: 'Tambahkan referensi.',
            }),
        ],
    },
    {
        id: 'doc-proposal',
        supervision_id: 'sup-1',
        title: 'Proposal Penelitian',
        stage: 'proposal',
        latest_version_number: 2,
        review_status: 'approved',
        versions: [
            makeVersion({
                id: 'ver-21',
                version_number: 2,
                original_filename: 'proposal-v2.pdf',
                file_size_bytes: 1.8 * 1024 * 1024,
                created_at: '2026-11-24T09:00:00+07:00',
            }),
        ],
    },
    {
        id: 'doc-instrumen',
        supervision_id: 'sup-1',
        title: 'Instrumen Wawancara',
        stage: 'bab_3',
        latest_version_number: 1,
        review_status: 'submitted',
        versions: [
            makeVersion({
                id: 'ver-11',
                version_number: 1,
                original_filename: 'instrumen.pdf',
            }),
        ],
    },
];

describe('StudentDocuments page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders header, filter counts, document cards, and upload link', async () => {
        vi.mocked(studentPortalService.fetchStudentDocuments).mockResolvedValue(
            baseDocuments(),
        );

        renderWithProviders(<StudentDocuments />);

        expect(
            await screen.findByText('3 dokumen · 1 perlu revisi'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { level: 1, name: 'Dokumen' }),
        ).toBeInTheDocument();

        expect(
            screen.getByRole('button', { name: 'Semua (3)' }),
        ).toHaveAttribute('aria-pressed', 'true');
        expect(
            screen.getByRole('button', { name: 'Perlu revisi (1)' }),
        ).toHaveAttribute('aria-pressed', 'false');
        expect(
            screen.getByRole('button', { name: 'Disetujui (1)' }),
        ).toHaveAttribute('aria-pressed', 'false');

        expect(
            screen.getByRole('heading', {
                level: 2,
                name: 'Bab 2 — Tinjauan Pustaka',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Versi 3 · 12 Des 2026 · 2,4 MB'),
        ).toBeInTheDocument();
        expect(screen.getByText('2 komentar dosen')).toBeInTheDocument();
        expect(screen.getAllByText('Perlu perbaikan').length).toBeGreaterThan(
            0,
        );
        expect(screen.getByText('Disetujui 24 Nov 2026')).toBeInTheDocument();
        expect(screen.getByText('Terverifikasi')).toBeInTheDocument();
        expect(screen.getByText('Menunggu review')).toBeInTheDocument();

        expect(
            screen.getByRole('link', {
                name: 'Buka Bab 2 — Tinjauan Pustaka',
            }),
        ).toHaveAttribute('href', '/tim-test/student/documents/doc-bab2');
        expect(
            screen.getByRole('link', { name: 'Unggah versi baru' }),
        ).toHaveAttribute('href', '/tim-test/student/documents/upload');

        const nav = screen.getByRole('navigation', {
            name: 'Navigasi utama',
        });
        expect(within(nav).getByText('Dokumen')).toHaveAttribute(
            'aria-current',
            'page',
        );
        expect(
            within(nav).getByRole('link', { name: 'Beranda' }),
        ).toHaveAttribute('href', '/tim-test/dashboard');
        expect(
            within(nav).getByRole('link', { name: 'Profil' }),
        ).toHaveAttribute('href', '/tim-test/student/profile');
    });

    it('filters documents by revision and approved status', async () => {
        const user = userEvent.setup();
        vi.mocked(studentPortalService.fetchStudentDocuments).mockResolvedValue(
            baseDocuments(),
        );

        renderWithProviders(<StudentDocuments />);
        await screen.findByText('Bab 2 — Tinjauan Pustaka');

        await user.click(
            screen.getByRole('button', { name: 'Perlu revisi (1)' }),
        );
        expect(
            screen.getByRole('button', { name: 'Perlu revisi (1)' }),
        ).toHaveAttribute('aria-pressed', 'true');
        expect(
            screen.getByText('Bab 2 — Tinjauan Pustaka'),
        ).toBeInTheDocument();
        expect(screen.queryByText('Proposal Penelitian')).toBeNull();

        await user.click(screen.getByRole('button', { name: 'Disetujui (1)' }));
        expect(screen.getByText('Proposal Penelitian')).toBeInTheDocument();
        expect(screen.queryByText('Bab 2 — Tinjauan Pustaka')).toBeNull();
        expect(screen.queryByText('Instrumen Wawancara')).toBeNull();

        await user.click(screen.getByRole('button', { name: 'Semua (3)' }));
        expect(
            screen.getByText('Bab 2 — Tinjauan Pustaka'),
        ).toBeInTheDocument();
        expect(screen.getByText('Proposal Penelitian')).toBeInTheDocument();
        expect(screen.getByText('Instrumen Wawancara')).toBeInTheDocument();
    });

    it('shows the empty state with an upload link when there are no documents', async () => {
        vi.mocked(studentPortalService.fetchStudentDocuments).mockResolvedValue(
            [],
        );

        renderWithProviders(<StudentDocuments />);

        expect(
            await screen.findByRole('heading', {
                level: 2,
                name: 'Belum ada dokumen',
            }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Semua (0)' })).toBeNull();
        expect(
            screen.getByRole('link', { name: 'Unggah dokumen' }),
        ).toHaveAttribute('href', '/tim-test/student/documents/upload');
    });

    it('shows an error state and retries the request', async () => {
        const user = userEvent.setup();
        vi.mocked(studentPortalService.fetchStudentDocuments)
            .mockRejectedValueOnce(new Error('network'))
            .mockResolvedValueOnce(baseDocuments());

        renderWithProviders(<StudentDocuments />);

        expect(
            await screen.findByText('Gagal memuat dokumen'),
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Coba lagi' }));

        expect(
            await screen.findByText('Bab 2 — Tinjauan Pustaka'),
        ).toBeInTheDocument();
    });
});
