import { Head, Link, usePage } from '@inertiajs/react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { StudentStatusPill } from '@/domains/student/components/student-ui-primitives';
import {
    useStudentLogbook,
    useStudentSession,
} from '@/domains/student/hooks/use-student-portal';
import {
    documents as documentsRoute,
    logbook as logbookRoute,
} from '@/routes/student';
import { note as sessionNoteRoute } from '@/routes/student/session';

type Props = {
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

const formatTimeRange = (iso: string, durationMinutes = 30) => {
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

export default function StudentLogbookDetail({ sessionId }: Props) {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const { data: logbookEntries = [], isLoading: loadingLogbook } =
        useStudentLogbook();
    const { data: session, isLoading: loadingSession } =
        useStudentSession(sessionId);

    const entry = logbookEntries.find((item) => item.session_id === sessionId);
    const note = entry?.note ?? null;
    const isLoading = loadingLogbook && loadingSession;

    const logbookHref = logbookRoute({ current_team: teamSlug }).url;
    const documentsHref = documentsRoute({ current_team: teamSlug }).url;
    const editNoteHref = sessionNoteRoute({
        current_team: teamSlug,
        sessionId,
    }).url;

    const isRevisionNeeded = note?.verification_status === 'revision_needed';
    const isVerified = note?.verification_status === 'verified';
    const isDraft = !note || note.verification_status === 'draft';

    const scheduledAt = session?.scheduled_at ?? entry?.scheduled_at;
    const durationMinutes = session?.duration_minutes ?? 30;
    const lecturerName =
        session?.supervision?.lecturer?.name ?? 'Dosen Pembimbing';
    const topic = session?.topic ?? entry?.topic ?? 'Catatan bimbingan';

    return (
        <>
            <Head title="Detail catatan" />
            <StudentSubpageFrame>
                <StudentAppBar title="Detail catatan" backHref={logbookHref} />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    {isLoading ? (
                        <div className="flex flex-col gap-4">
                            <Skeleton className="h-7 w-36 rounded-full" />
                            <Skeleton className="h-8 w-64" />
                            <Skeleton className="h-[140px] w-full rounded-2xl" />
                            <Skeleton className="h-[120px] w-full rounded-2xl" />
                        </div>
                    ) : !entry && !session ? (
                        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center">
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Catatan tidak ditemukan
                            </h2>
                            <Link
                                href={logbookHref}
                                className="inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Kembali ke Logbook
                            </Link>
                        </div>
                    ) : (
                        <>
                            <div>
                                {isVerified ? (
                                    <StudentStatusPill
                                        tone="success"
                                        icon="check"
                                    >
                                        Terverifikasi
                                    </StudentStatusPill>
                                ) : isRevisionNeeded ? (
                                    <StudentStatusPill
                                        tone="warning"
                                        icon="refresh"
                                    >
                                        Perlu perbaikan
                                    </StudentStatusPill>
                                ) : note?.verification_status ===
                                  'submitted' ? (
                                    <StudentStatusPill tone="info" icon="clock">
                                        Menunggu verifikasi
                                    </StudentStatusPill>
                                ) : (
                                    <StudentStatusPill
                                        tone="warning"
                                        icon="alert"
                                    >
                                        Draf catatan
                                    </StudentStatusPill>
                                )}
                            </div>

                            <div className="flex flex-col gap-1">
                                <h2 className="font-display text-[22px] leading-7 font-semibold text-navy-900">
                                    {scheduledAt
                                        ? formatHeadingDate(scheduledAt)
                                        : 'Detail catatan'}
                                </h2>
                                {scheduledAt ? (
                                    <p className="text-sm leading-5 font-medium text-[#5A6A80]">
                                        {formatTimeRange(
                                            scheduledAt,
                                            durationMinutes,
                                        )}
                                    </p>
                                ) : null}
                            </div>

                            <section className="flex flex-col gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                        Dosen pembimbing
                                    </span>
                                    <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                        {lecturerName}
                                    </span>
                                </div>
                                <div className="flex flex-col gap-0.5 border-t border-[#DCE3EC] pt-3">
                                    <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                        Topik bimbingan
                                    </span>
                                    <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                        {topic}
                                    </span>
                                </div>
                                <div className="flex flex-col gap-0.5 border-t border-[#DCE3EC] pt-3">
                                    <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                        Ringkasan pembahasan
                                    </span>
                                    <p className="text-sm leading-5 whitespace-pre-wrap text-[#101B2D]">
                                        {note?.discussion_summary ||
                                            'Belum ada ringkasan pembahasan.'}
                                    </p>
                                </div>
                            </section>

                            <section
                                className={`flex flex-col gap-1.5 rounded-2xl border p-4 ${
                                    isRevisionNeeded
                                        ? 'border-[#F2D593] bg-[#FFF8E6]'
                                        : 'border-[#DCE3EC] bg-white'
                                }`}
                            >
                                <h3 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    {isRevisionNeeded
                                        ? 'Masukan dosen'
                                        : 'Arahan dosen'}
                                </h3>
                                <p className="text-sm leading-5 whitespace-pre-wrap text-[#46566B]">
                                    {note?.lecturer_feedback ||
                                        'Belum ada masukan dari dosen.'}
                                </p>
                            </section>

                            <section className="flex flex-col gap-1.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                <h3 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    Tugas tindak lanjut
                                </h3>
                                <p className="text-sm leading-5 whitespace-pre-wrap text-[#46566B]">
                                    {note?.next_action_plan || '—'}
                                </p>
                            </section>

                            <div className="flex flex-col gap-3 pt-1">
                                {isRevisionNeeded || isDraft ? (
                                    <Link
                                        href={editNoteHref}
                                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                    >
                                        Perbaiki catatan
                                    </Link>
                                ) : (
                                    <Link
                                        href={documentsHref}
                                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                    >
                                        Lihat dokumen terkait
                                    </Link>
                                )}
                                <Link
                                    href={logbookHref}
                                    className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                >
                                    Kembali ke Logbook
                                </Link>
                            </div>
                        </>
                    )}
                </main>
            </StudentSubpageFrame>
        </>
    );
}
