import { Head, Link, usePage } from '@inertiajs/react';
import { Calendar, Clock, Loader2, MapPin, Video } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { StudentShell } from '@/domains/student/components/student-shell';
import {
    StudentConfirmationView,
    StudentStatusPill,
    type StatusPillTone,
} from '@/domains/student/components/student-ui-primitives';
import {
    useStudentLogbook,
    useStudentSessions,
} from '@/domains/student/hooks/use-student-portal';
import { cancelStudentSession } from '@/domains/student/services/student-portal-service';
import type { StudentSession } from '@/domains/student/types';
import { getSessionStatusLabel } from '@/domains/student/utils/student-session-view';
import { session as sessionRoute } from '@/routes/student';
import { create as scheduleCreateRoute } from '@/routes/student/schedule';
import {
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';
import { useQueryClient } from '@tanstack/react-query';

type ScheduleTab = 'upcoming' | 'pending' | 'history';

const JAKARTA_TZ = 'Asia/Jakarta';

const formatShortSessionTime = (scheduledAt: string) => {
    const date = new Date(scheduledAt);
    if (Number.isNaN(date.getTime())) {
        return '—';
    }
    const day = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    }).format(date);
    const time = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(date);
    return `${day} · ${time} WIB`;
};

const formatMonthGroup = (scheduledAt: string) => {
    const date = new Date(scheduledAt);
    if (Number.isNaN(date.getTime())) {
        return 'Riwayat';
    }
    return new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        month: 'long',
        year: 'numeric',
    }).format(date);
};

const getSessionPill = (
    session: StudentSession,
    isVerifiedNote: boolean,
): {
    label: string;
    tone: StatusPillTone;
    icon: 'clock' | 'check' | 'x' | 'alert';
} => {
    if (isVerifiedNote) {
        return { label: 'Terverifikasi', tone: 'success', icon: 'check' };
    }
    switch (session.status) {
        case 'approved':
            return { label: 'Dijadwalkan', tone: 'info', icon: 'clock' };
        case 'pending':
            return { label: 'Diajukan', tone: 'info', icon: 'clock' };
        case 'completed':
            return { label: 'Selesai', tone: 'success', icon: 'check' };
        case 'rejected':
            return { label: 'Ditolak', tone: 'danger', icon: 'x' };
        case 'cancelled':
            return { label: 'Dibatalkan', tone: 'neutral', icon: 'x' };
        case 'expired':
            return { label: 'Kedaluwarsa', tone: 'warning', icon: 'alert' };
        default:
            return {
                label: getSessionStatusLabel(session.status),
                tone: 'info',
                icon: 'clock',
            };
    }
};

const SessionCard = ({
    session,
    teamSlug,
    isVerifiedNote,
    prefixLabel,
}: {
    session: StudentSession;
    teamSlug: string;
    isVerifiedNote: boolean;
    prefixLabel?: string;
}) => {
    const pill = getSessionPill(session, isVerifiedNote);
    const placeLabel =
        session.mode === 'online'
            ? `Daring · ${session.location_or_url || 'Tautan menyusul'}`
            : session.location_or_url || 'Tatap muka';

    return (
        <Link
            href={
                sessionRoute({
                    current_team: teamSlug,
                    sessionId: session.id,
                }).url
            }
            className="flex flex-col gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white p-4 transition-colors hover:border-navy-600/40 hover:bg-navy-050/40"
        >
            <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs leading-4 font-semibold text-navy-800">
                    {prefixLabel ??
                        formatShortSessionTime(session.scheduled_at)}
                </p>
                <StudentStatusPill tone={pill.tone} icon={pill.icon}>
                    {pill.label}
                </StudentStatusPill>
            </div>
            <h3 className="text-[15px] leading-5 font-semibold text-[#101B2D]">
                {session.topic}
            </h3>
            <p className="text-sm leading-5 font-medium text-[#5A6A80]">
                {session.supervision?.lecturer?.name ?? 'Dosen Pembimbing'}
            </p>
            <p className="flex items-center gap-1.5 text-xs leading-4 font-medium text-[#5A6A80]">
                {session.mode === 'online' ? (
                    <Video aria-hidden="true" className="size-3.5 shrink-0" />
                ) : (
                    <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                )}
                <span className="truncate">
                    {session.status === 'pending'
                        ? `Usulan: ${formatShortSessionTime(session.scheduled_at)}`
                        : placeLabel}
                </span>
            </p>
        </Link>
    );
};

export default function StudentSchedule() {
    const { props } = usePage<any>();
    const userName = props.auth?.user?.name ?? props.userName ?? 'Mahasiswa';
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';
    const queryClient = useQueryClient();

    const [activeTab, setActiveTab] = useState<ScheduleTab>('upcoming');
    const [cancelTarget, setCancelTarget] = useState<StudentSession | null>(
        null,
    );
    const [isCancelling, setIsCancelling] = useState(false);
    const [cancelledSession, setCancelledSession] =
        useState<StudentSession | null>(null);

    const {
        data: sessions = [],
        isLoading,
        isError,
        refetch,
    } = useStudentSessions();
    const { data: logbookEntries = [] } = useStudentLogbook();

    const verifiedSessionIds = useMemo(
        () =>
            new Set(
                logbookEntries
                    .filter(
                        (entry) =>
                            entry.note?.verification_status === 'verified',
                    )
                    .map((entry) => entry.session_id),
            ),
        [logbookEntries],
    );

    const { upcomingSessions, pendingSessions, historyGroups } = useMemo(() => {
        const now = Date.now();
        const upcoming: StudentSession[] = [];
        const pending: StudentSession[] = [];
        const history: StudentSession[] = [];

        sessions.forEach((item) => {
            if (item.status === 'pending') {
                pending.push(item);
                return;
            }

            const scheduledTs = new Date(item.scheduled_at).getTime();
            const isUpcomingStatus =
                item.status === 'approved' || item.status === 'rescheduled';

            if (isUpcomingStatus && scheduledTs >= now) {
                upcoming.push(item);
            } else {
                history.push(item);
            }
        });

        upcoming.sort(
            (a, b) =>
                new Date(a.scheduled_at).getTime() -
                new Date(b.scheduled_at).getTime(),
        );
        pending.sort(
            (a, b) =>
                new Date(b.scheduled_at).getTime() -
                new Date(a.scheduled_at).getTime(),
        );
        history.sort(
            (a, b) =>
                new Date(b.scheduled_at).getTime() -
                new Date(a.scheduled_at).getTime(),
        );

        const groups = new Map<string, StudentSession[]>();
        history.forEach((item) => {
            const label = formatMonthGroup(item.scheduled_at);
            const list = groups.get(label) ?? [];
            list.push(item);
            groups.set(label, list);
        });

        return {
            upcomingSessions: upcoming,
            pendingSessions: pending,
            historyGroups: Array.from(groups.entries()),
        };
    }, [sessions]);

    const createHref = scheduleCreateRoute({ current_team: teamSlug }).url;

    const todayLabel = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    const handleCancelPending = async () => {
        if (!cancelTarget) {
            return;
        }
        setIsCancelling(true);
        try {
            await cancelStudentSession({
                sessionId: cancelTarget.id,
                reason: 'Dibatalkan oleh mahasiswa',
            });
            setCancelledSession(cancelTarget);
            setCancelTarget(null);
            await queryClient.invalidateQueries({
                queryKey: ['student-sessions'],
            });
            await queryClient.invalidateQueries({
                queryKey: ['student-dashboard'],
            });
            toast.success('Permintaan jadwal dibatalkan');
        } catch (error) {
            toast.error(getUserFriendlyMessage(handleApiError(error)));
        } finally {
            setIsCancelling(false);
        }
    };

    if (cancelledSession) {
        return (
            <>
                <Head title="Permintaan dibatalkan" />
                <StudentShell
                    userName={userName}
                    teamSlug={teamSlug}
                    activeTab="schedule"
                    header={{ label: todayLabel, title: 'Jadwal' }}
                >
                    <div className="mx-auto w-full max-w-[430px] flex-1 lg:max-w-2xl">
                        <StudentConfirmationView
                            tone="neutral"
                            icon={
                                <Calendar
                                    aria-hidden="true"
                                    className="size-8"
                                />
                            }
                            title="Permintaan dibatalkan"
                            description="Permintaan jadwal bimbingan sudah ditarik. Kamu bisa mengajukan jadwal baru kapan saja."
                            rows={[
                                {
                                    icon: (
                                        <Clock
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    ),
                                    label: 'Jadwal sebelumnya',
                                    value: formatShortSessionTime(
                                        cancelledSession.scheduled_at,
                                    ),
                                },
                            ]}
                            primaryAction={{
                                label: 'Ajukan jadwal baru',
                                href: createHref,
                            }}
                            secondaryAction={{
                                label: 'Kembali ke Jadwal',
                                onClick: () => setCancelledSession(null),
                            }}
                        />
                    </div>
                </StudentShell>
            </>
        );
    }

    return (
        <>
            <Head title="Jadwal" />
            <StudentShell
                userName={userName}
                teamSlug={teamSlug}
                activeTab="schedule"
                header={{ label: todayLabel, title: 'Jadwal' }}
            >
                <main className="order-2 mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-2 pt-2 pb-6 lg:order-3 lg:max-w-2xl">
                    <div
                        role="tablist"
                        aria-label="Filter jadwal bimbingan"
                        className="flex rounded-full bg-navy-050 p-1"
                    >
                        {(
                            [
                                { id: 'upcoming', label: 'Akan datang' },
                                {
                                    id: 'pending',
                                    label:
                                        pendingSessions.length > 0
                                            ? `Menunggu (${pendingSessions.length})`
                                            : 'Menunggu',
                                },
                                { id: 'history', label: 'Riwayat' },
                            ] as const
                        ).map((tab) => {
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex-1 rounded-full px-2.5 py-2 text-center text-xs leading-4 whitespace-nowrap transition-colors ${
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

                    {isLoading ? (
                        <div
                            aria-busy="true"
                            aria-label="Memuat jadwal"
                            className="flex flex-col gap-3"
                        >
                            <Skeleton className="h-[132px] w-full rounded-2xl" />
                            <Skeleton className="h-[132px] w-full rounded-2xl" />
                        </div>
                    ) : isError ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat jadwal bimbingan
                            </h2>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : activeTab === 'upcoming' ? (
                        <section className="flex flex-col gap-3">
                            <h2 className="font-display text-[17px] leading-6 font-semibold text-navy-900">
                                Akan datang
                            </h2>
                            {upcomingSessions.length === 0 ? (
                                <div className="rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center">
                                    <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                        Belum ada jadwal bimbingan
                                    </p>
                                    <p className="mt-1 text-xs leading-4 text-[#5A6A80]">
                                        Ajukan jadwal baru untuk memulai sesi
                                        bimbingan dengan dosen pembimbing.
                                    </p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3">
                                    {upcomingSessions.map((item) => (
                                        <SessionCard
                                            key={item.id}
                                            session={item}
                                            teamSlug={teamSlug}
                                            isVerifiedNote={verifiedSessionIds.has(
                                                item.id,
                                            )}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : activeTab === 'pending' ? (
                        <section className="flex flex-col gap-3">
                            <h2 className="font-display text-[17px] leading-6 font-semibold text-navy-900">
                                Menunggu jawaban dosen
                            </h2>
                            {pendingSessions.length === 0 ? (
                                <div className="rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center">
                                    <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                        Tidak ada permintaan menunggu
                                    </p>
                                    <p className="mt-1 text-xs leading-4 text-[#5A6A80]">
                                        Semua permintaan jadwalmu sudah diproses
                                        dosen.
                                    </p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-4">
                                    {pendingSessions.map((item) => (
                                        <div
                                            key={item.id}
                                            className="flex flex-col gap-2.5"
                                        >
                                            <SessionCard
                                                session={item}
                                                teamSlug={teamSlug}
                                                isVerifiedNote={false}
                                                prefixLabel="Menunggu persetujuan"
                                            />
                                            <p className="px-1 text-xs leading-4 text-[#5A6A80]">
                                                Dosen belum menjawab. Kamu masih
                                                bisa membatalkan permintaan ini.
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setCancelTarget(item)
                                                }
                                                className="mx-auto rounded-full px-4 py-2 text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                            >
                                                Batalkan permintaan
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    ) : (
                        <section className="flex flex-col gap-4">
                            {historyGroups.length === 0 ? (
                                <div className="rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center">
                                    <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                        Belum ada riwayat jadwal
                                    </p>
                                    <p className="mt-1 text-xs leading-4 text-[#5A6A80]">
                                        Sesi yang telah selesai atau dibatalkan
                                        akan muncul di sini.
                                    </p>
                                </div>
                            ) : (
                                historyGroups.map(([monthLabel, items]) => (
                                    <div
                                        key={monthLabel}
                                        className="flex flex-col gap-3"
                                    >
                                        <h2 className="font-display text-[17px] leading-6 font-semibold text-navy-900">
                                            {monthLabel}
                                        </h2>
                                        <div className="flex flex-col gap-3">
                                            {items.map((item) => (
                                                <SessionCard
                                                    key={item.id}
                                                    session={item}
                                                    teamSlug={teamSlug}
                                                    isVerifiedNote={verifiedSessionIds.has(
                                                        item.id,
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                ))
                            )}
                        </section>
                    )}

                    <div className="pt-1">
                        <Link
                            href={createHref}
                            className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                        >
                            Ajukan jadwal baru
                        </Link>
                    </div>
                </main>
            </StudentShell>

            <Dialog
                open={cancelTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setCancelTarget(null);
                    }
                }}
            >
                <DialogContent className="rounded-[24px] border-[#DCE3EC] p-6 sm:max-w-[390px]">
                    <DialogHeader className="text-left">
                        <DialogTitle className="font-display text-[20px] leading-7 font-semibold text-navy-900">
                            Batalkan permintaan jadwal?
                        </DialogTitle>
                        <DialogDescription className="text-sm leading-5 text-[#5A6A80]">
                            Permintaan bimbingan untuk topik &ldquo;
                            {cancelTarget?.topic}&rdquo; akan dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-2 flex flex-col gap-2.5">
                        <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => void handleCancelPending()}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-full text-[15px] leading-5 font-semibold text-[#A3231B] transition-colors hover:bg-[#FDECEC] disabled:opacity-60"
                        >
                            {isCancelling ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : null}
                            Ya, batalkan permintaan
                        </button>
                        <button
                            type="button"
                            disabled={isCancelling}
                            onClick={() => setCancelTarget(null)}
                            className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                        >
                            Tetap menunggu
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
