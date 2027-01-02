import { Head, Link, usePage } from '@inertiajs/react';
import {
    Building2,
    Calendar,
    Clock,
    Loader2,
    MapPin,
    User,
    Video,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import {
    StudentConfirmationView,
    StudentStatusPill,
    StudentStatusTimeline,
    type StatusPillTone,
    type TimelineStep,
} from '@/domains/student/components/student-ui-primitives';
import {
    useCancelSession,
    useStudentLogbook,
    useStudentSession,
} from '@/domains/student/hooks/use-student-portal';
import { getSupervisionRoleLabel } from '@/domains/student/utils/student-document-view';
import {
    canCancelSession,
    canEditNote,
    getCancellationDeadline,
    getSessionStatusLabel,
} from '@/domains/student/utils/student-session-view';
import {
    logbook as logbookRoute,
    schedule as scheduleRoute,
} from '@/routes/student';
import { show as logbookDetailRoute } from '@/routes/student/logbook';
import { create as scheduleCreateRoute } from '@/routes/student/schedule';
import { note as sessionNoteRoute } from '@/routes/student/session';
import {
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';

type StudentSessionProps = {
    sessionId: string;
};

const JAKARTA_TZ = 'Asia/Jakarta';

const formatHeadingDate = (iso: string) =>
    new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(iso));

const formatTimeRange = (iso: string, durationMinutes: number) => {
    const start = new Date(iso);
    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
    const fmt = (d: Date) =>
        new Intl.DateTimeFormat('id-ID', {
            timeZone: JAKARTA_TZ,
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        })
            .format(d)
            .replace(':', '.');
    return `${fmt(start)} – ${fmt(end)} WIB · ${durationMinutes} menit`;
};

const formatShortDateTime = (iso?: string | null) => {
    if (!iso) {
        return '—';
    }
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
        return '—';
    }
    const date = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(d);
    const time = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    })
        .format(d)
        .replace(':', '.');
    return `${date} · ${time}`;
};

export default function StudentSession({ sessionId }: StudentSessionProps) {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const {
        data: session,
        isLoading,
        isError,
        refetch,
    } = useStudentSession(sessionId);
    const { data: logbookEntries = [] } = useStudentLogbook();
    const cancelMutation = useCancelSession(sessionId);

    const [cancelOpen, setCancelOpen] = useState(false);
    const [cancelReason, setCancelReason] = useState('');
    const [cancelledView, setCancelledView] = useState(false);

    const scheduleHref = scheduleRoute({ current_team: teamSlug }).url;
    const scheduleCreateHref = scheduleCreateRoute({
        current_team: teamSlug,
    }).url;
    const noteHref = sessionNoteRoute({
        current_team: teamSlug,
        sessionId,
    }).url;
    const logbookDetailHref = logbookDetailRoute({
        current_team: teamSlug,
        sessionId,
    }).url;
    const logbookHref = logbookRoute({ current_team: teamSlug }).url;

    const matchingLogbook = logbookEntries.find(
        (entry) => entry.session_id === sessionId,
    );
    const existingNote = matchingLogbook?.note ?? null;

    const handleConfirmCancel = () => {
        cancelMutation.mutate(
            { reason: cancelReason.trim() || 'Dibatalkan oleh mahasiswa' },
            {
                onSuccess: () => {
                    setCancelOpen(false);
                    setCancelledView(true);
                    toast.success('Sesi bimbingan berhasil dibatalkan');
                },
                onError: (error) => {
                    toast.error(getUserFriendlyMessage(handleApiError(error)));
                },
            },
        );
    };

    if (cancelledView) {
        return (
            <>
                <Head title="Permintaan dibatalkan" />
                <StudentSubpageFrame>
                    <StudentAppBar
                        title="Permintaan dibatalkan"
                        backHref={scheduleHref}
                    />
                    <StudentConfirmationView
                        tone="neutral"
                        icon={
                            <Calendar aria-hidden="true" className="size-8" />
                        }
                        title="Bimbingan dibatalkan"
                        description="Jadwal bimbingan sudah dibatalkan dan dosen pembimbing telah diberi tahu."
                        primaryAction={{
                            label: 'Ajukan jadwal baru',
                            href: scheduleCreateHref,
                        }}
                        secondaryAction={{
                            label: 'Kembali ke Jadwal',
                            href: scheduleHref,
                        }}
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    const waitingForNote =
        session &&
        (canEditNote(session, existingNote?.verification_status ?? null) ||
            (session.status === 'completed' &&
                (!existingNote ||
                    existingNote.verification_status === 'draft' ||
                    existingNote.verification_status === 'revision_needed')));

    const statusPill = (() => {
        if (!session) {
            return null;
        }
        if (waitingForNote) {
            return (
                <StudentStatusPill tone="warning" icon="alert">
                    Menunggu catatan
                </StudentStatusPill>
            );
        }
        const toneMap: Record<string, StatusPillTone> = {
            approved: 'info',
            pending: 'info',
            completed: 'success',
            rejected: 'danger',
            cancelled: 'neutral',
            expired: 'warning',
        };
        return (
            <StudentStatusPill
                tone={toneMap[session.status] ?? 'info'}
                icon={session.status === 'completed' ? 'check' : 'clock'}
            >
                {getSessionStatusLabel(session.status)}
            </StudentStatusPill>
        );
    })();

    const timelineSteps: TimelineStep[] = (() => {
        if (!session) {
            return [];
        }
        const noteDeadline = new Date(
            new Date(session.scheduled_at).getTime() + 3 * 24 * 60 * 60 * 1000,
        );

        if (session.status === 'cancelled' || session.status === 'rejected') {
            return [
                {
                    title: 'Diajukan',
                    subtitle: 'Permintaan sesi dikirim',
                    state: 'done',
                },
                {
                    title:
                        session.status === 'cancelled'
                            ? 'Dibatalkan'
                            : 'Ditolak dosen',
                    subtitle:
                        session.status_reason ||
                        formatShortDateTime(session.decided_at),
                    state: 'rejected',
                },
            ];
        }

        if (waitingForNote) {
            return [
                {
                    title: 'Diajukan',
                    subtitle: 'Permintaan diterima sistem',
                    state: 'done',
                },
                {
                    title: 'Dijadwalkan',
                    subtitle: formatShortDateTime(session.decided_at),
                    state: 'done',
                },
                {
                    title: 'Sesi selesai',
                    subtitle: formatShortDateTime(session.scheduled_at),
                    state: 'done',
                },
                {
                    title: 'Menunggu catatan',
                    subtitle: `Batas ${formatShortDateTime(noteDeadline.toISOString())}`,
                    state: 'pending',
                },
            ];
        }

        return [
            {
                title: 'Diajukan',
                subtitle: 'Permintaan sesi dikirim',
                state: 'done',
            },
            {
                title: 'Dijadwalkan',
                subtitle:
                    session.status === 'pending'
                        ? 'Menunggu persetujuan dosen'
                        : formatShortDateTime(session.decided_at),
                state: session.status === 'pending' ? 'pending' : 'done',
            },
            {
                title: existingNote ? 'Catatan dikirim' : 'Menunggu catatan',
                subtitle: existingNote
                    ? formatShortDateTime(
                          existingNote.verified_at ?? existingNote.submitted_at,
                      )
                    : 'Setelah sesi selesai',
                state: existingNote ? 'done' : 'pending',
            },
        ];
    })();

    const cancelDeadline = session ? getCancellationDeadline(session) : null;
    const isCancellable = session ? canCancelSession(session) : false;

    return (
        <>
            <Head title="Detail bimbingan" />
            <StudentSubpageFrame>
                <StudentAppBar
                    title="Detail bimbingan"
                    backHref={scheduleHref}
                />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    {isLoading ? (
                        <div
                            aria-busy="true"
                            aria-label="Memuat detail sesi"
                            className="flex flex-col gap-4"
                        >
                            <Skeleton className="h-7 w-36 rounded-full" />
                            <Skeleton className="h-8 w-64" />
                            <Skeleton className="h-[240px] w-full rounded-2xl" />
                            <Skeleton className="h-[140px] w-full rounded-2xl" />
                        </div>
                    ) : isError || !session ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat detail bimbingan
                            </h2>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center justify-between gap-2">
                                {statusPill}
                                <span className="font-mono text-xs leading-4 font-medium text-[#5A6A80]">
                                    BIM-{session.id.slice(0, 8).toUpperCase()}
                                </span>
                            </div>

                            <div className="flex flex-col gap-1">
                                <h2 className="font-display text-[22px] leading-7 font-semibold text-navy-900">
                                    {formatHeadingDate(session.scheduled_at)}
                                </h2>
                                <p className="text-sm leading-5 font-medium text-[#5A6A80]">
                                    {formatTimeRange(
                                        session.scheduled_at,
                                        session.duration_minutes,
                                    )}
                                </p>
                            </div>

                            <section className="flex flex-col gap-3.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                <div className="flex items-start gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                        <Building2
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                            Mode
                                        </span>
                                        <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                            {session.mode === 'online'
                                                ? 'Daring (Online)'
                                                : 'Tatap muka'}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                        <MapPin
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                            Lokasi
                                        </span>
                                        <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                            {session.mode === 'offline'
                                                ? session.location_or_url || '—'
                                                : 'Sesi daring'}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                        <User
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="flex min-w-0 flex-1 items-center justify-between gap-2">
                                        <div className="flex min-w-0 flex-col gap-0.5">
                                            <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                                Dosen pembimbing
                                            </span>
                                            <span className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                                {session.supervision?.lecturer
                                                    ?.name ??
                                                    'Dosen Pembimbing'}
                                            </span>
                                        </div>
                                        {session.supervision?.role_type ? (
                                            <span className="shrink-0 text-xs leading-4 font-medium text-[#5A6A80]">
                                                {getSupervisionRoleLabel(
                                                    session.supervision
                                                        .role_type,
                                                )}
                                            </span>
                                        ) : null}
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                        <Video
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                            Tautan
                                        </span>
                                        <span className="text-sm leading-5 font-semibold break-all text-[#101B2D]">
                                            {session.mode === 'online'
                                                ? session.location_or_url ||
                                                  'Tautan belum tersedia'
                                                : 'Belum ada tautan (sesi tatap muka)'}
                                        </span>
                                    </div>
                                </div>

                                <div className="border-t border-[#DCE3EC] pt-3">
                                    <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                        Topik
                                    </span>
                                    <p className="mt-0.5 text-sm leading-5 font-semibold text-[#101B2D]">
                                        {session.topic}
                                    </p>
                                    {session.agenda_notes ? (
                                        <p className="mt-1 text-xs leading-4 text-[#5A6A80]">
                                            {session.agenda_notes}
                                        </p>
                                    ) : null}
                                </div>
                            </section>

                            <StudentStatusTimeline steps={timelineSteps} />

                            <aside className="flex items-start gap-2.5 rounded-xl bg-[#EEF3F9] p-3.5 text-xs leading-4 font-medium text-[#46566B]">
                                <Clock
                                    aria-hidden="true"
                                    className="mt-0.5 size-4 shrink-0 text-navy-800"
                                />
                                <p>
                                    Catatan bisa diisi setelah sesi dimulai.
                                    Hanya sesi dengan catatan terverifikasi yang
                                    dihitung untuk syarat sidang.
                                </p>
                            </aside>

                            <div className="flex flex-col gap-3 pt-1">
                                {waitingForNote ? (
                                    <Link
                                        href={noteHref}
                                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                    >
                                        Isi catatan
                                    </Link>
                                ) : existingNote ? (
                                    <Link
                                        href={logbookDetailHref}
                                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                    >
                                        Lihat catatan di Logbook
                                    </Link>
                                ) : (
                                    <Link
                                        href={scheduleCreateHref}
                                        className="flex h-12 w-full items-center justify-center rounded-full border border-[#C3CEDD] bg-white px-5 text-[15px] leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                    >
                                        Jadwalkan ulang
                                    </Link>
                                )}

                                {isCancellable ? (
                                    <button
                                        type="button"
                                        onClick={() => setCancelOpen(true)}
                                        className="mx-auto rounded-full px-5 py-2.5 text-[15px] leading-5 font-semibold text-[#A3231B] transition-colors hover:bg-[#A3231B]/5"
                                    >
                                        Batalkan bimbingan
                                    </button>
                                ) : null}

                                {cancelDeadline ? (
                                    <p className="text-center text-xs leading-4 text-[#5A6A80]">
                                        Batas pembatalan:{' '}
                                        {formatShortDateTime(
                                            cancelDeadline.toISOString(),
                                        )}{' '}
                                        WIB.
                                    </p>
                                ) : null}

                                {!waitingForNote && !existingNote ? (
                                    <Link
                                        href={logbookHref}
                                        className="text-center text-xs leading-4 font-semibold text-navy-700 hover:underline"
                                    >
                                        Buka riwayat logbook
                                    </Link>
                                ) : null}
                            </div>
                        </>
                    )}
                </main>
            </StudentSubpageFrame>

            <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
                <DialogContent className="rounded-[24px] border-[#DCE3EC] p-6 sm:max-w-[390px]">
                    <DialogHeader className="text-left">
                        <DialogTitle className="font-display text-[20px] leading-7 font-semibold text-navy-900">
                            Batalkan bimbingan ini?
                        </DialogTitle>
                        <DialogDescription className="text-sm leading-5 text-[#5A6A80]">
                            Dosen pembimbing akan menerima notifikasi bahwa sesi
                            ini dibatalkan.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-1 flex flex-col gap-3">
                        <textarea
                            rows={2}
                            value={cancelReason}
                            onChange={(event) =>
                                setCancelReason(event.target.value)
                            }
                            placeholder="Alasan pembatalan (opsional)"
                            className="w-full rounded-xl border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#101B2D] placeholder:text-[#5A6A80]"
                        />
                        <button
                            type="button"
                            disabled={cancelMutation.isPending}
                            onClick={handleConfirmCancel}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-full text-[15px] leading-5 font-semibold text-[#A3231B] transition-colors hover:bg-[#FDECEC] disabled:opacity-60"
                        >
                            {cancelMutation.isPending ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : null}
                            Ya, batalkan bimbingan
                        </button>
                        <button
                            type="button"
                            disabled={cancelMutation.isPending}
                            onClick={() => setCancelOpen(false)}
                            className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                        >
                            Kembali
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
