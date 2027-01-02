import { Link } from '@inertiajs/react';
import { useState } from 'react';
import {
    Check,
    Clock3,
    Download,
    FileText,
    RotateCcw,
    Search,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import { ANNOTATED_PDF_UPLOAD_CONFIG } from '@/shared/constants/api';
import type {
    DocumentReviewDecision,
    DocumentReviewStatus,
    DocumentStage,
} from '@/shared/constants/enums';
import type { DocumentSummary, DocumentVersion } from '@/shared/types/api';
import { AppError } from '@/shared/types/errors';
import {
    useLecturerDocumentsPage,
    useReviewLecturerDocument,
} from '../hooks/use-lecturer-portal';
import { downloadLecturerDocument } from '../services/lecturer-document-service';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

type DocumentCategory = 'semua' | 'proposal' | 'bab' | 'instrumen';
type StatusFilter = 'semua' | 'menunggu' | 'revision_needed' | 'approved';

type DocumentRow = {
    document: DocumentSummary;
    version: DocumentVersion | undefined;
    versions: DocumentVersion[];
    studentName: string;
    identityNumber: string | null;
};

const PAGE_SIZE = 7;

const FILTERS: { key: DocumentCategory; label: string }[] = [
    { key: 'semua', label: 'Semua' },
    { key: 'proposal', label: 'Proposal' },
    { key: 'bab', label: 'Bab' },
    { key: 'instrumen', label: 'Instrumen' },
];

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
    { key: 'semua', label: 'Semua status' },
    { key: 'menunggu', label: 'Menunggu' },
    { key: 'revision_needed', label: 'Perlu Revisi' },
    { key: 'approved', label: 'Disetujui' },
];

const STAGE_LABELS: Record<DocumentStage, string> = {
    proposal: 'Proposal',
    bab_1: 'BAB 1',
    bab_2: 'BAB 2',
    bab_3: 'BAB 3',
    bab_4: 'BAB 4',
    bab_5: 'BAB 5',
    full_draft: 'Draf lengkap',
    revisi_sidang: 'Revisi sidang',
};

const STATUS_COPY: Record<
    DocumentReviewStatus,
    { label: string; className: string; icon: typeof Check }
> = {
    submitted: {
        label: 'Menunggu',
        className: 'bg-navy-100 text-navy-800',
        icon: Clock3,
    },
    under_review: {
        label: 'Sedang ditinjau',
        className: 'bg-navy-100 text-navy-800',
        icon: Clock3,
    },
    revision_needed: {
        label: 'Perlu Revisi',
        className: 'bg-[#FFF3D6] text-[#8A5200]',
        icon: RotateCcw,
    },
    approved: {
        label: 'Disetujui',
        className: 'bg-[#E5F4EC] text-[#137444]',
        icon: Check,
    },
};

const DECISION_SUCCESS_MESSAGES: Record<
    DocumentReviewDecision,
    (title: string) => string
> = {
    under_review: (title) => `Dokumen "${title}" ditandai sedang ditinjau.`,
    revision_needed: (title) =>
        `Permintaan revisi dikirim untuk dokumen "${title}".`,
    approved: (title) => `Dokumen "${title}" telah disetujui.`,
};

const todayLabel = () =>
    new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    })
        .format(new Date())
        .toLocaleUpperCase('id-ID');

const sortVersionsDesc = (document: DocumentSummary): DocumentVersion[] =>
    [...(document.versions ?? [])].sort(
        (a, b) => b.version_number - a.version_number,
    );

const getFileKind = (filename?: string | null): 'PDF' | 'DOCX' =>
    filename?.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF';

const getCategory = (document: DocumentSummary): DocumentCategory => {
    if (document.stage === 'proposal') {
        return 'proposal';
    }

    if (/instrumen|validasi/i.test(document.title)) {
        return 'instrumen';
    }

    return 'bab';
};

const isPendingReview = (status: DocumentReviewStatus): boolean =>
    status === 'submitted' || status === 'under_review';

const matchesStatusFilter = (
    status: DocumentReviewStatus,
    filter: StatusFilter,
): boolean => {
    if (filter === 'semua') {
        return true;
    }

    if (filter === 'menunggu') {
        return isPendingReview(status);
    }

    return status === filter;
};

const validateAnnotatedPdf = (file: File | null): string | null => {
    if (!file) {
        return null;
    }

    const isPdf =
        file.name.toLowerCase().endsWith('.pdf') &&
        (file.type === '' || file.type === 'application/pdf');
    if (!isPdf) {
        return 'Berkas anotasi harus berupa PDF.';
    }

    if (file.size <= 0) {
        return 'Berkas anotasi kosong atau rusak.';
    }

    if (file.size > ANNOTATED_PDF_UPLOAD_CONFIG.MAX_FILE_SIZE) {
        return `Ukuran berkas anotasi maksimal ${ANNOTATED_PDF_UPLOAD_CONFIG.MAX_FILE_SIZE_MB} MB.`;
    }

    return null;
};

const resolveReviewErrorMessage = (error: unknown): string => {
    if (error instanceof AppError) {
        if (error.code === 'DOCUMENT_REVISION_REQUIRED') {
            return 'Umpan balik wajib diisi untuk meminta revisi.';
        }
        if (error.code === 'DOCUMENT_APPROVED_LOCKED') {
            return 'Dokumen sudah disetujui dan tidak dapat diubah.';
        }
        if (error.message) {
            return error.message;
        }
    }

    return 'Gagal menyimpan keputusan. Periksa koneksi lalu coba lagi.';
};

const formatFileSize = (bytes: number) => {
    const megabyte = 1024 * 1024;
    const value = bytes >= megabyte ? bytes / megabyte : bytes / 1024;
    const unit = bytes >= megabyte ? 'MB' : 'KB';

    return `${new Intl.NumberFormat('id-ID', {
        maximumFractionDigits: 1,
    }).format(value)} ${unit}`;
};

const formatDocumentDate = (value?: string | null) =>
    value
        ? new Intl.DateTimeFormat('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              timeZone: 'Asia/Jakarta',
          }).format(new Date(value))
        : '—';

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat dokumen bimbingan"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8"
    >
        <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-44 bg-navy-050" />
            <Skeleton className="h-8 w-64 bg-navy-050" />
            <Skeleton className="h-5 w-72 max-w-full bg-navy-050" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl bg-navy-050" />
        <Skeleton className="h-[480px] w-full rounded-2xl bg-navy-050" />
    </main>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
        >
            <h2 className="type-heading-h3 text-navy-900">
                Gagal memuat dokumen
            </h2>
            <p className="text-sm leading-5 text-[#5A6A80]">
                Periksa koneksi lalu coba lagi.
            </p>
            <button
                type="button"
                onClick={onRetry}
                className="mt-1 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
            >
                Coba lagi
            </button>
        </section>
    </main>
);

const StatusPill = ({ status }: { status: DocumentReviewStatus }) => {
    const item = STATUS_COPY[status];
    const Icon = item.icon;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-medium whitespace-nowrap ${item.className}`}
        >
            <Icon aria-hidden="true" className="size-3.5" />
            {item.label}
        </span>
    );
};

const DocumentDownloadResult = ({
    teamSlug,
    documentCount,
    visibleCount,
    filename,
    format,
    onReturn,
}: {
    teamSlug: string;
    documentCount: number;
    visibleCount: number;
    filename: string;
    format: 'PDF' | 'DOCX';
    onReturn: () => void;
}) => (
    <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <header className="flex flex-col gap-1">
            <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                DOKUMEN BIMBINGAN
            </p>
            <h1 className="type-heading-h1 text-navy-900">Dokumen bimbingan</h1>
            <p className="text-sm leading-5 text-[#46566B]">
                {documentCount} berkas · {visibleCount} ditampilkan
            </p>
        </header>
        <section className="mx-auto flex w-full max-w-[760px] flex-col rounded-2xl border border-[#DCE3EC] bg-white p-6 sm:p-8">
            <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-[#EFF4FA] text-[#214B82]">
                <Download aria-hidden="true" className="size-8" />
            </span>
            <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                UNDUHAN SIAP
            </p>
            <h2 className="mt-3 text-2xl leading-8 font-bold text-[#101B2D] sm:text-[32px] sm:leading-10">
                Berkas siap diunduh
            </h2>
            <p className="mt-4 text-base leading-6 text-[#46566B]">
                Berkas {filename} sudah masuk ke folder Unduhan perangkatmu.
                Gunakan tombol di bawah untuk kembali meninjau dokumen
                mahasiswa.
            </p>
            <dl className="mt-4 grid gap-3 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] p-4 sm:grid-cols-[170px_minmax(0,1fr)]">
                <dt className="text-xs leading-4 text-[#5A6A80]">Format</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {format}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">
                    Nama berkas
                </dt>
                <dd className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                    {filename}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">
                    Status unduhan
                </dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    Selesai
                </dd>
            </dl>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                    type="button"
                    onClick={onReturn}
                    className="inline-flex h-12 min-w-52 items-center justify-center rounded-full bg-navy-800 px-6 text-sm font-semibold text-white"
                >
                    Kembali ke Dokumen
                </button>
                <Link
                    href={`/${teamSlug}/lecturer/verification`}
                    className="inline-flex h-12 min-w-48 items-center justify-center rounded-full border border-[#BFCBDD] px-6 text-sm font-semibold text-navy-800"
                >
                    Buka Verifikasi
                </Link>
            </div>
        </section>
    </main>
);

const triggerBrowserDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const LecturerDocumentsPage = ({
    userName,
    department = null,
    teamSlug,
}: Props) => {
    const [category, setCategory] = useState<DocumentCategory>('semua');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('semua');
    const [search, setSearch] = useState('');
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const [selectedDocument, setSelectedDocument] =
        useState<DocumentRow | null>(null);
    const [reviewerNote, setReviewerNote] = useState('');
    const [annotatedFile, setAnnotatedFile] = useState<File | null>(null);
    const [reviewError, setReviewError] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);
    const [downloadError, setDownloadError] = useState<string | null>(null);
    const [downloadedVersion, setDownloadedVersion] =
        useState<DocumentVersion | null>(null);
    const { data, isPending, isError, refetch } = useLecturerDocumentsPage();
    const reviewMutation = useReviewLecturerDocument();
    const initials = getLecturerInitials(userName);
    const roleLabel = getLecturerRoleLabel(department);

    if (isPending) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="dokumen"
            >
                <LoadingState />
            </LecturerShell>
        );
    }

    if (isError || !data) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="dokumen"
            >
                <ErrorState onRetry={() => void refetch()} />
            </LecturerShell>
        );
    }

    const studentsBySupervision = new Map(
        data.students.map((item) => [item.supervision_id, item.student]),
    );
    const documents: DocumentRow[] = data.documents.map((document) => {
        const student = studentsBySupervision.get(document.supervision_id);
        const versions = sortVersionsDesc(document);

        return {
            document,
            version: versions[0],
            versions,
            studentName: student?.name ?? 'Mahasiswa bimbingan',
            identityNumber: student?.identity_number ?? null,
        };
    });
    const pendingCount = data.documents.filter((document) =>
        isPendingReview(document.review_status),
    ).length;
    const normalizedSearch = search.trim().toLocaleLowerCase('id-ID');
    const filteredDocuments = documents.filter((row) => {
        const categoryMatches =
            category === 'semua' || getCategory(row.document) === category;
        const statusMatches = matchesStatusFilter(
            row.document.review_status,
            statusFilter,
        );
        const searchMatches =
            normalizedSearch.length === 0 ||
            `${row.document.title} ${row.studentName} ${row.identityNumber ?? ''} ${row.version?.reviewer_note ?? ''}`
                .toLocaleLowerCase('id-ID')
                .includes(normalizedSearch);

        return categoryMatches && statusMatches && searchMatches;
    });
    const visibleDocuments = filteredDocuments.slice(0, visibleCount);
    const canReviewSelected = selectedDocument
        ? isPendingReview(selectedDocument.document.review_status)
        : false;
    const selectedStageLabel = selectedDocument
        ? (STAGE_LABELS[selectedDocument.document.stage] ??
          selectedDocument.document.stage)
        : '';

    const openReview = (row: DocumentRow) => {
        reviewMutation.reset();
        setSelectedDocument(row);
        setReviewerNote(row.version?.reviewer_note ?? '');
        setAnnotatedFile(null);
        setReviewError(null);
    };

    const submitReview = async (decision: DocumentReviewDecision) => {
        if (!selectedDocument || !canReviewSelected) {
            return;
        }

        const trimmedNote = reviewerNote.trim();
        if (decision === 'revision_needed' && !trimmedNote) {
            setReviewError('Umpan balik wajib diisi untuk meminta revisi.');
            return;
        }

        const fileError = validateAnnotatedPdf(annotatedFile);
        if (fileError) {
            setReviewError(fileError);
            return;
        }

        setReviewError(null);
        setStatusMessage(null);
        try {
            const updated = await reviewMutation.mutateAsync({
                documentId: selectedDocument.document.id,
                decision,
                reviewerNote: trimmedNote || undefined,
                annotatedFile,
            });
            setStatusMessage(
                DECISION_SUCCESS_MESSAGES[decision](updated.title),
            );
            setAnnotatedFile(null);
            setSelectedDocument(null);
        } catch (error) {
            setReviewError(resolveReviewErrorMessage(error));
        }
    };

    const startDownload = async (
        version: DocumentVersion | undefined,
        variant: 'original' | 'annotated' = 'original',
    ) => {
        if (!version) {
            setDownloadError('Versi dokumen belum tersedia untuk diunduh.');
            return;
        }

        setDownloadError(null);
        try {
            const blob = await downloadLecturerDocument(version.id, variant);
            const filename =
                variant === 'annotated'
                    ? `anotasi-${version.original_filename.replace(/\.[^.]+$/, '')}.pdf`
                    : version.original_filename;
            triggerBrowserDownload(blob, filename);
            setSelectedDocument(null);
            setDownloadedVersion(
                variant === 'annotated'
                    ? { ...version, original_filename: filename }
                    : version,
            );
        } catch {
            setDownloadError(
                'Gagal mengunduh dokumen. Periksa koneksi lalu coba lagi.',
            );
        }
    };

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="dokumen"
        >
            {downloadedVersion ? (
                <DocumentDownloadResult
                    teamSlug={teamSlug}
                    documentCount={data.documents.length}
                    visibleCount={visibleDocuments.length}
                    filename={downloadedVersion.original_filename}
                    format={getFileKind(downloadedVersion.original_filename)}
                    onReturn={() => setDownloadedVersion(null)}
                />
            ) : (
                <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                    <header className="flex flex-col gap-1">
                        <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                            {todayLabel()}
                        </p>
                        <h1 className="type-heading-h1 text-navy-900">
                            Dokumen bimbingan
                        </h1>
                        <p className="text-sm leading-5 text-[#46566B]">
                            {data.documents.length} berkas · {pendingCount}{' '}
                            menunggu ditinjau
                        </p>
                    </header>

                    <div className="flex flex-col gap-3">
                        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                            <label className="relative block w-full shrink-0 xl:max-w-[340px]">
                                <Search
                                    aria-hidden="true"
                                    className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#5A6A80]"
                                />
                                <span className="sr-only">
                                    Cari dokumen atau mahasiswa
                                </span>
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(event) => {
                                        setSearch(event.target.value);
                                        setVisibleCount(PAGE_SIZE);
                                    }}
                                    placeholder="Cari dokumen atau mahasiswa"
                                    className="h-12 w-full rounded-xl border border-[#DCE3EC] bg-white pr-4 pl-10 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                />
                            </label>
                            <div
                                role="tablist"
                                aria-label="Kategori dokumen"
                                className="flex min-w-0 flex-wrap items-center gap-1"
                            >
                                {FILTERS.map((item) => {
                                    const selected = category === item.key;

                                    return (
                                        <button
                                            key={item.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={selected}
                                            onClick={() => {
                                                setCategory(item.key);
                                                setVisibleCount(PAGE_SIZE);
                                            }}
                                            className={`relative inline-flex min-h-10 items-center px-3 text-sm leading-5 ${
                                                selected
                                                    ? 'font-semibold text-navy-900 after:absolute after:right-3 after:bottom-0 after:left-3 after:h-0.5 after:rounded-full after:bg-gold-500'
                                                    : 'font-normal text-[#5A6A80] hover:text-navy-900'
                                            }`}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div
                            role="tablist"
                            aria-label="Filter status review"
                            className="flex flex-wrap items-center gap-2"
                        >
                            {STATUS_FILTERS.map((item) => {
                                const selected = statusFilter === item.key;

                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={selected}
                                        onClick={() => {
                                            setStatusFilter(item.key);
                                            setVisibleCount(PAGE_SIZE);
                                        }}
                                        className={`inline-flex min-h-9 items-center rounded-full border px-3.5 text-xs leading-4 font-semibold transition-colors ${
                                            selected
                                                ? 'border-navy-800 bg-navy-800 text-white'
                                                : 'border-[#DCE3EC] bg-white text-[#46566B] hover:border-navy-700 hover:text-navy-900'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {statusMessage ? (
                        <p
                            role="status"
                            className="rounded-xl border border-[#B8E3CA] bg-[#F0FAF4] px-4 py-3 text-sm leading-5 font-medium text-[#1E7A4C]"
                        >
                            {statusMessage}
                        </p>
                    ) : null}

                    {downloadError ? (
                        <p
                            role="alert"
                            className="rounded-xl border border-[#F3C4C0] bg-[#FDF3F2] px-4 py-3 text-sm leading-5 font-medium text-[#B42318]"
                        >
                            {downloadError}
                        </p>
                    ) : null}

                    <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
                        <div className="overflow-x-auto">
                            <table
                                aria-label="Daftar dokumen bimbingan"
                                className="w-full min-w-[1040px] border-collapse text-left"
                            >
                                <thead className="bg-[#F0F4FA]">
                                    <tr className="text-xs leading-4 font-semibold tracking-[0.002em] text-[#5A6A80]">
                                        <th className="px-6 py-3">DOKUMEN</th>
                                        <th className="px-5 py-3">MAHASISWA</th>
                                        <th className="px-5 py-3">VERSI</th>
                                        <th className="px-5 py-3">DIUNGGAH</th>
                                        <th className="px-5 py-3">STATUS</th>
                                        <th className="px-5 py-3">
                                            UMPAN BALIK
                                        </th>
                                        <th className="px-5 py-3">
                                            <span className="sr-only">
                                                Aksi
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visibleDocuments.map((row) => {
                                        const reviewable = isPendingReview(
                                            row.document.review_status,
                                        );
                                        const approved =
                                            row.document.review_status ===
                                            'approved';
                                        const feedback =
                                            row.version?.reviewer_note?.trim() ??
                                            '';
                                        const fileKind = getFileKind(
                                            row.version?.original_filename,
                                        );
                                        const stageLabel =
                                            STAGE_LABELS[row.document.stage] ??
                                            row.document.stage;

                                        return (
                                            <tr
                                                key={row.document.id}
                                                className="border-t border-[#DCE3EC] text-sm leading-5 text-[#101B2D]"
                                            >
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#F0F4FA] text-[#214B82]">
                                                            <FileText
                                                                aria-hidden="true"
                                                                className="size-4"
                                                            />
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="font-semibold">
                                                                {
                                                                    row.document
                                                                        .title
                                                                }
                                                            </p>
                                                            <p className="text-xs leading-4 text-[#5A6A80]">
                                                                {stageLabel} ·{' '}
                                                                {fileKind}
                                                                {row.version
                                                                    ? ` · ${formatFileSize(row.version.file_size_bytes)}`
                                                                    : ''}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-4">
                                                    <p>{row.studentName}</p>
                                                    {row.identityNumber ? (
                                                        <p className="text-xs leading-4 text-[#5A6A80]">
                                                            NIM{' '}
                                                            {row.identityNumber}
                                                        </p>
                                                    ) : null}
                                                </td>
                                                <td className="px-5 py-4 font-semibold">
                                                    v
                                                    {
                                                        row.document
                                                            .latest_version_number
                                                    }
                                                </td>
                                                <td className="px-5 py-4 text-xs leading-4 text-[#5A6A80]">
                                                    {formatDocumentDate(
                                                        row.version?.created_at,
                                                    )}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <StatusPill
                                                        status={
                                                            row.document
                                                                .review_status
                                                        }
                                                    />
                                                </td>
                                                <td className="max-w-[240px] px-5 py-4 text-xs leading-4 text-[#46566B]">
                                                    {feedback ? (
                                                        <p
                                                            className="line-clamp-2"
                                                            title={feedback}
                                                        >
                                                            {feedback}
                                                        </p>
                                                    ) : (
                                                        <span className="text-[#68788F]">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="px-5 py-4 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center justify-end gap-3">
                                                        {reviewable ? (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openReview(
                                                                        row,
                                                                    )
                                                                }
                                                                className="text-sm leading-5 font-semibold text-[#174D94] hover:underline"
                                                            >
                                                                Tinjau
                                                            </button>
                                                        ) : (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openReview(
                                                                        row,
                                                                    )
                                                                }
                                                                className="text-sm leading-5 font-semibold text-[#174D94] hover:underline"
                                                            >
                                                                Lihat
                                                            </button>
                                                        )}
                                                        {approved ? (
                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    !row.version
                                                                }
                                                                onClick={() =>
                                                                    void startDownload(
                                                                        row.version,
                                                                    )
                                                                }
                                                                className="text-sm leading-5 font-semibold text-[#174D94] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                                                            >
                                                                Unduh
                                                            </button>
                                                        ) : null}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {visibleDocuments.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="px-6 py-12 text-center text-sm text-[#5A6A80]"
                                            >
                                                Dokumen tidak ditemukan.
                                            </td>
                                        </tr>
                                    ) : null}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE3EC] px-6 py-3">
                            <p className="text-xs leading-4 text-[#5A6A80]">
                                Menampilkan {visibleDocuments.length} dari{' '}
                                {filteredDocuments.length} berkas
                            </p>
                            {visibleCount < filteredDocuments.length ? (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setVisibleCount(
                                            filteredDocuments.length,
                                        )
                                    }
                                    className="text-xs leading-4 font-semibold text-[#174D94] hover:underline"
                                >
                                    Muat semua
                                </button>
                            ) : null}
                        </div>
                    </div>
                </main>
            )}

            <Dialog
                open={selectedDocument !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setSelectedDocument(null);
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>
                            {canReviewSelected
                                ? 'Tinjau dokumen'
                                : 'Detail dokumen'}
                        </DialogTitle>
                        <DialogDescription>
                            {canReviewSelected
                                ? 'Periksa dokumen dan berikan keputusan untuk mahasiswa.'
                                : 'Ringkasan status, umpan balik, dan riwayat versi dokumen.'}
                        </DialogDescription>
                    </DialogHeader>
                    {selectedDocument ? (
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2 rounded-xl bg-[#F5F7FA] p-4">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div>
                                        <p className="text-sm font-semibold text-navy-900">
                                            {selectedDocument.document.title}
                                        </p>
                                        <p className="mt-1 text-xs text-[#5A6A80]">
                                            {selectedDocument.studentName}
                                            {selectedDocument.identityNumber
                                                ? ` · NIM ${selectedDocument.identityNumber}`
                                                : ''}{' '}
                                            · {selectedStageLabel}
                                        </p>
                                    </div>
                                    <StatusPill
                                        status={
                                            selectedDocument.document
                                                .review_status
                                        }
                                    />
                                </div>
                                {selectedDocument.version ? (
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE3EC] pt-2">
                                        <p className="text-xs text-[#5A6A80]">
                                            v
                                            {
                                                selectedDocument.version
                                                    .version_number
                                            }{' '}
                                            ·{' '}
                                            {
                                                selectedDocument.version
                                                    .original_filename
                                            }{' '}
                                            ·{' '}
                                            {getFileKind(
                                                selectedDocument.version
                                                    .original_filename,
                                            )}{' '}
                                            ·{' '}
                                            {formatFileSize(
                                                selectedDocument.version
                                                    .file_size_bytes,
                                            )}
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                void startDownload(
                                                    selectedDocument.version,
                                                )
                                            }
                                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#174D94] hover:underline"
                                        >
                                            <Download
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            Unduh berkas
                                        </button>
                                    </div>
                                ) : null}
                                {selectedDocument.version?.uploader_note ? (
                                    <div className="border-t border-[#DCE3EC] pt-2">
                                        <p className="text-xs font-semibold text-[#5A6A80]">
                                            Catatan mahasiswa
                                        </p>
                                        <p className="mt-1 text-sm leading-5 text-[#18263A]">
                                            {
                                                selectedDocument.version
                                                    .uploader_note
                                            }
                                        </p>
                                    </div>
                                ) : null}
                            </div>

                            {canReviewSelected ? (
                                <>
                                    <label className="flex flex-col gap-1.5 text-sm font-semibold text-navy-900">
                                        Umpan balik untuk mahasiswa
                                        <textarea
                                            value={reviewerNote}
                                            aria-invalid={
                                                reviewError !== null &&
                                                !reviewerNote.trim()
                                            }
                                            onChange={(event) => {
                                                setReviewerNote(
                                                    event.target.value,
                                                );
                                                setReviewError(null);
                                            }}
                                            rows={4}
                                            maxLength={5000}
                                            placeholder="Tuliskan catatan atau arahan revisi..."
                                            className="w-full resize-y rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 font-normal text-[#101B2D] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#46566B]">
                                        Berkas anotasi (opsional, PDF maks. 15
                                        MB)
                                        <input
                                            type="file"
                                            accept="application/pdf,.pdf"
                                            onChange={(event) => {
                                                const file =
                                                    event.target.files?.[0] ??
                                                    null;
                                                setAnnotatedFile(file);
                                                setReviewError(
                                                    validateAnnotatedPdf(file),
                                                );
                                            }}
                                            className="block w-full rounded-xl border border-[#DCE3EC] bg-white px-3 py-2 text-xs font-normal text-[#101B2D] file:mr-3 file:rounded-full file:border-0 file:bg-navy-050 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-navy-800"
                                        />
                                    </label>
                                </>
                            ) : (
                                <div className="flex flex-col gap-2 rounded-xl border border-[#DCE3EC] bg-white p-4">
                                    <p className="text-xs font-semibold text-[#5A6A80]">
                                        Umpan balik dosen
                                    </p>
                                    <p className="text-sm leading-5 text-[#18263A]">
                                        {selectedDocument.version?.reviewer_note?.trim() ||
                                            'Belum ada umpan balik tertulis.'}
                                    </p>
                                    {selectedDocument.document.review_status ===
                                    'revision_needed' ? (
                                        <p className="text-xs leading-4 text-[#8A5200]">
                                            Menunggu mahasiswa mengunggah versi
                                            baru sebelum dapat ditinjau ulang.
                                        </p>
                                    ) : (
                                        <p className="text-xs leading-4 text-[#137444]">
                                            Dokumen telah disetujui dan tidak
                                            dapat diubah lagi.
                                        </p>
                                    )}
                                </div>
                            )}

                            {selectedDocument.versions.length > 0 ? (
                                <section
                                    aria-label="Riwayat versi dokumen"
                                    className="flex flex-col gap-2"
                                >
                                    <h3 className="text-xs font-semibold tracking-[0.002em] text-[#5A6A80] uppercase">
                                        Riwayat versi
                                    </h3>
                                    <ul className="flex flex-col divide-y divide-[#DCE3EC] rounded-xl border border-[#DCE3EC] bg-white">
                                        {selectedDocument.versions.map(
                                            (version) => (
                                                <li
                                                    key={version.id}
                                                    className="flex flex-col gap-1 p-3 text-xs leading-4"
                                                >
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span className="font-semibold text-[#101B2D]">
                                                            v
                                                            {
                                                                version.version_number
                                                            }{' '}
                                                            ·{' '}
                                                            {
                                                                version.original_filename
                                                            }
                                                            {version.annotated
                                                                ? ' · Beranotasi'
                                                                : ''}
                                                        </span>
                                                        <span className="text-[#5A6A80]">
                                                            {formatDocumentDate(
                                                                version.created_at,
                                                            )}
                                                        </span>
                                                    </div>
                                                    {version.uploader_note ? (
                                                        <p className="text-[#46566B]">
                                                            Catatan mahasiswa:{' '}
                                                            {
                                                                version.uploader_note
                                                            }
                                                        </p>
                                                    ) : null}
                                                    {version.reviewer_note ? (
                                                        <p className="text-[#18263A]">
                                                            Umpan balik:{' '}
                                                            {
                                                                version.reviewer_note
                                                            }
                                                        </p>
                                                    ) : null}
                                                    {version.annotated ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                void startDownload(
                                                                    version,
                                                                    'annotated',
                                                                )
                                                            }
                                                            className="mt-1 inline-flex w-fit items-center gap-1 text-xs font-semibold text-[#174D94] hover:underline"
                                                        >
                                                            <Download
                                                                aria-hidden="true"
                                                                className="size-3"
                                                            />
                                                            Unduh anotasi
                                                        </button>
                                                    ) : null}
                                                </li>
                                            ),
                                        )}
                                    </ul>
                                </section>
                            ) : null}

                            {reviewError ? (
                                <p
                                    role="alert"
                                    className="rounded-xl border border-[#F3C4C0] bg-[#FDF3F2] px-3.5 py-3 text-sm leading-5 font-medium text-[#B42318]"
                                >
                                    {reviewError}
                                </p>
                            ) : null}
                        </div>
                    ) : null}
                    <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
                        {canReviewSelected ? (
                            <>
                                {selectedDocument?.document.review_status ===
                                'submitted' ? (
                                    <button
                                        type="button"
                                        disabled={reviewMutation.isPending}
                                        onClick={() =>
                                            void submitReview('under_review')
                                        }
                                        className="inline-flex h-11 items-center justify-center rounded-full border border-[#DCE3EC] bg-white px-5 text-sm leading-5 font-semibold text-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        Tandai ditinjau
                                    </button>
                                ) : null}
                                <button
                                    type="button"
                                    disabled={reviewMutation.isPending}
                                    onClick={() =>
                                        void submitReview('revision_needed')
                                    }
                                    className="inline-flex h-11 items-center justify-center rounded-full border border-[#DCE3EC] bg-white px-5 text-sm leading-5 font-semibold text-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    Minta revisi
                                </button>
                                <button
                                    type="button"
                                    disabled={reviewMutation.isPending}
                                    onClick={() =>
                                        void submitReview('approved')
                                    }
                                    className="inline-flex h-11 items-center justify-center rounded-full bg-gold-500 px-5 text-sm leading-5 font-semibold text-navy-900 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    Setujui dokumen
                                </button>
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setSelectedDocument(null)}
                                className="inline-flex h-11 items-center justify-center rounded-full border border-[#DCE3EC] bg-white px-5 text-sm leading-5 font-semibold text-navy-800"
                            >
                                Tutup
                            </button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </LecturerShell>
    );
};
