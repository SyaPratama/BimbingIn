import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentDocumentUpload from './document-upload';
import * as studentPortalService from '@/domains/student/services/student-portal-service';
import type {
    StudentDocument,
    StudentDocumentVersion,
    StudentSupervision,
} from '@/domains/student/types';
import {
    renderWithProviders,
    screen,
    waitFor,
    within,
} from '@/test/utils/render';

const routerMock = vi.hoisted(() => ({
    visit: vi.fn(),
    post: vi.fn(),
}));

const toastMock = vi.hoisted(() => ({
    success: vi.fn(),
    error: vi.fn(),
}));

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
        router: routerMock,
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

vi.mock('sonner', () => ({
    toast: toastMock,
}));

const firstSupervision: StudentSupervision = {
    id: 'sup-1',
    student: { id: 'student-1', name: 'Rina Pratama' },
    lecturer: { id: 'lecturer-1', name: 'Dr. Budi Santoso, M.Kom.' },
    role_type: 'pembimbing_1',
    thesis_title: 'Sistem Informasi Bimbingan',
    academic_period: '2026/2027',
    status: 'active',
};

const secondSupervision: StudentSupervision = {
    ...firstSupervision,
    id: 'sup-2',
    lecturer: { id: 'lecturer-2', name: 'Dr. Siti Aminah, M.T.' },
    role_type: 'pembimbing_2',
};

const makeVersion = (
    overrides: Partial<StudentDocumentVersion> = {},
): StudentDocumentVersion => ({
    id: 'ver-3',
    version_number: 3,
    original_filename: 'bab2-v3.pdf',
    file_size_bytes: 2.4 * 1024 * 1024,
    sha256_hash: 'hash',
    uploader_note: null,
    reviewer_note: 'Perbaiki sitasi.',
    annotated: false,
    created_at: '2026-12-12T10:00:00+07:00',
    ...overrides,
});

const revisionDocument: StudentDocument = {
    id: 'doc-bab2',
    supervision_id: 'sup-1',
    title: 'Bab 2 — Tinjauan Pustaka',
    stage: 'bab_2',
    latest_version_number: 3,
    review_status: 'revision_needed',
    versions: [makeVersion()],
};

const approvedDocument: StudentDocument = {
    id: 'doc-proposal',
    supervision_id: 'sup-1',
    title: 'Proposal Penelitian',
    stage: 'proposal',
    latest_version_number: 2,
    review_status: 'approved',
    versions: [
        makeVersion({
            id: 'ver-2',
            version_number: 2,
            original_filename: 'proposal-v2.pdf',
            reviewer_note: null,
        }),
    ],
};

const DOCX_MIME =
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

const makeFile = (name: string, size: number, type: string): File => {
    const file = new File(['file-content'], name, { type });
    Object.defineProperty(file, 'size', { value: size });
    return file;
};

const makePdf = (
    name = 'bab-1.pdf',
    size = 1024 * 1024,
    type = 'application/pdf',
): File => makeFile(name, size, type);

const makeDocx = (name = 'bab-1.docx', size = 1024 * 1024): File =>
    makeFile(name, size, DOCX_MIME);

const savedDocument = (
    overrides: Partial<StudentDocument> = {},
): StudentDocument => ({
    id: 'doc-new',
    supervision_id: 'sup-1',
    title: 'Bab 1 — Pendahuluan',
    stage: 'bab_1',
    latest_version_number: 1,
    review_status: 'submitted',
    versions: [makeVersion({ id: 'ver-new', version_number: 1 })],
    ...overrides,
});

const fillNewDocumentForm = async (
    user: ReturnType<typeof userEvent.setup>,
) => {
    await user.selectOptions(screen.getByLabelText('Tahap dokumen'), 'bab_1');
    await user.type(
        screen.getByLabelText('Nama dokumen'),
        'Bab 1 — Pendahuluan',
    );
    await user.upload(
        screen.getByLabelText('Pilih berkas PDF atau DOCX'),
        makePdf(),
    );
};

describe('StudentDocumentUpload page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([firstSupervision]);
        vi.mocked(studentPortalService.fetchStudentDocuments).mockResolvedValue(
            [],
        );
        vi.mocked(studentPortalService.uploadStudentDocument).mockResolvedValue(
            savedDocument(),
        );
    });

    it('renders the new document form with a hidden supervision select for a single supervisor', async () => {
        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        expect(
            await screen.findByText(
                'Unggah versi terbaru agar dosen dapat meninjau perubahan.',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('heading', {
                level: 1,
                name: 'Unggah dokumen',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Pilih berkas dari perangkat'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('PDF atau DOCX · maks. 25 MB'),
        ).toBeInTheDocument();
        expect(screen.getByLabelText('Tahap dokumen')).toBeInTheDocument();
        expect(screen.queryByLabelText('Dosen pembimbing')).toBeNull();
        expect(screen.getByLabelText('Nama dokumen')).toHaveValue('');
        expect(
            screen.getByLabelText('Catatan untuk dosen (opsional)'),
        ).toBeInTheDocument();
        expect(screen.getByText('Versi 1 · PDF atau DOCX')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Unggah dokumen' }),
        ).toBeEnabled();
        expect(screen.getByRole('link', { name: 'Kembali' })).toHaveAttribute(
            'href',
            '/tim-test/student/documents',
        );
    });

    it('shows the supervision select when the student has multiple supervisors', async () => {
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([firstSupervision, secondSupervision]);

        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        const select = await screen.findByLabelText('Dosen pembimbing');
        expect(select).toBeInTheDocument();
        expect(
            within(select).getByRole('option', {
                name: 'Dr. Budi Santoso, M.Kom. — Pembimbing 1 · 2026/2027',
            }),
        ).toBeInTheDocument();
        expect(
            within(select).getByRole('option', {
                name: 'Dr. Siti Aminah, M.T. — Pembimbing 2 · 2026/2027',
            }),
        ).toBeInTheDocument();
    });

    it('shows required field errors when submitting an empty form', async () => {
        const user = userEvent.setup();
        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        const submit = await screen.findByRole('button', {
            name: 'Unggah dokumen',
        });
        await user.click(submit);

        expect(
            await screen.findByText(
                'Pilih berkas PDF atau DOCX terlebih dahulu.',
            ),
        ).toBeInTheDocument();
        expect(screen.getByText('Pilih tahap dokumen.')).toBeInTheDocument();
        expect(
            screen.getByText('Nama dokumen wajib diisi.'),
        ).toBeInTheDocument();
        expect(
            studentPortalService.uploadStudentDocument,
        ).not.toHaveBeenCalled();
    });

    it('rejects an unsupported file type before uploading', async () => {
        const user = userEvent.setup({ applyAccept: false });
        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        const input = await screen.findByLabelText(
            'Pilih berkas PDF atau DOCX',
        );
        await user.upload(
            input,
            new File(['data'], 'bab.doc', {
                type: 'application/msword',
            }),
        );

        expect(
            await screen.findByText('Berkas harus berupa PDF atau DOCX.'),
        ).toBeInTheDocument();
        expect(input).toHaveAttribute('aria-invalid', 'true');
        expect(
            screen.queryByText('Pilih berkas dari perangkat'),
        ).toBeInTheDocument();
    });

    it('accepts a DOCX file and shows its type and size', async () => {
        const user = userEvent.setup({ applyAccept: false });
        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        const input = await screen.findByLabelText(
            'Pilih berkas PDF atau DOCX',
        );
        await user.upload(input, makeDocx('bab-1.docx', 2.4 * 1024 * 1024));

        expect(screen.getByText('bab-1.docx')).toBeInTheDocument();
        expect(screen.getByText('2,4 MB · DOCX')).toBeInTheDocument();
        expect(screen.getByText('Versi 1 · 2,4 MB · DOCX')).toBeInTheDocument();
        expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('rejects a file larger than 25 MB', async () => {
        const user = userEvent.setup();
        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        const input = await screen.findByLabelText(
            'Pilih berkas PDF atau DOCX',
        );
        await user.upload(input, makePdf('besar.pdf', 25 * 1024 * 1024 + 1));

        expect(
            await screen.findByText('Ukuran berkas melebihi batas 25 MB.'),
        ).toBeInTheDocument();
        expect(
            screen.queryByText('Pilih berkas dari perangkat'),
        ).toBeInTheDocument();
    });

    it('uploads a new document and redirects to its detail page', async () => {
        const user = userEvent.setup();
        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        await screen.findByLabelText('Tahap dokumen');
        await user.selectOptions(
            screen.getByLabelText('Tahap dokumen'),
            'bab_1',
        );
        await user.type(
            screen.getByLabelText('Nama dokumen'),
            'Bab 1 — Pendahuluan',
        );
        await user.type(
            screen.getByLabelText('Catatan untuk dosen (opsional)'),
            'Sudah diperbarui sesuai masukan.',
        );

        const file = makePdf('bab-1.pdf', 2.4 * 1024 * 1024);
        await user.upload(
            screen.getByLabelText('Pilih berkas PDF atau DOCX'),
            file,
        );

        expect(screen.getByText('bab-1.pdf')).toBeInTheDocument();
        expect(screen.getByText('2,4 MB · PDF')).toBeInTheDocument();
        expect(screen.getByText('Versi 1 · 2,4 MB · PDF')).toBeInTheDocument();

        await user.click(
            screen.getByRole('button', { name: 'Unggah dokumen' }),
        );

        await waitFor(() => {
            expect(
                studentPortalService.uploadStudentDocument,
            ).toHaveBeenCalledWith({
                supervision_id: 'sup-1',
                stage: 'bab_1',
                title: 'Bab 1 — Pendahuluan',
                uploader_note: 'Sudah diperbarui sesuai masukan.',
                file,
            });
        });
        await waitFor(() => {
            expect(toastMock.success).toHaveBeenCalledWith(
                'Dokumen berhasil diunggah',
            );
        });
        expect(
            await screen.findByRole('heading', {
                level: 1,
                name: 'Versi 1 terunggah',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Lihat dokumen' }),
        ).toHaveAttribute('href', '/tim-test/student/documents/doc-new');
    });

    it('prefills read-only fields when uploading a new version of a revision document', async () => {
        const user = userEvent.setup();
        vi.mocked(studentPortalService.fetchStudentDocuments).mockResolvedValue(
            [revisionDocument],
        );
        vi.mocked(studentPortalService.uploadStudentDocument).mockResolvedValue(
            savedDocument({
                id: 'doc-bab2',
                title: 'Bab 2 — Tinjauan Pustaka',
                stage: 'bab_2',
                latest_version_number: 4,
                review_status: 'submitted',
            }),
        );

        renderWithProviders(<StudentDocumentUpload documentId="doc-bab2" />);

        const titleInput = await screen.findByLabelText('Nama dokumen');
        expect(titleInput).toHaveValue('Bab 2 — Tinjauan Pustaka');
        expect(titleInput).toHaveAttribute('readonly');
        expect(screen.queryByLabelText('Tahap dokumen')).toBeNull();
        expect(screen.getByText('Versi 4 · PDF atau DOCX')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Kembali' })).toHaveAttribute(
            'href',
            '/tim-test/student/documents/doc-bab2',
        );

        const file = makePdf('bab2-v4.pdf', 2.4 * 1024 * 1024);
        await user.upload(
            screen.getByLabelText('Pilih berkas PDF atau DOCX'),
            file,
        );

        expect(screen.getByText('Versi 4 · 2,4 MB · PDF')).toBeInTheDocument();

        await user.click(
            screen.getByRole('button', { name: 'Unggah versi 4' }),
        );

        await waitFor(() => {
            expect(
                studentPortalService.uploadStudentDocument,
            ).toHaveBeenCalledWith({
                supervision_id: 'sup-1',
                stage: 'bab_2',
                title: 'Bab 2 — Tinjauan Pustaka',
                uploader_note: null,
                file,
            });
        });
        expect(
            await screen.findByRole('heading', {
                level: 1,
                name: 'Versi 4 terunggah',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Lihat dokumen' }),
        ).toHaveAttribute('href', '/tim-test/student/documents/doc-bab2');
    });

    it('treats an existing revision stage as a new version in new-document mode', async () => {
        const user = userEvent.setup();
        vi.mocked(studentPortalService.fetchStudentDocuments).mockResolvedValue(
            [revisionDocument],
        );

        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        const stageSelect = await screen.findByLabelText('Tahap dokumen');
        await user.selectOptions(stageSelect, 'bab_2');

        expect(screen.queryByText('Versi 1 · PDF atau DOCX')).toBeNull();
        expect(screen.getByText('Versi 4 · PDF atau DOCX')).toBeInTheDocument();

        const titleInput = screen.getByLabelText('Nama dokumen');
        expect(titleInput).toHaveValue('Bab 2 — Tinjauan Pustaka');
        expect(titleInput).toHaveAttribute('readonly');
        expect(titleInput).toHaveAttribute(
            'aria-describedby',
            'document-title-hint',
        );
        expect(
            screen.getByText(
                'Tahap ini sudah memiliki dokumen. Berkas baru akan disimpan sebagai versi 4.',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Unggah versi 4' }),
        ).toBeEnabled();
    });

    it('disables stages that already have a locked document', async () => {
        const user = userEvent.setup();
        vi.mocked(studentPortalService.fetchStudentDocuments).mockResolvedValue(
            [approvedDocument],
        );

        renderWithProviders(<StudentDocumentUpload documentId={null} />);

        const stageSelect = await screen.findByLabelText('Tahap dokumen');
        expect(
            screen.getByRole('option', { name: 'Proposal — Terverifikasi' }),
        ).toBeDisabled();
        expect(screen.getByRole('option', { name: 'BAB 1' })).toBeEnabled();

        await user.selectOptions(stageSelect, 'bab_1');
        expect(stageSelect).toHaveValue('bab_1');
    });

    it('blocks uploading when the target document is approved', async () => {
        vi.mocked(studentPortalService.fetchStudentDocuments).mockResolvedValue(
            [approvedDocument],
        );

        renderWithProviders(
            <StudentDocumentUpload documentId="doc-proposal" />,
        );

        const card = await screen.findByRole('status');
        expect(
            within(card).getByRole('heading', { name: 'Proposal Penelitian' }),
        ).toBeInTheDocument();
        expect(
            within(card).getByText(
                'Dokumen sudah disetujui sehingga tidak dapat diunggah ulang.',
            ),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Kembali ke dokumen' }),
        ).toHaveAttribute('href', '/tim-test/student/documents/doc-proposal');
        expect(screen.queryByRole('button', { name: /Unggah/ })).toBeNull();
    });

    it('shows a not-found state when the requested document does not exist', async () => {
        renderWithProviders(<StudentDocumentUpload documentId="missing-doc" />);

        const card = await screen.findByRole('status');
        expect(
            within(card).getByRole('heading', {
                name: 'Dokumen tidak ditemukan',
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Kembali ke daftar dokumen' }),
        ).toHaveAttribute('href', '/tim-test/student/documents');
    });

    it('maps backend validation errors to inline fields', async () => {
        const user = userEvent.setup();
        vi.mocked(
            studentPortalService.uploadStudentDocument,
        ).mockRejectedValueOnce({
            response: {
                status: 422,
                data: {
                    success: false,
                    message: 'Data tidak valid',
                    data: {
                        error_code: 'VALIDATION_FAILED',
                        errors: {
                            title: ['Nama dokumen sudah digunakan.'],
                            file: ['Berkas PDF rusak.'],
                        },
                    },
                },
            },
        });

        renderWithProviders(<StudentDocumentUpload documentId={null} />);
        await screen.findByLabelText('Tahap dokumen');
        await fillNewDocumentForm(user);

        await user.click(
            screen.getByRole('button', { name: 'Unggah dokumen' }),
        );

        expect(
            await screen.findByText('Nama dokumen sudah digunakan.'),
        ).toBeInTheDocument();
        expect(screen.getByText('Berkas PDF rusak.')).toBeInTheDocument();
        expect(screen.getByLabelText('Nama dokumen')).toHaveAttribute(
            'aria-invalid',
            'true',
        );
        expect(
            screen.getByLabelText('Pilih berkas PDF atau DOCX'),
        ).toHaveAttribute('aria-invalid', 'true');
        expect(routerMock.visit).not.toHaveBeenCalled();
        expect(toastMock.error).not.toHaveBeenCalled();
    });

    it('shows an alert and toast for unexpected upload failures', async () => {
        const user = userEvent.setup();
        vi.mocked(
            studentPortalService.uploadStudentDocument,
        ).mockRejectedValueOnce({
            response: {
                status: 500,
                data: {
                    success: false,
                    message: 'Server error',
                    data: { error_code: 'SERVER_ERROR' },
                },
            },
        });

        renderWithProviders(<StudentDocumentUpload documentId={null} />);
        await screen.findByLabelText('Tahap dokumen');
        await fillNewDocumentForm(user);

        await user.click(
            screen.getByRole('button', { name: 'Unggah dokumen' }),
        );

        const alerts = await screen.findAllByRole('alert');
        expect(
            alerts.some(
                (alert) =>
                    alert.textContent === 'Terjadi kesalahan pada server',
            ),
        ).toBe(true);
        expect(toastMock.error).toHaveBeenCalledWith(
            'Terjadi kesalahan pada server',
        );
        expect(routerMock.visit).not.toHaveBeenCalled();
    });
});
