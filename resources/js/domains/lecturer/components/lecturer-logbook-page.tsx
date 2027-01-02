import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Download } from 'lucide-react';
import type { ExportFormat, NoteStatus } from '@/shared/constants/enums';
import type { LogbookEntry } from '@/shared/types/api';
import { saveBlobAsFile } from '@/shared/utils/download-blob';
import { Skeleton } from '@/components/ui/skeleton';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import { useLecturerStudentsPage } from '../hooks/use-lecturer-portal';
import { exportLecturerLogbook } from '../services/lecturer-portal-service';
import { formatShortDate } from '../utils/lecturer-format';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

type LogbookFilter = 'semua' | 'submitted' | 'verified' | 'revision_needed';
type LogbookEntryWithNote = LogbookEntry & {
    note: NonNullable<LogbookEntry['note']>;
};

const PAGE_SIZE = 7;

const STATUS_COPY: Record<
    NoteStatus,
    { label: string; tone: string; order: number }
> = {
    draft: {
        label: 'Draf',
        tone: 'bg-[#F0F2F5] text-[#5A6A80]',
        order: 3,
    },
    submitted: {
        label: 'Menunggu verifikasi',
        tone: 'bg-navy-100 text-navy-800',
        order: 0,
    },
    verified: {
        label: 'Terverifikasi',
        tone: 'bg-[#E7F6EE] text-[#1E7A4C]',
        order: 1,
    },
    revision_needed: {
        label: 'Perlu perbaikan',
        tone: 'bg-[#FFF3D6] text-[#8A5200]',
        order: 2,
    },
};

const FILTERS: { key: LogbookFilter; label: string }[] = [
    { key: 'semua', label: 'Semua' },
    { key: 'submitted', label: 'Menunggu verifikasi' },
    { key: 'verified', label: 'Terverifikasi' },
    { key: 'revision_needed', label: 'Perlu perbaikan' },
];

const hasNote = (entry: LogbookEntry): entry is LogbookEntryWithNote =>
    entry.note !== null;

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

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat logbook bimbingan"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8"
    >
        <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64 bg-navy-050" />
            <Skeleton className="h-5 w-80 max-w-full bg-navy-050" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl bg-navy-050" />
        <Skeleton className="h-[420px] w-full rounded-2xl bg-navy-050" />
    </main>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
        >
            <h2 className="type-heading-h3 text-navy-900">
                Gagal memuat logbook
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

export const LecturerLogbookPage = ({
    userName,
    department = null,
    teamSlug,
}: Props) => {
    const [filter, setFilter] = useState<LogbookFilter>('semua');
    const [studentFilter, setStudentFilter] = useState('semua');
    const [search, setSearch] = useState('');
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
    const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(
        null,
    );
    const [exportError, setExportError] = useState<string | null>(null);
    const [exportStatus, setExportStatus] = useState<string | null>(null);
    const { data, isPending, isError, refetch } = useLecturerStudentsPage();
    const initials = getLecturerInitials(userName);
    const roleLabel = getLecturerRoleLabel(department);

    if (isPending) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="logbook"
            >
                <LoadingState />
            </LecturerShell>
        );
    }

    if (isError || !data || data.logbook === null) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="logbook"
            >
                <ErrorState onRetry={() => void refetch()} />
            </LecturerShell>
        );
    }

    const studentsBySupervision = new Map(
        data.students.map((item) => [item.supervision_id, item.student]),
    );
    const entries = data.logbook.filter(hasNote).sort((left, right) => {
        const statusDifference =
            STATUS_COPY[left.note.verification_status].order -
            STATUS_COPY[right.note.verification_status].order;

        if (statusDifference !== 0) {
            return statusDifference;
        }

        const leftDate = Date.parse(
            left.note.submitted_at ?? left.scheduled_at,
        );
        const rightDate = Date.parse(
            right.note.submitted_at ?? right.scheduled_at,
        );

        return rightDate - leftDate;
    });
    const pendingCount = entries.filter(
        (entry) => entry.note.verification_status === 'submitted',
    ).length;
    const normalizedSearch = search.trim().toLocaleLowerCase('id-ID');
    const filteredEntries = entries.filter((entry) => {
        const statusMatches =
            filter === 'semua' || entry.note.verification_status === filter;
        const studentMatches =
            studentFilter === 'semua' || entry.supervision_id === studentFilter;
        const student =
            studentsBySupervision.get(entry.supervision_id)?.name ?? '';
        const searchMatches =
            normalizedSearch.length === 0 ||
            `${student} ${entry.topic}`
                .toLocaleLowerCase('id-ID')
                .includes(normalizedSearch);

        return statusMatches && studentMatches && searchMatches;
    });
    const visibleEntries = filteredEntries.slice(0, visibleCount);

    const handleExport = async (format: ExportFormat) => {
        setExportingFormat(format);
        setExportError(null);
        setExportStatus(null);
        try {
            const blob = await exportLecturerLogbook(format);
            const filename =
                format === 'xlsx'
                    ? 'logbook-bimbingan.xlsx'
                    : 'logbook-bimbingan.pdf';
            saveBlobAsFile(blob, filename);
            setExportStatus(
                `Berhasil mengekspor logbook (${format.toUpperCase()}).`,
            );
        } catch {
            setExportError(
                `Gagal mengekspor logbook (${format.toUpperCase()}). Periksa koneksi lalu coba lagi.`,
            );
        } finally {
            setExportingFormat(null);
        }
    };

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="logbook"
            verificationBadge={pendingCount}
        >
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                            {todayLabel()}
                        </p>
                        <h1 className="type-heading-h1 text-navy-900">
                            Logbook bimbingan
                        </h1>
                        <p className="text-sm leading-5 text-[#46566B]">
                            {entries.length} catatan · {pendingCount} menunggu
                            verifikasi
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            disabled={exportingFormat !== null}
                            onClick={() => void handleExport('pdf')}
                            className="inline-flex h-10 items-center gap-2 rounded-full bg-navy-800 px-4 text-xs leading-4 font-semibold text-white hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Download aria-hidden="true" className="size-3.5" />
                            {exportingFormat === 'pdf'
                                ? 'Mengekspor...'
                                : 'Ekspor PDF'}
                        </button>
                        <button
                            type="button"
                            disabled={exportingFormat !== null}
                            onClick={() => void handleExport('xlsx')}
                            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#BFCBDD] bg-white px-4 text-xs leading-4 font-semibold text-navy-800 hover:bg-navy-050 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Download aria-hidden="true" className="size-3.5" />
                            {exportingFormat === 'xlsx'
                                ? 'Mengekspor...'
                                : 'Ekspor Excel'}
                        </button>
                    </div>
                </header>

                {exportStatus ? (
                    <p
                        role="status"
                        className="rounded-xl border border-[#B8E3CA] bg-[#F0FAF4] px-4 py-3 text-sm leading-5 font-medium text-[#1E7A4C]"
                    >
                        {exportStatus}
                    </p>
                ) : null}
                {exportError ? (
                    <p
                        role="alert"
                        className="rounded-xl border border-[#F3C4C0] bg-[#FDF3F2] px-4 py-3 text-sm leading-5 font-medium text-[#B42318]"
                    >
                        {exportError}
                    </p>
                ) : null}

                <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                    <label className="relative block w-full shrink-0 xl:max-w-[300px]">
                        <span className="sr-only">
                            Cari mahasiswa atau topik
                        </span>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setVisibleCount(PAGE_SIZE);
                            }}
                            placeholder="Cari mahasiswa atau topik"
                            className="h-12 w-full rounded-xl border border-[#DCE3EC] bg-white px-4 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                        />
                    </label>
                    <label className="block w-full shrink-0 xl:w-[220px]">
                        <span className="sr-only">Filter mahasiswa</span>
                        <select
                            value={studentFilter}
                            onChange={(event) => {
                                setStudentFilter(event.target.value);
                                setVisibleCount(PAGE_SIZE);
                            }}
                            className="h-12 w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 text-sm leading-5 text-[#101B2D] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                        >
                            <option value="semua">Semua mahasiswa</option>
                            {data.students.map((item) => (
                                <option
                                    key={item.supervision_id}
                                    value={item.supervision_id}
                                >
                                    {item.student.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <div
                        role="tablist"
                        aria-label="Filter status logbook"
                        className="flex min-w-0 flex-wrap items-center gap-1"
                    >
                        {FILTERS.map((item) => {
                            const selected = filter === item.key;

                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    onClick={() => {
                                        setFilter(item.key);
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

                <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
                    <div className="overflow-x-auto">
                        <table
                            aria-label="Daftar logbook bimbingan"
                            className="w-full min-w-[900px] border-collapse text-left"
                        >
                            <thead className="bg-[#F0F4FA]">
                                <tr className="text-xs leading-4 font-semibold tracking-[0.002em] text-[#5A6A80]">
                                    <th className="px-6 py-3">Mahasiswa</th>
                                    <th className="px-5 py-3">Sesi</th>
                                    <th className="px-5 py-3">Topik</th>
                                    <th className="px-5 py-3">Dikirim</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3">
                                        <span className="sr-only">Aksi</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {visibleEntries.map((entry) => {
                                    const student = studentsBySupervision.get(
                                        entry.supervision_id,
                                    );
                                    const studentName =
                                        student?.name ?? 'Mahasiswa';
                                    const status =
                                        STATUS_COPY[
                                            entry.note.verification_status
                                        ];

                                    return (
                                        <tr
                                            key={entry.note.id}
                                            className="border-t border-[#DCE3EC] text-sm leading-5 text-[#101B2D]"
                                        >
                                            <td className="px-6 py-3.5">
                                                <div className="flex min-w-0 items-center gap-3">
                                                    <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">
                                                        {getLecturerInitials(
                                                            studentName,
                                                        )}
                                                    </span>
                                                    <span className="min-w-0">
                                                        <span className="block truncate font-semibold">
                                                            {studentName}
                                                        </span>
                                                        <span className="block text-xs leading-4 text-[#5A6A80]">
                                                            {student?.identity_number ??
                                                                'Mahasiswa bimbingan'}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap text-[#46566B]">
                                                {formatShortDate(
                                                    entry.scheduled_at,
                                                )}
                                            </td>
                                            <td className="max-w-[360px] px-5 py-3.5">
                                                <span className="line-clamp-2">
                                                    {entry.topic}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 whitespace-nowrap text-[#46566B]">
                                                {formatShortDate(
                                                    entry.note.submitted_at,
                                                )}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <span
                                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-semibold whitespace-nowrap ${status.tone}`}
                                                >
                                                    <span
                                                        aria-hidden="true"
                                                        className="size-1.5 rounded-full bg-current"
                                                    />
                                                    {status.label}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <Link
                                                    href={`/${teamSlug}/lecturer/verification/${entry.note.id}`}
                                                    aria-label={`${entry.note.verification_status === 'submitted' || entry.note.verification_status === 'revision_needed' ? 'Tinjau' : 'Lihat'} catatan ${studentName}`}
                                                    className="text-xs leading-4 font-semibold text-navy-700 hover:text-navy-900 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                                >
                                                    {entry.note
                                                        .verification_status ===
                                                        'submitted' ||
                                                    entry.note
                                                        .verification_status ===
                                                        'revision_needed'
                                                        ? 'Tinjau'
                                                        : 'Lihat'}
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}
                                {visibleEntries.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-6 py-8 text-center text-sm leading-5 text-[#5A6A80]"
                                        >
                                            Tidak ada catatan yang cocok.
                                        </td>
                                    </tr>
                                ) : null}
                            </tbody>
                        </table>
                    </div>
                    <footer className="flex items-center justify-between gap-4 border-t border-[#DCE3EC] px-6 py-3 text-xs leading-4 text-[#5A6A80]">
                        <span>
                            Menampilkan {visibleEntries.length} dari{' '}
                            {filteredEntries.length} catatan
                        </span>
                        {visibleEntries.length < filteredEntries.length ? (
                            <button
                                type="button"
                                onClick={() =>
                                    setVisibleCount(
                                        (count) => count + PAGE_SIZE,
                                    )
                                }
                                className="shrink-0 font-semibold text-navy-700 hover:text-navy-900 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                            >
                                Muat lebih banyak
                            </button>
                        ) : null}
                    </footer>
                </div>
            </main>
        </LecturerShell>
    );
};
