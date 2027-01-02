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
import type {
    DocumentReviewDecision,
    DocumentReviewStatus,
} from '@/shared/constants/enums';
import type { DocumentSummary, DocumentVersion } from '@/shared/types/api';
import {
    useLecturerDocumentsPage,
    useReviewLecturerDocument,
} from '../hooks/use-lecturer-portal';
import { downloadLecturerDocument } from '../services/lecturer-document-service';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

type DocumentCategory = 'semua' | 'proposal' | 'bab' | 'instrumen';

type DocumentRow = {
    document: DocumentSummary;
    version: DocumentVersion | undefined;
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

const latestVersion = (document: DocumentSummary) =>
    document.versions?.reduce<DocumentVersion | undefined>(
        (latest, version) =>
            !latest || version.version_number > latest.version_number
                ? version
                : latest,
        undefined,
    );

const getCategory = (document: DocumentSummary): DocumentCategory => {
    if (document.stage === 'proposal') {
        return 'proposal';
    }

    if (/instrumen|validasi/i.test(document.title)) {
        return 'instrumen';
    }

    return 'bab';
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
    onReturn,
}: {
    teamSlug: string;
    documentCount: number;
    visibleCount: number;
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
                Berkas PDF sudah masuk ke folder Unduhan perangkatmu. Gunakan
                tombol di bawah untuk kembali meninjau dokumen mahasiswa.
            </p>
            <dl className="mt-4 grid gap-3 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] p-4 sm:grid-cols-[170px_minmax(0,1fr)]">
                <dt className="text-xs leading-4 text-[#5A6A80]">Format</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    PDF
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Sumber</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    Dokumen bimbingan & lampiran catatan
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
    const [search, setSearch] = useState('');
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const [selectedDocument, setSelectedDocument] =
        useState<DocumentRow | null>(null);
    const [reviewerNote, setReviewerNote] = useState('');
    const [reviewError, setReviewError] = useState<string | null>(null);
    const [downloadError, setDownloadError] = useState<string | null>(null);
    const [downloadedDocument, setDownloadedDocument] =
        useState<DocumentRow | null>(null);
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

        return {
            document,
            version: latestVersion(document),
            studentName: student?.name ?? 'Mahasiswa bimbingan',
            identityNumber: student?.identity_number ?? null,
        };
    });
    const pendingCount = data.documents.filter((document) =>
        ['submitted', 'under_review'].includes(document.review_status),
    ).length;
    const normalizedSearch = search.trim().toLocaleLowerCase('id-ID');
    const filteredDocuments = documents.filter((row) => {
        const categoryMatches =
            category === 'semua' || getCategory(row.document) === category;
        const searchMatches =
            normalizedSearch.length === 0 ||
            `${row.document.title} ${row.studentName} ${row.identityNumber ?? ''}`
                .toLocaleLowerCase('id-ID')
                .includes(normalizedSearch);

        return categoryMatches && searchMatches;
    });
    const visibleDocuments = filteredDocuments.slice(0, visibleCount);

    const openReview = (row: DocumentRow) => {
        reviewMutation.reset();
        setSelectedDocument(row);
        setReviewerNote(row.version?.reviewer_note ?? '');
        setReviewError(null);
    };

    const submitReview = async (decision: DocumentReviewDecision) => {
        if (!selectedDocument) {
            return;
        }

        const trimmedNote = reviewerNote.trim();
        if (decision === 'revision_needed' && !trimmedNote) {
            setReviewError('Umpan balik wajib diisi untuk meminta revisi.');
            return;
        }

        setReviewError(null);
        try {
            await reviewMutation.mutateAsync({
                documentId: selectedDocument.document.id,
                decision,
                reviewerNote: trimmedNote || undefined,
            });
            setSelectedDocument(null);
        } catch {
            setReviewError(
                'Gagal menyimpan keputusan. Periksa koneksi lalu coba lagi.',
            );
        }
    };

    const startDownload = async (row: DocumentRow) => {
        if (!row.version) {
            setDownloadError('Versi dokumen belum tersedia untuk diunduh.');
            return;
        }

        setDownloadError(null);
        try {
            const blob = await downloadLecturerDocument(row.version.id);
            triggerBrowserDownload(blob, row.version.original_filename);
            setDownloadedDocument(row);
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
            {downloadedDocument ? (
                <DocumentDownloadResult
                    teamSlug={teamSlug}
                    documentCount={data.documents.length}
                    visibleCount={visibleDocuments.length}
                    onReturn={() => setDownloadedDocument(null)}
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
                                className="w-full min-w-[980px] border-collapse text-left"
                            >
                                <thead className="bg-[#F0F4FA]">
                                    <tr className="text-xs leading-4 font-semibold tracking-[0.002em] text-[#5A6A80]">
                                        <th className="px-6 py-3">DOKUMEN</th>
                                        <th className="px-5 py-3">MAHASISWA</th>
                                        <th className="px-5 py-3">VERSI</th>
                                        <th className="px-5 py-3">DIUNGGAH</th>
                                        <th className="px-5 py-3">STATUS</th>
                                        <th className="px-5 py-3">
                                            <span className="sr-only">
                                                Aksi
                                            </span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {visibleDocuments.map((row) => {
                                        const approved =
                                            row.document.review_status ===
                                            'approved';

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
                                                                PDF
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
                                                <td className="px-5 py-4 text-right">
                                                    {approved ? (
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                !row.version
                                                            }
                                                            onClick={() =>
                                                                void startDownload(
                                                                    row,
                                                                )
                                                            }
                                                            className="text-sm leading-5 font-semibold text-[#174D94] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                                                        >
                                                            Unduh
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openReview(row)
                                                            }
                                                            className="text-sm leading-5 font-semibold text-[#174D94] hover:underline"
                                                        >
                                                            Tinjau
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                    {visibleDocuments.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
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
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Tinjau dokumen</DialogTitle>
                        <DialogDescription>
                            Periksa dokumen dan berikan keputusan untuk
                            mahasiswa.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedDocument ? (
                        <div className="flex flex-col gap-4">
                            <div className="rounded-xl bg-[#F5F7FA] p-4">
                                <p className="text-sm font-semibold text-navy-900">
                                    {selectedDocument.document.title}
                                </p>
                                <p className="mt-1 text-xs text-[#5A6A80]">
                                    {selectedDocument.studentName}
                                    {selectedDocument.identityNumber
                                        ? ` · NIM ${selectedDocument.identityNumber}`
                                        : ''}
                                </p>
                                {selectedDocument.version?.original_filename ? (
                                    <p className="mt-2 text-xs text-[#5A6A80]">
                                        {
                                            selectedDocument.version
                                                .original_filename
                                        }
                                    </p>
                                ) : null}
                            </div>
                            <label className="flex flex-col gap-1.5 text-sm font-semibold text-navy-900">
                                Umpan balik untuk mahasiswa
                                <textarea
                                    value={reviewerNote}
                                    onChange={(event) => {
                                        setReviewerNote(event.target.value);
                                        setReviewError(null);
                                    }}
                                    rows={4}
                                    maxLength={5000}
                                    placeholder="Tuliskan catatan atau arahan revisi..."
                                    className="w-full resize-y rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 font-normal text-[#101B2D] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                />
                            </label>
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
                        <button
                            type="button"
                            disabled={reviewMutation.isPending}
                            onClick={() => void submitReview('revision_needed')}
                            className="inline-flex h-11 items-center justify-center rounded-full border border-[#DCE3EC] bg-white px-5 text-sm leading-5 font-semibold text-navy-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            Minta revisi
                        </button>
                        <button
                            type="button"
                            disabled={reviewMutation.isPending}
                            onClick={() => void submitReview('approved')}
                            className="inline-flex h-11 items-center justify-center rounded-full bg-gold-500 px-5 text-sm leading-5 font-semibold text-navy-900 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            Setujui dokumen
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </LecturerShell>
    );
};
