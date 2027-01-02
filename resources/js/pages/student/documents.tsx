import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import commentIcon from '@/assets/student/documents/comment.svg';
import docCardIcon from '@/assets/student/documents/doc-card.svg';
import { Skeleton } from '@/components/ui/skeleton';
import { DocumentStatusChip } from '@/domains/student/components/document-status-chip';
import { StudentShell } from '@/domains/student/components/student-shell';
import { useStudentDocuments } from '@/domains/student/hooks/use-student-portal';
import {
    buildDocumentFooterNote,
    buildDocumentsHeaderLabel,
    DOCUMENT_FILTERS,
    filterStudentDocuments,
    formatDocumentDate,
    formatDocumentSize,
    getDocumentCounts,
    getLatestVersion,
    type DocumentFilter,
} from '@/domains/student/utils/student-document-view';
import {
    show as documentShowRoute,
    upload as documentUploadRoute,
} from '@/routes/student/documents';
import type { StudentDocument } from '@/domains/student/types';

const DocumentsSkeleton = () => (
    <div
        aria-busy="true"
        aria-label="Memuat dokumen"
        className="flex flex-col gap-3"
    >
        <Skeleton className="h-9 w-full rounded-full" />
        {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-[126px] w-full rounded-2xl" />
        ))}
    </div>
);

const DocumentCard = ({
    document,
    teamSlug,
}: {
    document: StudentDocument;
    teamSlug: string;
}) => {
    const latest = getLatestVersion(document);
    const versionNumber =
        latest?.version_number ?? document.latest_version_number;
    const dateLabel = formatDocumentDate(latest?.created_at);
    const sizeLabel = latest
        ? formatDocumentSize(latest.file_size_bytes)
        : null;
    const metaParts = [`Versi ${versionNumber}`];

    if (dateLabel !== '—') {
        metaParts.push(dateLabel);
    }

    if (sizeLabel) {
        metaParts.push(sizeLabel);
    }

    return (
        <article className="flex flex-col gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white p-3.5">
            <div className="flex items-start gap-2.5">
                <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-navy-050">
                    <img
                        src={docCardIcon}
                        alt=""
                        className="size-[18px]"
                        draggable={false}
                    />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <h2 className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                        {document.title}
                    </h2>
                    <p className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                        {metaParts.join(' · ')}
                    </p>
                </div>
            </div>
            <div className="flex items-center gap-2 border-t border-[#DCE3EC] pt-2">
                <DocumentStatusChip status={document.review_status} />
                <span className="flex min-w-0 flex-1 items-center gap-1.5 text-xs leading-4 font-medium text-[#5A6A80]">
                    <img
                        src={commentIcon}
                        alt=""
                        aria-hidden="true"
                        className="size-[14px] shrink-0"
                        draggable={false}
                    />
                    <span className="truncate">
                        {buildDocumentFooterNote(document)}
                    </span>
                </span>
                <Link
                    href={
                        documentShowRoute({
                            current_team: teamSlug,
                            documentId: document.id,
                        }).url
                    }
                    aria-label={`Buka ${document.title}`}
                    className="shrink-0 rounded-sm text-xs leading-4 font-semibold text-navy-700 hover:text-navy-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
                >
                    Buka
                </Link>
            </div>
        </article>
    );
};

export default function StudentDocuments() {
    const { props } = usePage<any>();
    const userName = props.auth?.user?.name ?? props.userName ?? 'Mahasiswa';
    const teamSlug = props.teamSlug ?? '';
    const [filter, setFilter] = useState<DocumentFilter>('all');

    const { data, isLoading, isError, refetch } = useStudentDocuments();
    const documents = data ?? [];
    const counts = getDocumentCounts(documents);
    const filterCounts: Record<DocumentFilter, number> = {
        all: counts.total,
        revision_needed: counts.revisionNeeded,
        approved: counts.approved,
    };
    const filtered = filterStudentDocuments(documents, filter);
    const uploadHref = documentUploadRoute({ current_team: teamSlug }).url;
    const header = {
        label: data
            ? buildDocumentsHeaderLabel(documents)
            : 'Dokumen bimbingan',
        title: 'Dokumen',
    };

    return (
        <>
            <Head title="Dokumen" />
            <StudentShell
                userName={userName}
                teamSlug={teamSlug}
                activeTab="documents"
                header={header}
            >
                <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-2 pt-2 pb-6 lg:max-w-2xl">
                    {isLoading ? (
                        <DocumentsSkeleton />
                    ) : isError ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat dokumen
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
                    ) : documents.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center">
                            <span className="flex size-12 items-center justify-center rounded-2xl bg-navy-050">
                                <img
                                    src={docCardIcon}
                                    alt=""
                                    className="size-6"
                                    draggable={false}
                                />
                            </span>
                            <div className="flex flex-col gap-1">
                                <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    Belum ada dokumen
                                </h2>
                                <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                    Unggah dokumen bimbingan pertamamu agar
                                    dosen dapat meninjau progres.
                                </p>
                            </div>
                            <Link
                                href={uploadHref}
                                className="mt-1 flex w-full items-center justify-center rounded-full bg-navy-800 px-4 py-3.5 text-center text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
                            >
                                Unggah dokumen
                            </Link>
                        </div>
                    ) : (
                        <>
                            <div
                                role="group"
                                aria-label="Filter dokumen"
                                className="flex rounded-full bg-navy-050 p-1"
                            >
                                {DOCUMENT_FILTERS.map((item) => {
                                    const active = filter === item.value;

                                    return (
                                        <button
                                            key={item.value}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() =>
                                                setFilter(item.value)
                                            }
                                            className={`flex-1 rounded-full px-2.5 py-2 text-center text-xs leading-4 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600 ${
                                                active
                                                    ? 'bg-navy-800 font-semibold text-white'
                                                    : 'font-normal text-[#46566B] hover:text-navy-800'
                                            }`}
                                        >
                                            {item.label} (
                                            {filterCounts[item.value]})
                                        </button>
                                    );
                                })}
                            </div>

                            {filtered.length === 0 ? (
                                <div className="rounded-2xl border border-[#DCE3EC] bg-white px-4 py-6 text-center text-xs leading-4 font-medium text-[#5A6A80]">
                                    Tidak ada dokumen pada filter ini.
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {filtered.map((document) => (
                                        <DocumentCard
                                            key={document.id}
                                            document={document}
                                            teamSlug={teamSlug}
                                        />
                                    ))}
                                </div>
                            )}

                            <div className="flex flex-col gap-2.5">
                                <Link
                                    href={uploadHref}
                                    className="flex w-full items-center justify-center rounded-full border border-border-strong bg-white px-4 py-3.5 text-center text-[15px] leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy-600"
                                >
                                    Unggah versi baru
                                </Link>
                                <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                    Setiap unggahan menambah nomor versi. Versi
                                    lama tetap dapat diakses.
                                </p>
                            </div>
                        </>
                    )}
                </main>
            </StudentShell>
        </>
    );
}
