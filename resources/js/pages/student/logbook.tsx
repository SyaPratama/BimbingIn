import { Head, Link, usePage } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { StudentShell } from '@/domains/student/components/student-shell';
import {
    StudentStatusPill,
    type StatusPillTone,
} from '@/domains/student/components/student-ui-primitives';
import {
    useStudentLogbook,
    useStudentSupervisions,
} from '@/domains/student/hooks/use-student-portal';
import type { StudentLogbookEntry } from '@/domains/student/types';
import {
    exportMethod as logbookExportRoute,
    show as logbookDetailRoute,
} from '@/routes/student/logbook';
import { session as sessionRoute } from '@/routes/student';
import { note as sessionNoteRoute } from '@/routes/student/session';

type LogbookFilter = 'all' | 'verified' | 'revision';

const JAKARTA_TZ = 'Asia/Jakarta';
const DEFAULT_MIN_SESSIONS = 8;

const formatDayParts = (iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return { day: '—', month: '', time: '—' };
    }
    const day = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        day: 'numeric',
    }).format(date);
    const month = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        month: 'short',
    }).format(date);
    const time = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    })
        .format(date)
        .replace(':', '.');
    return { day, month, time: `${time} WIB` };
};

const getEntryPill = (
    entry: StudentLogbookEntry,
): {
    label: string;
    tone: StatusPillTone;
    icon: 'check' | 'refresh' | 'alert' | 'clock';
} => {
    const status = entry.note?.verification_status;
    if (status === 'verified') {
        return { label: 'Disetujui', tone: 'success', icon: 'check' };
    }
    if (status === 'revision_needed') {
        return { label: 'Perlu Revisi', tone: 'warning', icon: 'refresh' };
    }
    if (status === 'submitted') {
        return { label: 'Menunggu verifikasi', tone: 'info', icon: 'clock' };
    }
    return { label: 'Menunggu catatan', tone: 'warning', icon: 'alert' };
};

export default function StudentLogbook() {
    const { props } = usePage<any>();
    const user = props.auth?.user ?? {};
    const userName = user.name ?? props.userName ?? 'Mahasiswa';
    const department =
        user.department && user.department !== 'Unassigned'
            ? user.department
            : null;
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const [filter, setFilter] = useState<LogbookFilter>('all');

    const {
        data: logbookEntries = [],
        isLoading,
        isError,
        refetch,
    } = useStudentLogbook();
    const { data: supervisions = [] } = useStudentSupervisions();

    const lecturerBySupervision = useMemo(() => {
        const map = new Map<string, string>();
        supervisions.forEach((item) => {
            map.set(item.id, item.lecturer.name);
        });
        return map;
    }, [supervisions]);

    const minSessions =
        supervisions.find((s) => s.status === 'active')?.minimum_sessions ??
        supervisions[0]?.minimum_sessions ??
        DEFAULT_MIN_SESSIONS;

    const counts = useMemo(() => {
        const verified = logbookEntries.filter(
            (e) => e.note?.verification_status === 'verified',
        ).length;
        const revision = logbookEntries.filter(
            (e) => e.note?.verification_status === 'revision_needed',
        ).length;
        return {
            all: logbookEntries.length,
            verified,
            revision,
        };
    }, [logbookEntries]);

    const filteredEntries = useMemo(() => {
        if (filter === 'verified') {
            return logbookEntries.filter(
                (e) => e.note?.verification_status === 'verified',
            );
        }
        if (filter === 'revision') {
            return logbookEntries.filter(
                (e) => e.note?.verification_status === 'revision_needed',
            );
        }
        return logbookEntries;
    }, [logbookEntries, filter]);

    const progressRatio = Math.min(
        100,
        Math.round((counts.verified / Math.max(1, minSessions)) * 100),
    );

    const exportHref = logbookExportRoute({ current_team: teamSlug }).url;
    const headerLabel = [department, userName].filter(Boolean).join(' · ');

    return (
        <>
            <Head title="Logbook" />
            <StudentShell
                userName={userName}
                teamSlug={teamSlug}
                activeTab="logbook"
                header={{
                    label: headerLabel || 'Riwayat bimbingan',
                    title: 'Logbook',
                }}
            >
                <main className="order-2 mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-2 pt-2 pb-6 lg:order-3 lg:max-w-2xl">
                    <section
                        aria-label="Progres bimbingan terverifikasi"
                        className="flex flex-col gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white p-4"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs leading-4 font-semibold text-[#5A6A80]">
                                Bimbingan terverifikasi
                            </span>
                            <span className="text-sm leading-5 font-semibold text-navy-900">
                                {counts.verified} / {minSessions}
                            </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-navy-100">
                            <div
                                className="h-full rounded-full bg-gold-500 transition-all"
                                style={{ width: `${progressRatio}%` }}
                            />
                        </div>
                        <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                            Syarat sidang: minimal {minSessions} bimbingan
                            terverifikasi.
                        </p>
                    </section>

                    <div className="flex flex-col gap-1.5">
                        <Link
                            href={exportHref}
                            className="flex h-12 w-full items-center justify-center rounded-full border border-[#C3CEDD] bg-white px-5 text-[15px] leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                        >
                            Ekspor logbook (PDF)
                        </Link>
                        <p className="px-1 text-xs leading-4 font-medium text-[#5A6A80]">
                            Dilengkapi kop institusi dan QR verifikasi keaslian.
                        </p>
                    </div>

                    <div
                        role="group"
                        aria-label="Filter catatan logbook"
                        className="flex rounded-full bg-navy-050 p-1"
                    >
                        {(
                            [
                                {
                                    value: 'all',
                                    label: `Semua (${counts.all})`,
                                },
                                {
                                    value: 'verified',
                                    label: `Terverifikasi (${counts.verified})`,
                                },
                                {
                                    value: 'revision',
                                    label: `Perbaikan (${counts.revision})`,
                                },
                            ] as const
                        ).map((tab) => {
                            const active = filter === tab.value;
                            return (
                                <button
                                    key={tab.value}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => setFilter(tab.value)}
                                    className={`flex-1 rounded-full px-2 py-2 text-center text-xs leading-4 whitespace-nowrap transition-colors ${
                                        active
                                            ? 'bg-navy-800 font-semibold text-white'
                                            : 'font-medium text-[#46566B] hover:text-navy-800'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </div>

                    <h2 className="font-display text-[17px] leading-6 font-semibold text-navy-900">
                        Riwayat bimbingan
                    </h2>

                    {isLoading ? (
                        <div
                            aria-busy="true"
                            aria-label="Memuat logbook"
                            className="flex flex-col gap-3"
                        >
                            <Skeleton className="h-[84px] w-full rounded-2xl" />
                            <Skeleton className="h-[84px] w-full rounded-2xl" />
                            <Skeleton className="h-[84px] w-full rounded-2xl" />
                        </div>
                    ) : isError ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h3 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat logbook
                            </h3>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : logbookEntries.length === 0 ? (
                        <div className="rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center">
                            <h3 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Belum ada riwayat bimbingan
                            </h3>
                            <p className="mt-1 text-xs leading-4 text-[#5A6A80]">
                                Catatan sesi bimbinganmu akan muncul di sini
                                setelah menyelesaikan sesi yang telah disetujui
                                dosen.
                            </p>
                        </div>
                    ) : filteredEntries.length === 0 ? (
                        <div className="rounded-2xl border border-[#DCE3EC] bg-white px-4 py-6 text-center text-xs leading-4 font-medium text-[#5A6A80]">
                            Tidak ada catatan pada filter ini.
                        </div>
                    ) : (
                        <ul className="flex flex-col gap-3">
                            {filteredEntries.map((entry) => {
                                const parts = formatDayParts(
                                    entry.scheduled_at,
                                );
                                const pill = getEntryPill(entry);
                                const lecturerName =
                                    lecturerBySupervision.get(
                                        entry.supervision_id,
                                    ) ?? 'Dosen Pembimbing';
                                const canWriteNoteNow =
                                    entry.session_status === 'approved' &&
                                    new Date(entry.scheduled_at).getTime() <=
                                        Date.now();
                                const targetHref = entry.note
                                    ? logbookDetailRoute({
                                          current_team: teamSlug,
                                          sessionId: entry.session_id,
                                      }).url
                                    : canWriteNoteNow
                                      ? sessionNoteRoute({
                                            current_team: teamSlug,
                                            sessionId: entry.session_id,
                                        }).url
                                      : sessionRoute({
                                            current_team: teamSlug,
                                            sessionId: entry.session_id,
                                        }).url;

                                return (
                                    <li
                                        key={entry.session_id}
                                        className="flex items-start gap-3"
                                    >
                                        <div className="flex w-10 shrink-0 flex-col items-start pt-2">
                                            <span className="font-display text-[17px] leading-5 font-semibold text-navy-900">
                                                {parts.day}
                                            </span>
                                            <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                                {parts.month}
                                            </span>
                                        </div>

                                        <Link
                                            href={targetHref}
                                            className="flex min-w-0 flex-1 flex-col gap-1.5 rounded-2xl border border-[#DCE3EC] bg-white p-3.5 transition-colors hover:border-navy-600/40 hover:bg-navy-050/40"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <h3 className="min-w-0 flex-1 text-sm leading-5 font-semibold text-[#101B2D]">
                                                    {entry.topic}
                                                </h3>
                                                <StudentStatusPill
                                                    tone={pill.tone}
                                                    icon={pill.icon}
                                                    className="shrink-0"
                                                >
                                                    {pill.label}
                                                </StudentStatusPill>
                                            </div>
                                            <p className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                                                {lecturerName} · {parts.time}
                                            </p>
                                            {entry.note?.discussion_summary ? (
                                                <p className="line-clamp-2 text-xs leading-4 text-[#46566B]">
                                                    {
                                                        entry.note
                                                            .discussion_summary
                                                    }
                                                </p>
                                            ) : null}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </main>
            </StudentShell>
        </>
    );
}
