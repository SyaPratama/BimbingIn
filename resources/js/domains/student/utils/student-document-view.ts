import { FILE_UPLOAD_CONFIG } from '@/shared/constants/api';
import type {
    DocumentReviewStatus,
    DocumentStage,
    SupervisionRole,
} from '@/shared/constants/enums';
import type { StudentDocument, StudentDocumentVersion } from '../types';

export type DocumentFilter = 'all' | 'revision_needed' | 'approved';

export type DocumentChipTone = 'waiting' | 'revision' | 'approved' | 'previous';

export const DOCUMENT_STATUS_CHIPS: Record<
    DocumentReviewStatus,
    { label: string; tone: Exclude<DocumentChipTone, 'previous'> }
> = {
    submitted: { label: 'Menunggu verifikasi', tone: 'waiting' },
    under_review: { label: 'Sedang ditinjau', tone: 'waiting' },
    revision_needed: { label: 'Perlu perbaikan', tone: 'revision' },
    approved: { label: 'Terverifikasi', tone: 'approved' },
};

export const DOCUMENT_FILTERS: readonly {
    value: DocumentFilter;
    label: string;
}[] = [
    { value: 'all', label: 'Semua' },
    { value: 'revision_needed', label: 'Perlu revisi' },
    { value: 'approved', label: 'Disetujui' },
];

export const DOCUMENT_STAGE_ORDER: readonly DocumentStage[] = [
    'proposal',
    'bab_1',
    'bab_2',
    'bab_3',
    'bab_4',
    'bab_5',
    'full_draft',
    'revisi_sidang',
];

export const DOCUMENT_STAGE_LABELS: Record<DocumentStage, string> = {
    proposal: 'Proposal',
    bab_1: 'BAB 1',
    bab_2: 'BAB 2',
    bab_3: 'BAB 3',
    bab_4: 'BAB 4',
    bab_5: 'BAB 5',
    full_draft: 'Draf lengkap',
    revisi_sidang: 'Revisi sidang',
};

const SUPERVISION_ROLE_LABELS: Record<SupervisionRole, string> = {
    pembimbing_1: 'Pembimbing 1',
    pembimbing_2: 'Pembimbing 2',
};

const MONTH_SHORT = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
];

export const getSupervisionRoleLabel = (role: SupervisionRole): string =>
    SUPERVISION_ROLE_LABELS[role] ?? role;

export const formatDocumentSize = (
    bytes: number | null | undefined,
): string => {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) {
        return '0 KB';
    }

    if (bytes >= 1024 * 1024) {
        const megabytes = (bytes / (1024 * 1024))
            .toFixed(1)
            .replace(/\.0$/, '')
            .replace('.', ',');

        return `${megabytes} MB`;
    }

    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const formatDocumentDate = (
    value: string | null | undefined,
): string => {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
    }).formatToParts(date);

    const day = parts.find((part) => part.type === 'day')?.value;
    const month = Number(parts.find((part) => part.type === 'month')?.value);
    const year = parts.find((part) => part.type === 'year')?.value;

    if (!day || !month || !year) {
        return '—';
    }

    return `${day} ${MONTH_SHORT[month - 1]} ${year}`;
};

export const getDocumentVersions = (
    document: StudentDocument,
): StudentDocumentVersion[] =>
    [...(document.versions ?? [])].sort(
        (a, b) => b.version_number - a.version_number,
    );

export const getLatestVersion = (
    document: StudentDocument,
): StudentDocumentVersion | null => getDocumentVersions(document)[0] ?? null;

export const getDocumentCounts = (
    documents: StudentDocument[],
): { total: number; revisionNeeded: number; approved: number } =>
    documents.reduce(
        (counts, document) => ({
            total: counts.total + 1,
            revisionNeeded:
                counts.revisionNeeded +
                (document.review_status === 'revision_needed' ? 1 : 0),
            approved:
                counts.approved +
                (document.review_status === 'approved' ? 1 : 0),
        }),
        { total: 0, revisionNeeded: 0, approved: 0 },
    );

export const filterStudentDocuments = (
    documents: StudentDocument[],
    filter: DocumentFilter,
): StudentDocument[] =>
    filter === 'all'
        ? documents
        : documents.filter((document) => document.review_status === filter);

export type DocumentReviewerComment = {
    versionId: string;
    versionNumber: number;
    note: string;
    createdAt: string | null;
};

export const getReviewerComments = (
    document: StudentDocument,
): DocumentReviewerComment[] =>
    getDocumentVersions(document)
        .map((version) => ({
            version,
            note: version.reviewer_note?.trim() ?? '',
        }))
        .filter(({ note }) => note.length > 0)
        .map(({ version, note }) => ({
            versionId: version.id,
            versionNumber: version.version_number,
            note,
            createdAt: version.created_at,
        }));

export const buildDocumentFooterNote = (document: StudentDocument): string => {
    if (document.review_status === 'approved') {
        // API belum menyimpan tanggal keputusan; pakai tanggal versi terakhir.
        const latest = getLatestVersion(document);
        const approvedDate = latest?.created_at
            ? formatDocumentDate(latest.created_at)
            : '—';

        return approvedDate === '—' ? 'Disetujui' : `Disetujui ${approvedDate}`;
    }

    if (document.review_status === 'revision_needed') {
        const commentCount = getReviewerComments(document).length;

        return commentCount > 0
            ? `${commentCount} komentar dosen`
            : 'Perlu ditindaklanjuti';
    }

    return 'Menunggu review';
};

export const buildDocumentsHeaderLabel = (
    documents: StudentDocument[],
): string => {
    const { total, revisionNeeded } = getDocumentCounts(documents);

    if (total === 0) {
        return 'Belum ada dokumen';
    }

    if (revisionNeeded > 0) {
        return `${total} dokumen · ${revisionNeeded} perlu revisi`;
    }

    return `${total} dokumen`;
};

export const canUploadNewVersion = (
    document: StudentDocument | null | undefined,
): boolean => document?.review_status === 'revision_needed';

export const getUploadBlockedReason = (
    document: StudentDocument | null | undefined,
): string | null => {
    if (!document || document.review_status === 'revision_needed') {
        return null;
    }

    switch (document.review_status) {
        case 'approved':
            return 'Dokumen sudah disetujui sehingga tidak dapat diunggah ulang.';
        case 'submitted':
            return 'Dokumen sedang menunggu verifikasi dosen.';
        case 'under_review':
            return 'Dokumen sedang ditinjau dosen.';
        default:
            return 'Dokumen belum dapat diunggah ulang.';
    }
};

export const getNextVersionNumber = (
    document: StudentDocument | null | undefined,
): number => {
    if (!document) {
        return 1;
    }

    const highestVersion = Math.max(
        document.latest_version_number,
        ...getDocumentVersions(document).map(
            (version) => version.version_number,
        ),
    );

    return highestVersion + 1;
};

export const findDocumentForStage = (
    documents: StudentDocument[],
    supervisionId: string,
    stage: DocumentStage,
): StudentDocument | null =>
    documents.find(
        (document) =>
            document.supervision_id === supervisionId &&
            document.stage === stage,
    ) ?? null;

export type DocumentFileKind = 'PDF' | 'DOCX';

export const getDocumentFileKind = (
    fileName: string | null | undefined,
): DocumentFileKind => {
    const extension = fileName?.split('.').pop()?.toLowerCase();

    return extension === 'docx' ? 'DOCX' : 'PDF';
};

const DOCUMENT_MIME_BY_EXTENSION: Record<string, readonly string[]> = {
    pdf: ['application/pdf'],
    docx: [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
    ],
};

export const validateDocumentFile = (file: File | null): string | null => {
    if (!file) {
        return 'Pilih berkas PDF atau DOCX terlebih dahulu.';
    }

    const allowedExtensions: readonly string[] =
        FILE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS;
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const hasAllowedExtension = allowedExtensions.includes(extension);
    const allowedMimeTypes = DOCUMENT_MIME_BY_EXTENSION[extension] ?? [];
    const hasAllowedMime =
        file.type === '' || allowedMimeTypes.includes(file.type);

    if (!hasAllowedExtension || !hasAllowedMime) {
        return 'Berkas harus berupa PDF atau DOCX.';
    }

    if (file.size <= 0) {
        return 'Berkas kosong atau rusak.';
    }

    if (file.size > FILE_UPLOAD_CONFIG.MAX_FILE_SIZE) {
        return `Ukuran berkas melebihi batas ${FILE_UPLOAD_CONFIG.MAX_FILE_SIZE_MB} MB.`;
    }

    return null;
};

export const buildUploadVersionInfo = (
    versionNumber: number,
    file: Pick<File, 'size' | 'name'> | null,
): string => {
    const parts = [`Versi ${versionNumber}`];

    if (file) {
        parts.push(formatDocumentSize(file.size));
    }

    parts.push(file ? getDocumentFileKind(file.name) : 'PDF atau DOCX');

    return parts.join(' · ');
};

export const getInitials = (name: string): string => {
    const tokens = name.trim().split(/\s+/).filter(Boolean);
    const meaningful = tokens.filter((token) => !token.endsWith('.'));
    const source = meaningful.length > 0 ? meaningful : tokens;

    return (
        source
            .slice(0, 2)
            .map((token) => token[0]?.toUpperCase() ?? '')
            .join('') || 'M'
    );
};

export type DocumentStageOption = {
    value: DocumentStage;
    label: string;
    disabled: boolean;
    hint: string | null;
    existingDocument: StudentDocument | null;
};

export const buildStageOptions = (
    documents: StudentDocument[],
    supervisionId: string,
): DocumentStageOption[] =>
    DOCUMENT_STAGE_ORDER.map((value) => {
        const existingDocument = supervisionId
            ? findDocumentForStage(documents, supervisionId, value)
            : null;

        if (!existingDocument) {
            return {
                value,
                label: DOCUMENT_STAGE_LABELS[value],
                disabled: false,
                hint: null,
                existingDocument: null,
            };
        }

        const uploadable = canUploadNewVersion(existingDocument);

        return {
            value,
            label: DOCUMENT_STAGE_LABELS[value],
            disabled: !uploadable,
            hint: DOCUMENT_STATUS_CHIPS[existingDocument.review_status].label,
            existingDocument,
        };
    });
