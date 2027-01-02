import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentDocumentDetail from './document-detail';
import * as studentPortalService from '@/domains/student/services/student-portal-service';
import type {
    StudentDocument,
    StudentDocumentVersion,
    StudentSupervision,
} from '@/domains/student/types';
import { saveBlobAsFile } from '@/shared/utils/download-blob';
import { renderWithProviders, screen, waitFor } from '@/test/utils/render';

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

vi.mock('@/shared/utils/download-blob', () => ({
    saveBlobAsFile: vi.fn(),
}));

vi.mock('sonner', () => ({
    toast: {
        success: vi.fn(),
        error: vi.fn(),
    },
}));

const makeVersion = (
    overrides: Partial<StudentDocumentVersion>,
): StudentDocumentVersion => ({
    id: 'version-1',
    version_number: 1,
    original_filename: 'bab2-v1.pdf',
    file_size_bytes: 640 * 1024,
    sha256_hash: 'hash',
    uploader_note: null,
    reviewer_note: null,
    annotated: false,
    created_at: '2026-11-10T09:00:00+07:00',
    ...overrides,
});

const makeDocument = (
    overrides: Partial<StudentDocument> = {},
): StudentDocument => ({
    id: 'doc-bab2',
    supervision_id: 'sup-1',
    title: 'Bab 2 — Tinjauan Pustaka',
    stage: 'bab_2',
    latest_version_number: 3,
    review_status: 'revision_needed',
    versions: [
        makeVersion({
            id: 'ver-1',
            version_number: 1,
            original_filename: 'bab2-v1.pdf',
            file_size_bytes: 640 * 1024,
            created_at: '2026-11-10T09:00:00+07:00',
        }),
        makeVersion({
            id: 'ver-2',
            version_number: 2,
            original_filename: 'bab2-v2.pdf',
            file_size_bytes: 1.8 * 1024 * 1024,
            created_at: '2026-11-24T09:00:00+07:00',
            reviewer_note: 'Tambahkan referensi terbaru.',
        }),
        makeVersion({
            id: 'ver-3',
            version_number: 3,
            original_filename: 'bab2-v3.pdf',
            file_size_bytes: 2.4 * 1024 * 1024,
            created_at: '2026-12-12T10:00:00+07:00',
            reviewer_note: 'Perbaiki penulisan sitasi bab 2.',
        }),
    ],
    ...overrides,
});

const supervision: StudentSupervision = {
    id: 'sup-1',
    student: { id: 'student-1', name: 'Rina Pratama' },
    lecturer: { id: 'lecturer-1', name: 'Dr. Budi Santoso, M.Kom.' },
    role_type: 'pembimbing_1',
    thesis_title: 'Sistem Informasi Bimbingan',
    academic_period: '2026/2027',
    status: 'active',
};

describe('StudentDocumentDetail page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([supervision]);
    });

    it('renders summary, preview, versions, comments, and upload link', async () => {
        vi.mocked(studentPortalService.fetchStudentDocument).mockResolvedValue(
            makeDocument(),
        );

        renderWithProviders(<StudentDocumentDetail documentId="doc-bab2" />);

        expect(
            await screen.findByRole('heading', {
                level: 1,
                name: 'Bab 2 — Tinjauan Pustaka',
            }),
        ).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Kembali' })).toHaveAttribute(
            'href',
            '/tim-test/student/documents',
        );
        expect(screen.getByText('Versi 3')).toBeInTheDocument();
        expect(
            screen.getByText('Diunggah 12 Des 2026 · 2,4 MB · PDF'),
        ).toBeInTheDocument();
        expect(screen.getByText('Pratinjau PDF')).toBeInTheDocument();
        expect(screen.getAllByText('bab2-v3.pdf').length).toBeGreaterThan(0);

        const versions = screen.getAllByText(/^v\d+$/);
        expect(versions.map((node) => node.textContent)).toEqual([
            'v3',
            'v2',
            'v1',
        ]);
        expect(screen.getByText('12 Des 2026 · 2,4 MB')).toBeInTheDocument();
        expect(screen.getByText('24 Nov 2026 · 1,8 MB')).toBeInTheDocument();
        expect(screen.getByText('10 Nov 2026 · 640 KB')).toBeInTheDocument();
        expect(screen.getAllByText('Versi sebelumnya')).toHaveLength(2);

        expect(
            screen.getByRole('heading', {
                level: 2,
                name: 'Komentar dosen (2)',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Perbaiki penulisan sitasi bab 2.'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Tambahkan referensi terbaru.'),
        ).toBeInTheDocument();
        expect(screen.getAllByText('Dr. Budi Santoso, M.Kom.')).toHaveLength(2);
        expect(screen.getByText('v3 · 12 Des 2026')).toBeInTheDocument();
        expect(screen.getByText('v2 · 24 Nov 2026')).toBeInTheDocument();

        expect(
            screen.getByRole('link', { name: 'Unggah versi 4' }),
        ).toHaveAttribute(
            'href',
            '/tim-test/student/documents/upload?documentId=doc-bab2',
        );
    });

    it('labels DOCX versions and previews as DOCX', async () => {
        vi.mocked(studentPortalService.fetchStudentDocument).mockResolvedValue(
            makeDocument({
                latest_version_number: 1,
                versions: [
                    makeVersion({
                        id: 'ver-1',
                        original_filename: 'bab2-v1.docx',
                        file_size_bytes: 2.4 * 1024 * 1024,
                        created_at: '2026-12-12T10:00:00+07:00',
                    }),
                ],
            }),
        );

        renderWithProviders(<StudentDocumentDetail documentId="doc-bab2" />);

        expect(
            await screen.findByText('Diunggah 12 Des 2026 · 2,4 MB · DOCX'),
        ).toBeInTheDocument();
        expect(screen.getByText('Pratinjau DOCX')).toBeInTheDocument();
        expect(screen.getAllByText('bab2-v1.docx').length).toBeGreaterThan(0);
        expect(screen.getByText('12 Des 2026 · 2,4 MB')).toBeInTheDocument();
    });

    it('disables uploading a new version for an approved document', async () => {
        vi.mocked(studentPortalService.fetchStudentDocument).mockResolvedValue(
            makeDocument({
                review_status: 'approved',
                latest_version_number: 2,
                versions: [
                    makeVersion({
                        id: 'ver-2',
                        version_number: 2,
                        original_filename: 'bab2-v2.pdf',
                        file_size_bytes: 1.8 * 1024 * 1024,
                        created_at: '2026-11-24T09:00:00+07:00',
                    }),
                ],
            }),
        );

        renderWithProviders(<StudentDocumentDetail documentId="doc-bab2" />);

        expect(
            await screen.findByRole('heading', {
                level: 2,
                name: 'Komentar dosen (0)',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Belum ada komentar dosen untuk dokumen ini.'),
        ).toBeInTheDocument();
        expect(screen.getAllByText('Terverifikasi').length).toBeGreaterThan(0);

        expect(
            screen.queryByRole('link', { name: 'Unggah versi 3' }),
        ).toBeNull();

        const uploadButton = screen.getByRole('button', {
            name: 'Unggah versi 3',
        });

        expect(uploadButton).toBeDisabled();
        expect(uploadButton).toHaveAttribute(
            'aria-describedby',
            'upload-blocked-reason',
        );
        expect(
            screen.getByText(
                'Dokumen sudah disetujui sehingga tidak dapat diunggah ulang.',
            ),
        ).toHaveAttribute('id', 'upload-blocked-reason');
    });

    it('downloads a specific version and the latest document', async () => {
        const user = userEvent.setup();
        const blob = new Blob(['%PDF'], { type: 'application/pdf' });
        vi.mocked(studentPortalService.fetchStudentDocument).mockResolvedValue(
            makeDocument(),
        );
        vi.mocked(
            studentPortalService.fetchDocumentVersionBlob,
        ).mockResolvedValue(blob);

        renderWithProviders(<StudentDocumentDetail documentId="doc-bab2" />);
        await screen.findByText('Pratinjau PDF');

        await user.click(screen.getByRole('button', { name: 'Unduh versi 2' }));

        await waitFor(() => {
            expect(
                studentPortalService.fetchDocumentVersionBlob,
            ).toHaveBeenCalledWith('ver-2', 'original');
            expect(saveBlobAsFile).toHaveBeenCalledWith(blob, 'bab2-v2.pdf');
        });

        expect(
            await screen.findByRole('heading', {
                level: 1,
                name: 'Berkas siap diunduh',
            }),
        ).toBeInTheDocument();

        await user.click(
            screen.getByRole('button', { name: 'Kembali ke dokumen' }),
        );

        await user.click(screen.getByRole('button', { name: 'Unduh' }));

        await waitFor(() => {
            expect(
                studentPortalService.fetchDocumentVersionBlob,
            ).toHaveBeenLastCalledWith('ver-3', 'original');
            expect(saveBlobAsFile).toHaveBeenLastCalledWith(
                blob,
                'bab2-v3.pdf',
            );
        });
    });

    it('shows a toast when downloading fails', async () => {
        const user = userEvent.setup();
        vi.mocked(studentPortalService.fetchStudentDocument).mockResolvedValue(
            makeDocument(),
        );
        vi.mocked(
            studentPortalService.fetchDocumentVersionBlob,
        ).mockRejectedValue({
            response: {
                status: 500,
                data: {
                    success: false,
                    message: 'Server error',
                    data: { error_code: 'SERVER_ERROR' },
                },
            },
        });

        renderWithProviders(<StudentDocumentDetail documentId="doc-bab2" />);
        await screen.findByText('Pratinjau PDF');

        await user.click(screen.getByRole('button', { name: 'Unduh' }));

        await waitFor(() => {
            expect(toast.error).toHaveBeenCalledWith(
                'Terjadi kesalahan pada server',
            );
        });
        expect(saveBlobAsFile).not.toHaveBeenCalled();
    });

    it('shows an error state and retries loading the document', async () => {
        const user = userEvent.setup();
        vi.mocked(studentPortalService.fetchStudentDocument)
            .mockRejectedValueOnce(new Error('network'))
            .mockResolvedValueOnce(makeDocument());

        renderWithProviders(<StudentDocumentDetail documentId="doc-bab2" />);

        expect(
            await screen.findByText('Gagal memuat detail dokumen'),
        ).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Coba lagi' }));

        expect(await screen.findByText('Pratinjau PDF')).toBeInTheDocument();
        expect(studentPortalService.fetchStudentDocument).toHaveBeenCalledTimes(
            2,
        );
    });
});
