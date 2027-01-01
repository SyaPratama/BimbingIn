import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import { useLecturerStudentsPage } from '../hooks/use-lecturer-portal';
import {
    buildLecturerStudentsView,
    type LecturerStudentTab,
} from '../utils/lecturer-students-view';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
    initialTab?: LecturerStudentTab;
};

const STATUS_CHIP_TONE = {
    success: 'bg-[#E7F6EE] text-[#1E7A4C]',
    info: 'bg-navy-100 text-navy-800',
    warning: 'bg-[#FFF3D6] text-warning',
} as const;

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat mahasiswa bimbingan"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8"
    >
        <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64 bg-navy-050" />
            <Skeleton className="h-5 w-80 max-w-full bg-navy-050" />
        </div>
        <Skeleton className="h-12 w-full rounded-2xl bg-navy-050" />
        <Skeleton className="h-[240px] w-full rounded-2xl bg-navy-050" />
    </main>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
        >
            <h2 className="type-heading-h3 text-navy-900">
                Gagal memuat mahasiswa bimbingan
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

export const LecturerStudentsPage = ({
    userName,
    department = null,
    teamSlug,
    initialTab = 'semua',
}: Props) => {
    const [tab, setTab] = useState<LecturerStudentTab>(initialTab);
    const [search, setSearch] = useState('');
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
                activeItem="mahasiswa"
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
                activeItem="mahasiswa"
            >
                <ErrorState onRetry={() => void refetch()} />
            </LecturerShell>
        );
    }

    const view = buildLecturerStudentsView({
        students: data.students,
        logbook: data.logbook,
        tab,
        search,
    });
    const hasNoStudents =
        view.tabs.find((item) => item.key === 'semua')?.count === 0;
    const isEmpty = view.rows.length === 0;

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="mahasiswa"
            verificationBadge={view.pendingNotesCount}
        >
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                <header className="flex flex-col gap-1">
                    <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                        BIMBINGAN
                    </p>
                    <h1 className="type-heading-h1 text-navy-900">
                        Mahasiswa bimbingan
                    </h1>
                    <p className="text-sm leading-5 text-[#46566B]">
                        {view.summaryLabel}
                    </p>
                </header>

                <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div
                            role="tablist"
                            aria-label="Filter mahasiswa bimbingan"
                            className="flex flex-wrap gap-1 rounded-full bg-navy-100 p-1"
                        >
                            {view.tabs.map((item) => {
                                const selected = item.key === tab;

                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        role="tab"
                                        aria-selected={selected}
                                        aria-label={`${item.label} ${item.count}`}
                                        onClick={() => setTab(item.key)}
                                        className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs leading-4 font-semibold tracking-[0.002em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${
                                            selected
                                                ? 'bg-white text-navy-900 shadow-sm'
                                                : 'text-[#46566B] hover:text-navy-900'
                                        }`}
                                    >
                                        <span>{item.label}</span>
                                        <span
                                            className={`inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-4 ${
                                                selected
                                                    ? 'bg-navy-100 text-navy-800'
                                                    : 'bg-white/70 text-[#46566B]'
                                            }`}
                                        >
                                            {item.count}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="relative w-full lg:w-[280px]">
                            <input
                                type="search"
                                aria-label="Cari mahasiswa"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                                placeholder="Cari nama, NIM, atau judul..."
                                className="h-10 w-full rounded-full border border-[#DCE3EC] bg-white px-4 text-sm leading-5 text-[#101B2D] placeholder:text-[#8A97A8] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                            />
                        </div>
                    </div>

                    {isEmpty ? (
                        <div className="rounded-2xl border border-[#DCE3EC] bg-white p-6">
                            <p className="text-sm leading-5 font-medium text-[#5A6A80]">
                                {hasNoStudents
                                    ? 'Belum ada mahasiswa bimbingan.'
                                    : 'Tidak ada mahasiswa yang cocok dengan pencarian.'}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto rounded-2xl border border-[#DCE3EC] bg-white">
                            <table
                                aria-label="Daftar mahasiswa bimbingan"
                                className="w-full min-w-[880px] border-collapse text-left"
                            >
                                <thead>
                                    <tr className="border-b border-[#DCE3EC] bg-[#F9FBFD]">
                                        <th
                                            scope="col"
                                            className="px-4 py-3 text-xs leading-4 font-semibold tracking-[0.002em] text-[#46566B]"
                                        >
                                            Mahasiswa
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-4 py-3 text-xs leading-4 font-semibold tracking-[0.002em] text-[#46566B]"
                                        >
                                            Skripsi
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-4 py-3 text-xs leading-4 font-semibold tracking-[0.002em] text-[#46566B]"
                                        >
                                            Progres bimbingan
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-4 py-3 text-xs leading-4 font-semibold tracking-[0.002em] text-[#46566B]"
                                        >
                                            Status
                                        </th>
                                        <th
                                            scope="col"
                                            className="px-4 py-3 text-right text-xs leading-4 font-semibold tracking-[0.002em] text-[#46566B]"
                                        >
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {view.rows.map((row) => (
                                        <tr
                                            key={row.supervisionId}
                                            className="border-b border-[#DCE3EC] last:border-b-0"
                                        >
                                            <td className="px-4 py-4 align-top">
                                                <div className="flex items-start gap-3">
                                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-xs leading-4 font-semibold text-navy-800">
                                                        {row.initials}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                            {row.studentName}
                                                        </p>
                                                        <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                                            {row.metaLabel}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="max-w-[240px] px-4 py-4 align-top">
                                                <p className="text-sm leading-5 text-[#101B2D]">
                                                    {row.thesisTitle}
                                                </p>
                                                <p className="mt-1 text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                                    {row.lastGuidanceLabel}
                                                </p>
                                            </td>
                                            <td className="px-4 py-4 align-top">
                                                <div className="w-[180px]">
                                                    <div className="h-2 w-full overflow-hidden rounded-full bg-navy-100">
                                                        <div
                                                            className="h-full rounded-full bg-navy-700"
                                                            style={{
                                                                width: `${row.progressPercent}%`,
                                                            }}
                                                        />
                                                    </div>
                                                    <p className="mt-2 text-xs leading-4 font-medium tracking-[0.002em] text-[#46566B]">
                                                        {row.progressLabel}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 align-top">
                                                <span
                                                    className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs leading-4 font-semibold tracking-[0.002em] ${STATUS_CHIP_TONE[row.statusTone]}`}
                                                >
                                                    {row.statusLabel}
                                                </span>
                                            </td>
                                            <td className="px-4 py-4 text-right align-top">
                                                {row.pendingNoteId ? (
                                                    <Link
                                                        href={`/${teamSlug}/lecturer/verification/${row.pendingNoteId}`}
                                                        aria-label={`Tinjau catatan ${row.studentName}`}
                                                        className="inline-flex shrink-0 items-center justify-center rounded-full bg-gold-500 px-4 py-2.5 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                                    >
                                                        Tinjau catatan
                                                    </Link>
                                                ) : (
                                                    <span className="text-xs leading-4 font-medium tracking-[0.002em] text-[#8A97A8]">
                                                        Belum ada catatan
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>
        </LecturerShell>
    );
};
