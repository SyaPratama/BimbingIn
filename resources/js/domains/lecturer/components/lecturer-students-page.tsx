import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Check, Settings2 } from 'lucide-react';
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
import {
    useLecturerStudentsPage,
    useUpdateSupervisionMinimumSessions,
} from '../hooks/use-lecturer-portal';
import {
    buildLecturerStudentsView,
    type LecturerStudentRow,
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

const reminderDate = (value: string) =>
    new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(value));

const ReminderSentScreen = ({
    student,
    scheduledAt,
    summaryLabel,
    teamSlug,
    onReturn,
}: {
    student: string;
    scheduledAt: string;
    summaryLabel: string;
    teamSlug: string;
    onReturn: () => void;
}) => (
    <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <header className="flex flex-col gap-1">
            <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                MAHASISWA BIMBINGAN
            </p>
            <h1 className="type-heading-h1 text-navy-900">
                Mahasiswa bimbingan
            </h1>
            <p className="text-sm leading-5 text-[#46566B]">{summaryLabel}</p>
        </header>
        <section className="mx-auto flex w-full max-w-[760px] flex-col rounded-2xl border border-[#DCE3EC] bg-white p-6 sm:p-8">
            <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-[#EFF4FA] text-[#214B82]">
                <Check aria-hidden="true" className="size-8" />
            </span>
            <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                PENGINGAT TERKIRIM · SIMULASI
            </p>
            <h2 className="mt-3 text-2xl leading-8 font-bold text-[#101B2D] sm:text-[32px] sm:leading-10">
                Pengingat terkirim
            </h2>
            <p className="mt-4 text-base leading-6 text-[#46566B]">
                Simulasi pengingat untuk {student} agar melengkapi catatan sesi.
                Pada alur produksi, pengingat akan dikirim melalui aplikasi dan
                email kampus.
            </p>
            <dl className="mt-4 grid gap-3 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] p-4 sm:grid-cols-[170px_minmax(0,1fr)]">
                <dt className="text-xs leading-4 text-[#5A6A80]">Mahasiswa</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {student}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Sesi</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {reminderDate(scheduledAt)}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Status</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    Menunggu catatan
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Pengingat</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    Terkirim hari ini · simulasi
                </dd>
            </dl>
            <p className="mt-4 rounded-xl border border-[#EADDA8] bg-gold-100 px-4 py-3 text-xs leading-4 font-medium text-navy-800">
                Mode prototipe: notifikasi dan email belum dikirim.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                    type="button"
                    onClick={onReturn}
                    className="inline-flex h-12 min-w-52 items-center justify-center rounded-full bg-navy-800 px-6 text-sm font-semibold text-white"
                >
                    Kembali ke mahasiswa
                </button>
                <Link
                    href={`/${teamSlug}/dashboard`}
                    className="inline-flex h-12 min-w-48 items-center justify-center rounded-full border border-[#BFCBDD] px-6 text-sm font-semibold text-navy-800"
                >
                    Buka dashboard
                </Link>
            </div>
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
    const [reminderResult, setReminderResult] = useState<{
        student: string;
        scheduledAt: string;
    } | null>(null);
    const [editingMinimum, setEditingMinimum] =
        useState<LecturerStudentRow | null>(null);
    const [minimumInput, setMinimumInput] = useState('8');
    const [minimumError, setMinimumError] = useState<string | null>(null);
    const [minimumStatus, setMinimumStatus] = useState<string | null>(null);
    const { data, isPending, isError, refetch } = useLecturerStudentsPage();
    const updateMinimumMutation = useUpdateSupervisionMinimumSessions();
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
    const summaryLabel = `${view.tabs.find((item) => item.key === 'semua')?.count ?? 0} mahasiswa · ${view.tabs.find((item) => item.key === 'aktif')?.count ?? 0} aktif · ${view.tabs.find((item) => item.key === 'perlu-perhatian')?.count ?? 0} perlu perhatian`;
    const sendReminder = (row: (typeof view.rows)[number]) => {
        const session = row.missingNoteSession;
        if (!session) {
            return;
        }

        setReminderResult({
            student: row.studentName,
            scheduledAt: session.scheduledAt,
        });
    };

    const openMinimumDialog = (row: LecturerStudentRow) => {
        setEditingMinimum(row);
        setMinimumInput(String(row.minimumSessions ?? 8));
        setMinimumError(null);
        setMinimumStatus(null);
    };

    const submitMinimumSessions = async (
        event: React.FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault();
        if (!editingMinimum) {
            return;
        }

        const parsed = Number(minimumInput);
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
            setMinimumError('Minimal sesi harus antara 1 sampai 100.');
            return;
        }

        setMinimumError(null);
        try {
            await updateMinimumMutation.mutateAsync({
                supervisionId: editingMinimum.supervisionId,
                minimumSessions: parsed,
            });
            setMinimumStatus(
                `Minimal sesi untuk ${editingMinimum.studentName} diperbarui menjadi ${parsed} sesi.`,
            );
            setEditingMinimum(null);
        } catch {
            setMinimumError('Gagal menyimpan minimal sesi. Coba lagi.');
        }
    };

    if (reminderResult) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="mahasiswa"
                verificationBadge={view.pendingNotesCount}
            >
                <ReminderSentScreen
                    student={reminderResult.student}
                    scheduledAt={reminderResult.scheduledAt}
                    summaryLabel={summaryLabel}
                    teamSlug={teamSlug}
                    onReturn={() => setReminderResult(null)}
                />
            </LecturerShell>
        );
    }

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

                    {minimumStatus ? (
                        <p
                            role="status"
                            className="rounded-xl border border-[#B8E3CA] bg-[#F0FAF4] px-4 py-3 text-sm leading-5 font-medium text-[#1E7A4C]"
                        >
                            {minimumStatus}
                        </p>
                    ) : null}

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
                                                    {row.defenseEligible !==
                                                    null ? (
                                                        <p
                                                            className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] leading-4 font-semibold ${
                                                                row.defenseEligible
                                                                    ? 'bg-[#E7F6EE] text-[#1E7A4C]'
                                                                    : 'bg-[#F0F4FA] text-[#46566B]'
                                                            }`}
                                                        >
                                                            {row.defenseEligible
                                                                ? 'Layak sidang'
                                                                : 'Belum layak sidang'}
                                                        </p>
                                                    ) : null}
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
                                                <div className="flex flex-col items-end gap-2">
                                                    {row.pendingNoteId ? (
                                                        <Link
                                                            href={`/${teamSlug}/lecturer/verification/${row.pendingNoteId}`}
                                                            aria-label={`Tinjau catatan ${row.studentName}`}
                                                            className="inline-flex shrink-0 items-center justify-center rounded-full bg-gold-500 px-4 py-2.5 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                                        >
                                                            Tinjau catatan
                                                        </Link>
                                                    ) : row.missingNoteSession ? (
                                                        <button
                                                            type="button"
                                                            aria-label={`Kirim pengingat kepada ${row.studentName}`}
                                                            onClick={() =>
                                                                sendReminder(
                                                                    row,
                                                                )
                                                            }
                                                            className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#BFCBDD] bg-white px-4 py-2.5 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                                        >
                                                            Kirim pengingat
                                                        </button>
                                                    ) : (
                                                        <span className="text-xs leading-4 font-medium tracking-[0.002em] text-[#8A97A8]">
                                                            Belum ada catatan
                                                        </span>
                                                    )}
                                                    <button
                                                        type="button"
                                                        aria-label={`Atur minimal sesi ${row.studentName}`}
                                                        onClick={() =>
                                                            openMinimumDialog(
                                                                row,
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 text-xs leading-4 font-semibold text-[#174D94] hover:underline"
                                                    >
                                                        <Settings2
                                                            aria-hidden="true"
                                                            className="size-3"
                                                        />
                                                        Atur minimal sesi
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </main>

            <Dialog
                open={editingMinimum !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditingMinimum(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-[420px]">
                    <DialogHeader>
                        <DialogTitle>Atur minimal sesi</DialogTitle>
                        <DialogDescription>
                            Tentukan jumlah minimal sesi terverifikasi untuk{' '}
                            {editingMinimum?.studentName ?? 'mahasiswa ini'}.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        onSubmit={(event) => void submitMinimumSessions(event)}
                        className="flex flex-col gap-3"
                    >
                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#46566B]">
                            Minimal sesi terverifikasi
                            <input
                                type="number"
                                min="1"
                                max="100"
                                required
                                value={minimumInput}
                                onChange={(event) => {
                                    setMinimumInput(event.target.value);
                                    setMinimumError(null);
                                }}
                                className="h-11 w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 text-sm font-normal text-[#101B2D] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                            />
                        </label>
                        {minimumError ? (
                            <p role="alert" className="text-xs text-[#B42318]">
                                {minimumError}
                            </p>
                        ) : null}
                        <DialogFooter>
                            <button
                                type="button"
                                disabled={updateMinimumMutation.isPending}
                                onClick={() => setEditingMinimum(null)}
                                className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE3EC] px-4 text-xs font-semibold text-navy-800"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={updateMinimumMutation.isPending}
                                className="inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-xs font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
                            >
                                {updateMinimumMutation.isPending
                                    ? 'Menyimpan...'
                                    : 'Simpan'}
                            </button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </LecturerShell>
    );
};
