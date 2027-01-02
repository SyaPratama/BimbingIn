import { Head, Link, usePage } from '@inertiajs/react';
import { FileText, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import downloadIcon from '@/assets/student/documents/download.svg';
import previewDocIcon from '@/assets/student/documents/preview-doc.svg';
import { Skeleton } from '@/components/ui/skeleton';
import {
    DocumentStatusChip,
    PreviousVersionChip,
} from '@/domains/student/components/document-status-chip';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { StudentConfirmationView } from '@/domains/student/components/student-ui-primitives';
import {
    useStudentDocument,
    useStudentSupervisions,
} from '@/domains/student/hooks/use-student-portal';
import { fetchDocumentVersionBlob } from '@/domains/student/services/student-portal-service';
import type {
    StudentDocument,
    StudentDocumentVersion,
} from '@/domains/student/types';
import {
    formatDocumentDate,
    formatDocumentSize,
    getDocumentFileKind,
    getDocumentVersions,
    getInitials,
    getLatestVersion,
    getNextVersionNumber,
    getReviewerComments,
    getUploadBlockedReason,
} from '@/domains/student/utils/student-document-view';
import { documents as documentsRoute } from '@/routes/student';
import { upload as documentUploadRoute } from '@/routes/student/documents';
import {
    handleApiError,
    getUserFriendlyMessage,
} from '@/shared/utils/error-handler';
import { saveBlobAsFile } from '@/shared/utils/download-blob';

type Props = {
    documentId: string;
};

const DetailSkeleton = () => (
    <div
        aria-busy="true"
        aria-label="Memuat detail dokumen"
        className="flex flex-1 flex-col gap-3.5 px-4 pt-2 pb-4"
    >
        <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-7 w-36 rounded-full" />
            <Skeleton className="h-5 w-16" />
        </div>
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-[200px] w-full rounded-xl" />
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-[76px] w-full rounded-xl" />
        <Skeleton className="h-[76px] w-full rounded-xl" />
    </div>
);

export default function StudentDocumentDetail({ documentId }: Props) {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? '';
    const {
        data: document,
        isLoading,
        isError,
        refetch,
    } = useStudentDocument(documentId);
    const { data: supervisions = [] } = useStudentSupervisions();
    const [downloadingId, setDownloadingId] = useState<string | null>(null);
    const [downloadedVersion, setDownloadedVersion] =
        useState<StudentDocumentVersion | null>(null);

    const backHref = documentsRoute({ current_team: teamSlug }).url;

    const handleDownload = async (
        version: StudentDocumentVersion,
        variant: 'original' | 'annotated' = 'original',
    ) => {
        if (downloadingId) {
            return;
        }

        const key = `${version.id}:${variant}`;
        setDownloadingId(key);

        try {
            const blob = await fetchDocumentVersionBlob(version.id, variant);
            const filename =
                variant === 'annotated'
                    ? `anotasi-${version.original_filename}`
                    : version.original_filename;
            saveBlobAsFile(blob, filename);
            setDownloadedVersion(version);
        } catch (error) {
            toast.error(getUserFriendlyMessage(handleApiError(error)));
        } finally {
            setDownloadingId(null);
        }
    };

    if (isLoading) {
        return (
            <>
                <Head title="Detail dokumen" />
                <StudentSubpageFrame>
                    <StudentAppBar title="Detail dokumen" backHref={backHref} />
                    <DetailSkeleton />
                </StudentSubpageFrame>
            </>
        );
    }

    if (isError || !document) {
        return (
            <>
                <Head title="Detail dokumen" />
                <StudentSubpageFrame>
                    <StudentAppBar title="Detail dokumen" backHref={backHref} />
                    <main className="flex flex-1 flex-col items-center gap-2 px-4 pt-6 text-center">
                        <div
                            role="alert"
                            className="flex w-full flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat detail dokumen
                            </h2>
                            <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                Periksa koneksi internet lalu coba lagi.
                            </p>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex items-center justify-center rounded-full bg-navy-800 px-6 py-3 text-sm leading-5 font-semibold text-white transition-colors hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
                            >
                                Coba lagi
                            </button>
                        </div>
                    </main>
                </StudentSubpageFrame>
            </>
        );
    }

    const latest = getLatestVersion(document);
    const versions = getDocumentVersions(document);
    const comments = getReviewerComments(document);
    const latestVersionNumber =
        latest?.version_number ?? document.latest_version_number;
    const nextVersionNumber = getNextVersionNumber(document);
    const uploadBlockedReason = getUploadBlockedReason(document);
    const uploadHref = documentUploadRoute(
        { current_team: teamSlug },
        { query: { documentId: document.id } },
    ).url;
    const supervision = supervisions.find(
        (item) => item.id === document.supervision_id,
    );
    const lecturerName = supervision?.lecturer.name ?? 'Dosen Pembimbing';
    const lecturerInitials = getInitials(lecturerName);
    const metaLabel = buildDocumentMeta(document, latest);
    const previewLabel = latest
        ? `Pratinjau ${getDocumentFileKind(latest.original_filename)}`
        : 'Pratinjau dokumen';

    if (downloadedVersion) {
        return (
            <>
                <Head title="Berkas siap diunduh" />
                <StudentSubpageFrame>
                    <StudentAppBar
                        title="Berkas siap diunduh"
                        backHref={backHref}
                    />
                    <StudentConfirmationView
                        tone="success"
                        title="Berkas siap diunduh"
                        description={`${downloadedVersion.original_filename} tersimpan di folder Unduhan perangkatmu.`}
                        rows={[
                            {
                                icon: (
                                    <FileText
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label: 'Rincian berkas',
                                value: `${document.title} · Versi ${downloadedVersion.version_number} · ${formatDocumentSize(downloadedVersion.file_size_bytes)}`,
                            },
                        ]}
                        primaryAction={{
                            label: 'Kembali ke dokumen',
                            onClick: () => setDownloadedVersion(null),
                        }}
                        secondaryAction={{
                            label: 'Lihat semua dokumen',
                            href: backHref,
                        }}
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    return (
        <>
            <Head title={document.title} />
            <StudentSubpageFrame>
                <StudentAppBar title={document.title} backHref={backHref} />

                <main className="flex flex-1 flex-col gap-3.5 px-4 pt-2 pb-4">
                    <section
                        aria-label="Ringkasan dokumen"
                        className="flex flex-col gap-1.5"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <DocumentStatusChip
                                status={document.review_status}
                            />
                            <span className="shrink-0 text-sm leading-5 font-semibold text-navy-900">
                                Versi {latestVersionNumber}
                            </span>
                        </div>
                        <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                            {metaLabel}
                        </p>
                    </section>

                    <section
                        aria-label="Pratinjau berkas"
                        className="flex h-[200px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed border-border-strong bg-navy-050 px-4 text-center"
                    >
                        <img
                            src={previewDocIcon}
                            alt=""
                            aria-hidden="true"
                            className="size-7"
                            draggable={false}
                        />
                        <p className="text-sm leading-5 font-semibold text-navy-800">
                            {previewLabel}
                        </p>
                        <p className="max-w-full truncate text-xs leading-4 font-medium text-[#5A6A80]">
                            {latest?.original_filename ??
                                'Berkas belum tersedia'}
                        </p>
                    </section>

                    <section
                        aria-labelledby="document-versions-heading"
                        className="flex flex-col gap-2.5"
                    >
                        <h2
                            id="document-versions-heading"
                            className="font-display text-[17px] leading-6 font-semibold text-navy-900"
                        >
                            Versi dokumen
                        </h2>
                        {versions.length === 0 ? (
                            <div className="rounded-xl border border-[#DCE3EC] bg-white px-3 py-3.5 text-xs leading-4 font-medium text-[#5A6A80]">
                                Belum ada versi berkas untuk dokumen ini.
                            </div>
                        ) : (
                            <ul className="flex flex-col gap-2.5">
                                {versions.map((version) => {
                                    const isLatest = version.id === latest?.id;
                                    const isDownloading =
                                        downloadingId ===
                                        `${version.id}:original`;
                                    const isDownloadingAnnotated =
                                        downloadingId ===
                                        `${version.id}:annotated`;
                                    const versionMeta =
                                        buildVersionMeta(version);

                                    return (
                                        <li
                                            key={version.id}
                                            className="flex flex-col gap-2 rounded-xl border border-[#DCE3EC] bg-white px-3 py-2.5"
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <span className="w-7 shrink-0 text-sm leading-5 font-semibold text-navy-900">
                                                    v{version.version_number}
                                                </span>
                                                <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                                                    <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                                        {versionMeta}
                                                    </span>
                                                    {isLatest ? (
                                                        <DocumentStatusChip
                                                            status={
                                                                document.review_status
                                                            }
                                                        />
                                                    ) : (
                                                        <PreviousVersionChip />
                                                    )}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void handleDownload(
                                                            version,
                                                            'original',
                                                        )
                                                    }
                                                    disabled={
                                                        downloadingId !== null
                                                    }
                                                    aria-label={`Unduh versi ${version.version_number}`}
                                                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-navy-700 transition-colors hover:bg-navy-050 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 disabled:cursor-not-allowed disabled:opacity-60"
                                                >
                                                    {isDownloading ? (
                                                        <Loader2
                                                            className="size-[18px] animate-spin"
                                                            aria-hidden="true"
                                                        />
                                                    ) : (
                                                        <img
                                                            src={downloadIcon}
                                                            alt=""
                                                            className="size-[18px]"
                                                            draggable={false}
                                                        />
                                                    )}
                                                </button>
                                            </div>
                                            {version.annotated ? (
                                                <div className="flex items-center justify-between gap-2 border-t border-[#DCE3EC] pt-2">
                                                    <span className="text-xs leading-4 font-medium text-[#146C43]">
                                                        Tersedia PDF beranotasi
                                                        dari dosen
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            downloadingId !==
                                                            null
                                                        }
                                                        onClick={() =>
                                                            void handleDownload(
                                                                version,
                                                                'annotated',
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 rounded-full bg-navy-050 px-3 py-1 text-xs leading-4 font-semibold text-navy-800 hover:bg-navy-100 disabled:opacity-50"
                                                    >
                                                        {isDownloadingAnnotated ? (
                                                            <Loader2
                                                                className="size-3 animate-spin"
                                                                aria-hidden="true"
                                                            />
                                                        ) : null}
                                                        Unduh anotasi PDF
                                                    </button>
                                                </div>
                                            ) : null}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    <section
                        aria-labelledby="document-comments-heading"
                        className="flex flex-col gap-2.5"
                    >
                        <h2
                            id="document-comments-heading"
                            className="font-display text-[17px] leading-6 font-semibold text-navy-900"
                        >
                            Komentar dosen ({comments.length})
                        </h2>
                        {comments.length === 0 ? (
                            <div className="rounded-[14px] border border-[#DCE3EC] bg-white p-3.5 text-sm leading-5 text-[#46566B]">
                                Belum ada komentar dosen untuk dokumen ini.
                            </div>
                        ) : (
                            <ul className="flex flex-col gap-2.5">
                                {comments.map((comment) => (
                                    <li
                                        key={comment.versionId}
                                        className="flex flex-col gap-2 rounded-[14px] border border-[#DCE3EC] bg-white p-3"
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <span
                                                aria-hidden="true"
                                                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-navy-100 text-xs leading-4 font-semibold text-navy-700"
                                            >
                                                {lecturerInitials}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs leading-4 font-semibold text-[#101B2D]">
                                                    {lecturerName}
                                                </p>
                                                <p className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                                                    {buildCommentMeta(comment)}
                                                </p>
                                            </div>
                                        </div>
                                        <p className="text-sm leading-5 whitespace-pre-line text-[#46566B]">
                                            {comment.note}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {uploadBlockedReason ? (
                        <p
                            id="upload-blocked-reason"
                            className="text-xs leading-4 font-medium text-[#5A6A80]"
                        >
                            {uploadBlockedReason}
                        </p>
                    ) : null}
                </main>

                <div
                    className="sticky bottom-0 z-10 flex gap-2 bg-[#F5F7FA] px-4 py-2"
                    style={{
                        paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
                    }}
                >
                    <button
                        type="button"
                        onClick={() => {
                            if (latest) {
                                void handleDownload(latest);
                            }
                        }}
                        disabled={!latest || downloadingId !== null}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-border-strong bg-white px-4 py-3.5 text-center text-[15px] leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {downloadingId === `${latest?.id}:original` ? (
                            <>
                                <Loader2
                                    className="size-[18px] animate-spin"
                                    aria-hidden="true"
                                />
                                Mengunduh…
                            </>
                        ) : (
                            'Unduh'
                        )}
                    </button>

                    {uploadBlockedReason ? (
                        <button
                            type="button"
                            disabled
                            aria-describedby="upload-blocked-reason"
                            className="inline-flex flex-1 cursor-not-allowed items-center justify-center rounded-full bg-navy-800 px-4 py-3.5 text-center text-[15px] leading-5 font-semibold text-white opacity-60"
                        >
                            Unggah versi {nextVersionNumber}
                        </button>
                    ) : (
                        <Link
                            href={uploadHref}
                            className="inline-flex flex-1 items-center justify-center rounded-full bg-navy-800 px-4 py-3.5 text-center text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
                        >
                            Unggah versi {nextVersionNumber}
                        </Link>
                    )}
                </div>
            </StudentSubpageFrame>
        </>
    );
}

function buildDocumentMeta(
    document: StudentDocument,
    latest: StudentDocumentVersion | null,
): string {
    const parts: string[] = [];
    const dateLabel = formatDocumentDate(latest?.created_at);

    if (dateLabel !== '—') {
        parts.push(`Diunggah ${dateLabel}`);
    }

    const sizeLabel = latest
        ? formatDocumentSize(latest.file_size_bytes)
        : formatDocumentSize(null);

    if (latest) {
        parts.push(sizeLabel);
    }

    parts.push(getDocumentFileKind(latest?.original_filename));

    return parts.join(' · ') || document.stage;
}

function buildVersionMeta(version: StudentDocumentVersion): string {
    const dateLabel = formatDocumentDate(version.created_at);
    const parts: string[] = [];

    if (dateLabel !== '—') {
        parts.push(dateLabel);
    }

    parts.push(formatDocumentSize(version.file_size_bytes));

    return parts.join(' · ');
}

function buildCommentMeta(comment: {
    versionNumber: number;
    createdAt: string | null;
}): string {
    const dateLabel = formatDocumentDate(comment.createdAt);
    const prefix = `v${comment.versionNumber}`;

    return dateLabel === '—' ? prefix : `${prefix} · ${dateLabel}`;
}
