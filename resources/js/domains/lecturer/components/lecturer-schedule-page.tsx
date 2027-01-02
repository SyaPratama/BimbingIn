import { Link } from '@inertiajs/react';
import { useState } from 'react';
import {
    CalendarDays,
    Check,
    ChevronLeft,
    ChevronRight,
    Clock3,
    X,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import type { LogbookEntry, SessionDecisionRequest } from '@/shared/types/api';
import {
    useDecideLecturerSession,
    useLecturerSchedule,
} from '../hooks/use-lecturer-portal';
import {
    formatLongDate,
    formatShortDate,
    formatTime,
} from '../utils/lecturer-format';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

type DecisionResult = {
    session: LogbookEntry;
    decision: 'approved' | 'rejected';
    studentName: string;
    durationMinutes: number | null;
};

const WIB = 'Asia/Jakarta';
const SCHEDULE_STATUSES = new Set(['pending', 'approved', 'rescheduled']);

const dateKey = (date: Date) => {
    const parts = new Intl.DateTimeFormat('en', {
        timeZone: WIB,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);
    const part = (type: string) =>
        parts.find((item) => item.type === type)?.value ?? '';

    return `${part('year')}-${part('month')}-${part('day')}`;
};

const todayKey = () => dateKey(new Date());

const addDays = (key: string, days: number) => {
    const date = new Date(`${key}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);

    return date.toISOString().slice(0, 10);
};

const getWeekDays = (weekOffset: number) => {
    const today = todayKey();
    const day = new Date(`${today}T00:00:00Z`).getUTCDay();
    const monday = addDays(today, -(day === 0 ? 6 : day - 1) + weekOffset * 7);
    const labels = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

    return labels.map((label, index) => ({
        key: addDays(monday, index),
        label,
    }));
};

const dateFromKey = (key: string) => new Date(`${key}T00:00:00Z`);

const formatWeekDate = (key: string) =>
    new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(dateFromKey(key));

const formatWeekLabel = (start: string, end: string) => {
    const formatParts = (key: string) =>
        new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
        }).formatToParts(dateFromKey(key));
    const startParts = formatParts(start);
    const endParts = formatParts(end);
    const part = (parts: Intl.DateTimeFormatPart[], type: string) =>
        parts.find((item) => item.type === type)?.value ?? '';
    const range =
        part(startParts, 'month') === part(endParts, 'month') &&
        part(startParts, 'year') === part(endParts, 'year')
            ? `${part(startParts, 'day')}–${part(endParts, 'day')} ${part(startParts, 'month')} ${part(startParts, 'year')}`
            : `${formatWeekDate(start)} – ${formatWeekDate(end)}`;

    return `PEKAN ${range}`.toUpperCase();
};

const formatDayNumber = (key: string) =>
    new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        timeZone: 'UTC',
    }).format(dateFromKey(key));

const formatDecisionDate = (value: string) =>
    `${formatLongDate(value)} · ${formatTime(value)} WIB`;

const formatDecisionSession = (
    value: string,
    durationMinutes: number | null,
) => {
    if (durationMinutes === null) {
        return formatDecisionDate(value);
    }

    const end = new Date(new Date(value).getTime() + durationMinutes * 60_000);

    return `${formatLongDate(value)} · ${formatTime(value)}–${formatTime(end.toISOString())} WIB`;
};

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
        >
            <h2 className="type-heading-h3 text-navy-900">
                Gagal memuat jadwal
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

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat jadwal"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8"
    >
        <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-44 bg-navy-050" />
            <Skeleton className="h-8 w-64 bg-navy-050" />
            <Skeleton className="h-5 w-72 max-w-full bg-navy-050" />
        </div>
        <Skeleton className="h-24 w-full rounded-2xl bg-navy-050" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)]">
            <Skeleton className="h-80 rounded-2xl bg-navy-050" />
            <Skeleton className="h-80 rounded-2xl bg-navy-050" />
        </div>
    </main>
);

const SessionRow = ({
    entry,
    studentName,
}: {
    entry: LogbookEntry;
    studentName: string;
}) => (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#DCE3EC] py-4 first:border-t-0">
        <div className="w-14 shrink-0">
            <p className="text-base leading-5 font-semibold text-navy-900">
                {formatTime(entry.scheduled_at)}
            </p>
            <p className="text-xs leading-4 text-[#5A6A80]">WIB</p>
        </div>
        <div className="min-w-[180px] flex-1">
            <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                {studentName}
            </p>
            <p className="text-xs leading-4 text-[#46566B]">{entry.topic}</p>
            <p className="mt-1 text-xs leading-4 text-[#5A6A80]">
                {formatLongDate(entry.scheduled_at)}
            </p>
        </div>
        <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-4 font-medium ${
                entry.session_status === 'pending'
                    ? 'bg-[#E8EEF7] text-navy-800'
                    : 'bg-[#E5F4EC] text-[#137444]'
            }`}
        >
            {entry.session_status === 'pending' ? (
                <Clock3 aria-hidden="true" className="size-3.5" />
            ) : (
                <CalendarDays aria-hidden="true" className="size-3.5" />
            )}
            {entry.session_status === 'pending' ? 'Diajukan' : 'Dijadwalkan'}
        </span>
    </li>
);

const ScheduleResult = ({
    result,
    teamSlug,
    onReturn,
}: {
    result: DecisionResult;
    teamSlug: string;
    onReturn: () => void;
}) => {
    const accepted = result.decision === 'approved';

    return (
        <section className="mx-auto w-full max-w-[760px] rounded-2xl border border-[#DCE3EC] bg-white p-6 sm:p-8">
            <span
                className={`mb-4 flex size-16 items-center justify-center rounded-full ${
                    accepted
                        ? 'bg-[#EFF4FA] text-[#214B82]'
                        : 'bg-[#FCE9E8] text-[#B42318]'
                }`}
            >
                {accepted ? (
                    <Check aria-hidden="true" className="size-8" />
                ) : (
                    <X aria-hidden="true" className="size-8" />
                )}
            </span>
            <p
                className={`text-xs leading-4 font-semibold tracking-[0.002em] ${
                    accepted ? 'text-navy-700' : 'text-[#B42318]'
                }`}
            >
                {accepted ? 'TERKONFIRMASI' : 'DITOLAK'}
            </p>
            <h2 className="mt-3 text-2xl leading-8 font-bold text-[#101B2D] sm:text-[32px] sm:leading-10">
                Permintaan jadwal {accepted ? 'diterima' : 'ditolak'}
            </h2>
            <p className="mt-4 text-base leading-6 text-[#46566B]">
                {accepted
                    ? `Jadwal ${result.studentName} dikonfirmasi. Mahasiswa menerima notifikasi dan sesi muncul di daftar jadwal bimbingan.`
                    : `Permintaan ${result.studentName} ditolak dan slot dilepas. Mahasiswa menerima notifikasi untuk memilih jadwal lain.`}
            </p>
            <dl className="mt-4 grid gap-3 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] p-4 sm:grid-cols-[170px_minmax(0,1fr)]">
                <dt className="text-xs leading-4 text-[#5A6A80]">Mahasiswa</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {result.studentName}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Sesi</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {formatDecisionSession(
                        result.session.scheduled_at,
                        result.durationMinutes,
                    )}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Topik</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {result.session.topic}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Status</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {accepted ? 'Dijadwalkan' : 'Ditolak'}
                </dd>
            </dl>
            <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                    type="button"
                    onClick={onReturn}
                    className="inline-flex h-12 min-w-48 items-center justify-center rounded-full bg-navy-800 px-6 text-sm font-semibold text-white hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                >
                    Buka jadwal
                </button>
                <Link
                    href={`/${teamSlug}/dashboard`}
                    className="inline-flex h-12 min-w-48 items-center justify-center rounded-full border border-[#BFCBDD] px-6 text-sm font-semibold text-navy-800 hover:bg-[#F5F7FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                >
                    Kembali ke beranda
                </Link>
            </div>
        </section>
    );
};

export const LecturerSchedulePage = ({
    userName,
    department = null,
    teamSlug,
}: Props) => {
    const { data, isPending, isError, refetch } = useLecturerSchedule();
    const decisionMutation = useDecideLecturerSession();
    const [weekOffset, setWeekOffset] = useState(0);
    const [selectedDay, setSelectedDay] = useState(todayKey);
    const [rejecting, setRejecting] = useState<LogbookEntry | null>(null);
    const [rejectReason, setRejectReason] = useState('');
    const [result, setResult] = useState<DecisionResult | null>(null);
    const days = getWeekDays(weekOffset);
    const initials = getLecturerInitials(userName);
    const roleLabel = getLecturerRoleLabel(department);

    if (isPending) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="jadwal"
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
                activeItem="jadwal"
            >
                <ErrorState onRetry={() => void refetch()} />
            </LecturerShell>
        );
    }

    const studentsBySupervision = new Map(
        (data.students ?? []).map((item) => [
            item.supervision_id,
            item.student.name,
        ]),
    );
    const studentName = (entry: LogbookEntry) =>
        studentsBySupervision.get(entry.supervision_id) ??
        'Mahasiswa bimbingan';
    const entries = data.logbook.filter((entry) =>
        Number.isFinite(new Date(entry.scheduled_at).getTime()),
    );
    const weekStart = days[0].key;
    const weekEnd = days[6].key;
    const weekEntries = entries.filter((entry) => {
        const key = dateKey(new Date(entry.scheduled_at));

        return (
            key >= weekStart &&
            key <= weekEnd &&
            SCHEDULE_STATUSES.has(entry.session_status)
        );
    });
    const selectedEntries = entries
        .filter(
            (entry) =>
                dateKey(new Date(entry.scheduled_at)) === selectedDay &&
                SCHEDULE_STATUSES.has(entry.session_status),
        )
        .sort(
            (first, second) =>
                new Date(first.scheduled_at).getTime() -
                new Date(second.scheduled_at).getTime(),
        );
    const pendingRequests = entries
        .filter((entry) => entry.session_status === 'pending')
        .sort(
            (first, second) =>
                new Date(first.scheduled_at).getTime() -
                new Date(second.scheduled_at).getTime(),
        );
    const recentVerifications = entries
        .filter((entry) => entry.note?.verification_status === 'verified')
        .sort(
            (first, second) =>
                new Date(
                    second.note?.verified_at ?? second.scheduled_at,
                ).getTime() -
                new Date(
                    first.note?.verified_at ?? first.scheduled_at,
                ).getTime(),
        )
        .slice(0, 2);

    const decide = (
        session: LogbookEntry,
        decision: SessionDecisionRequest['decision'],
        statusReason?: string,
    ) => {
        decisionMutation.mutate(
            {
                sessionId: session.session_id,
                decision,
                statusReason,
            },
            {
                onSuccess: (updatedSession) => {
                    setResult({
                        session,
                        decision:
                            decision === 'approved' ? 'approved' : 'rejected',
                        studentName: studentName(session),
                        durationMinutes:
                            updatedSession.duration_minutes ?? null,
                    });
                    setRejecting(null);
                    setRejectReason('');
                },
            },
        );
    };

    const moveWeek = (offset: number) => {
        const nextOffset = weekOffset + offset;
        const nextDays = getWeekDays(nextOffset);

        setWeekOffset(nextOffset);
        setSelectedDay(nextDays[0].key);
    };

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="jadwal"
        >
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                <header className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                            {formatWeekLabel(weekStart, weekEnd)}
                        </p>
                        <h1 className="type-heading-h1 mt-1 text-navy-900">
                            Jadwal bimbingan
                        </h1>
                        <p className="mt-1 text-sm leading-5 text-[#46566B]">
                            {selectedEntries.length} sesi pada hari yang dipilih
                            {' · '}
                            {pendingRequests.length} permintaan menunggu
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => moveWeek(-1)}
                            aria-label="Pekan sebelumnya"
                            className="inline-flex size-10 items-center justify-center rounded-full border border-[#DCE3EC] bg-white text-navy-800 hover:bg-[#F5F7FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                        >
                            <ChevronLeft
                                aria-hidden="true"
                                className="size-5"
                            />
                        </button>
                        <button
                            type="button"
                            onClick={() => moveWeek(1)}
                            aria-label="Pekan berikutnya"
                            className="inline-flex size-10 items-center justify-center rounded-full border border-[#DCE3EC] bg-white text-navy-800 hover:bg-[#F5F7FA] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                        >
                            <ChevronRight
                                aria-hidden="true"
                                className="size-5"
                            />
                        </button>
                    </div>
                </header>

                {result ? (
                    <ScheduleResult
                        result={result}
                        teamSlug={teamSlug}
                        onReturn={() => setResult(null)}
                    />
                ) : (
                    <>
                        <section
                            aria-label="Pilih hari"
                            className="grid grid-cols-4 gap-1 rounded-2xl border border-[#DCE3EC] bg-white p-2 sm:grid-cols-7"
                        >
                            {days.map((day) => {
                                const isSelected = selectedDay === day.key;
                                const count = entries.filter(
                                    (entry) =>
                                        dateKey(
                                            new Date(entry.scheduled_at),
                                        ) === day.key &&
                                        SCHEDULE_STATUSES.has(
                                            entry.session_status,
                                        ),
                                ).length;

                                return (
                                    <button
                                        key={day.key}
                                        type="button"
                                        aria-pressed={isSelected}
                                        aria-label={`${day.label}, ${formatDayNumber(day.key)}${count ? `, ${count} sesi` : ''}`}
                                        onClick={() => setSelectedDay(day.key)}
                                        className={`flex min-h-[72px] flex-col items-center justify-center rounded-xl text-sm leading-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${
                                            isSelected
                                                ? 'bg-navy-800 text-white'
                                                : 'text-navy-900 hover:bg-[#F5F7FA]'
                                        }`}
                                    >
                                        <span
                                            className={`text-xs leading-4 font-semibold ${
                                                isSelected
                                                    ? 'text-navy-100'
                                                    : 'text-[#5A6A80]'
                                            }`}
                                        >
                                            {day.label.toUpperCase()}
                                        </span>
                                        <span className="font-semibold">
                                            {formatDayNumber(day.key)}
                                        </span>
                                        <span
                                            aria-hidden="true"
                                            className={`mt-1 size-1 rounded-full ${
                                                count
                                                    ? isSelected
                                                        ? 'bg-gold-500'
                                                        : 'bg-[#24558F]'
                                                    : 'bg-transparent'
                                            }`}
                                        />
                                    </button>
                                );
                            })}
                        </section>

                        <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)]">
                            <div className="flex min-w-0 flex-col gap-6">
                                <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5 sm:p-6">
                                    <div className="flex items-center justify-between gap-3 border-b border-[#DCE3EC] pb-4">
                                        <h2 className="text-base leading-6 font-semibold text-navy-900">
                                            {new Intl.DateTimeFormat('id-ID', {
                                                weekday: 'long',
                                                day: 'numeric',
                                                month: 'long',
                                                year: 'numeric',
                                                timeZone: 'UTC',
                                            }).format(dateFromKey(selectedDay))}
                                        </h2>
                                        <span className="shrink-0 text-xs leading-4 text-[#46566B]">
                                            {selectedEntries.length} sesi
                                        </span>
                                    </div>
                                    {selectedEntries.length ? (
                                        <ul className="mt-1">
                                            {selectedEntries.map((entry) => (
                                                <SessionRow
                                                    key={entry.session_id}
                                                    entry={entry}
                                                    studentName={studentName(
                                                        entry,
                                                    )}
                                                />
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="py-6 text-sm leading-5 text-[#5A6A80]">
                                            Tidak ada sesi pada hari yang
                                            dipilih.
                                        </p>
                                    )}
                                </section>

                                <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5 sm:p-6">
                                    <div className="flex items-center justify-between gap-3 border-b border-[#DCE3EC] pb-3">
                                        <h2 className="text-base leading-6 font-semibold text-navy-900">
                                            Verifikasi terakhir
                                        </h2>
                                        <span className="text-xs leading-4 text-[#46566B]">
                                            {recentVerifications.length}{' '}
                                            terverifikasi
                                        </span>
                                    </div>
                                    {recentVerifications.length ? (
                                        <ul>
                                            {recentVerifications.map(
                                                (entry) => (
                                                    <li
                                                        key={entry.session_id}
                                                        className="flex flex-wrap items-center gap-3 border-t border-[#DCE3EC] py-4 first:border-t-0"
                                                    >
                                                        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#E8EEF7] text-sm font-semibold text-navy-800">
                                                            {getLecturerInitials(
                                                                studentName(
                                                                    entry,
                                                                ),
                                                            )}
                                                        </span>
                                                        <span className="min-w-[160px] flex-1">
                                                            <span className="block text-sm leading-5 font-semibold text-[#101B2D]">
                                                                {studentName(
                                                                    entry,
                                                                )}
                                                            </span>
                                                            <span className="block text-xs leading-4 text-[#46566B]">
                                                                {entry.topic}
                                                            </span>
                                                            <span className="block text-xs leading-4 text-[#5A6A80]">
                                                                Sesi{' '}
                                                                {formatShortDate(
                                                                    entry.scheduled_at,
                                                                )}
                                                                {
                                                                    ' · diverifikasi '
                                                                }
                                                                {formatShortDate(
                                                                    entry.note
                                                                        ?.verified_at,
                                                                )}
                                                            </span>
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F4EC] px-2.5 py-1 text-xs font-medium text-[#137444]">
                                                            <Check
                                                                aria-hidden="true"
                                                                className="size-3.5"
                                                            />
                                                            Terverifikasi
                                                        </span>
                                                    </li>
                                                ),
                                            )}
                                        </ul>
                                    ) : (
                                        <p className="py-5 text-sm leading-5 text-[#5A6A80]">
                                            Belum ada catatan terverifikasi.
                                        </p>
                                    )}
                                </section>
                            </div>

                            <aside className="flex min-w-0 flex-col gap-6">
                                <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5 sm:p-6">
                                    <h2 className="text-base leading-6 font-semibold text-navy-900">
                                        Ringkasan minggu
                                    </h2>
                                    <dl className="mt-4 divide-y divide-[#DCE3EC]">
                                        <div className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                                            <dt className="text-sm leading-5 text-[#46566B]">
                                                Sesi minggu ini
                                            </dt>
                                            <dd className="text-sm leading-5 font-semibold text-navy-900">
                                                {weekEntries.length}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 py-2.5">
                                            <dt className="text-sm leading-5 text-[#46566B]">
                                                Menunggu konfirmasi
                                            </dt>
                                            <dd className="text-sm leading-5 font-semibold text-navy-900">
                                                {pendingRequests.length}
                                            </dd>
                                        </div>
                                        <div className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
                                            <dt className="text-sm leading-5 text-[#46566B]">
                                                Catatan menunggu verifikasi
                                            </dt>
                                            <dd className="text-sm leading-5 font-semibold text-navy-900">
                                                {
                                                    entries.filter(
                                                        (entry) =>
                                                            entry.note
                                                                ?.verification_status ===
                                                            'submitted',
                                                    ).length
                                                }
                                            </dd>
                                        </div>
                                    </dl>
                                </section>

                                <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5 sm:p-6">
                                    <div className="flex items-center justify-between gap-3 border-b border-[#DCE3EC] pb-3">
                                        <h2 className="text-base leading-6 font-semibold text-navy-900">
                                            Permintaan menunggu
                                        </h2>
                                        <span className="text-xs leading-4 text-[#46566B]">
                                            {pendingRequests.length}
                                        </span>
                                    </div>
                                    {decisionMutation.isError ? (
                                        <p
                                            role="alert"
                                            className="mt-3 rounded-lg bg-[#FCE9E8] p-3 text-sm text-[#B42318]"
                                        >
                                            Keputusan belum tersimpan. Periksa
                                            koneksi lalu coba lagi.
                                        </p>
                                    ) : null}
                                    {pendingRequests.length ? (
                                        <ul>
                                            {pendingRequests.map((entry) => (
                                                <li
                                                    key={entry.session_id}
                                                    className="border-t border-[#DCE3EC] py-3 first:border-t-0"
                                                >
                                                    <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                        {studentName(entry)}
                                                    </p>
                                                    <p className="mt-1 text-xs leading-4 text-[#5A6A80]">
                                                        {formatLongDate(
                                                            entry.scheduled_at,
                                                        )}
                                                        {' · '}
                                                        {formatTime(
                                                            entry.scheduled_at,
                                                        )}{' '}
                                                        WIB
                                                    </p>
                                                    <p className="mt-1 text-xs leading-4 text-[#46566B]">
                                                        {entry.topic}
                                                    </p>
                                                    <div className="mt-3 flex justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                decisionMutation.isPending
                                                            }
                                                            onClick={() => {
                                                                setRejecting(
                                                                    entry,
                                                                );
                                                                setRejectReason(
                                                                    '',
                                                                );
                                                                decisionMutation.reset();
                                                            }}
                                                            className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE3EC] px-4 text-xs leading-4 font-medium text-[#46566B] hover:bg-[#F5F7FA] disabled:opacity-50"
                                                        >
                                                            Tolak
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                decisionMutation.isPending
                                                            }
                                                            onClick={() =>
                                                                decide(
                                                                    entry,
                                                                    'approved',
                                                                )
                                                            }
                                                            className="inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-4 text-xs leading-4 font-semibold text-white hover:bg-navy-700 disabled:opacity-50"
                                                        >
                                                            {decisionMutation.isPending
                                                                ? 'Menyimpan…'
                                                                : 'Terima'}
                                                        </button>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="py-5 text-sm leading-5 text-[#5A6A80]">
                                            Tidak ada permintaan jadwal yang
                                            menunggu.
                                        </p>
                                    )}
                                </section>
                            </aside>
                        </div>
                    </>
                )}
            </main>

            {rejecting ? (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[#101B2D]/40 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setRejecting(null);
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="reject-session-title"
                        className="w-full max-w-lg rounded-2xl border border-[#DCE3EC] bg-white p-6 shadow-xl"
                    >
                        <h2
                            id="reject-session-title"
                            className="text-lg leading-6 font-semibold text-navy-900"
                        >
                            Tolak permintaan jadwal
                        </h2>
                        <p className="mt-2 text-sm leading-5 text-[#46566B]">
                            Berikan alasan untuk {studentName(rejecting)}.
                        </p>
                        <label
                            htmlFor="reject-session-reason"
                            className="mt-4 block text-sm font-medium text-[#101B2D]"
                        >
                            Alasan penolakan
                        </label>
                        <textarea
                            id="reject-session-reason"
                            value={rejectReason}
                            onChange={(event) =>
                                setRejectReason(event.target.value)
                            }
                            maxLength={1000}
                            rows={4}
                            className="mt-2 w-full resize-y rounded-xl border border-[#BFCBDD] px-3 py-2 text-sm leading-5 text-[#101B2D] focus:border-navy-700 focus:ring-2 focus:ring-navy-100 focus:outline-none"
                        />
                        {decisionMutation.isError ? (
                            <p
                                role="alert"
                                className="mt-2 text-sm text-[#B42318]"
                            >
                                Keputusan belum tersimpan. Coba lagi.
                            </p>
                        ) : null}
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setRejecting(null)}
                                disabled={decisionMutation.isPending}
                                className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE3EC] px-5 text-sm font-medium text-[#46566B] disabled:opacity-50"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={() =>
                                    decide(
                                        rejecting,
                                        'rejected',
                                        rejectReason.trim(),
                                    )
                                }
                                disabled={
                                    !rejectReason.trim() ||
                                    decisionMutation.isPending
                                }
                                className="inline-flex h-10 items-center justify-center rounded-full bg-[#B42318] px-5 text-sm font-semibold text-white disabled:opacity-50"
                            >
                                {decisionMutation.isPending
                                    ? 'Menyimpan…'
                                    : 'Tolak permintaan'}
                            </button>
                        </div>
                    </section>
                </div>
            ) : null}
        </LecturerShell>
    );
};
