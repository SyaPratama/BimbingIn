import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import { lecturerSessionNotePreview } from '../fixtures/lecturer-session-note-preview';
import { useLecturerStudentsPage } from '../hooks/use-lecturer-portal';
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
    sessionId: string;
};

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat catatan sesi"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8"
    >
        <div className="flex flex-col gap-2">
            <Skeleton className="h-4 w-44 bg-navy-050" />
            <Skeleton className="h-8 w-64 bg-navy-050" />
            <Skeleton className="h-5 w-72 max-w-full bg-navy-050" />
        </div>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)]">
            <Skeleton className="h-[560px] rounded-2xl bg-navy-050" />
            <Skeleton className="h-64 rounded-2xl bg-navy-050" />
        </div>
    </main>
);

const StateMessage = ({
    title,
    description,
    onRetry,
    backHref,
}: {
    title: string;
    description: string;
    onRetry?: () => void;
    backHref: string;
}) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role={onRetry ? 'alert' : undefined}
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
        >
            <h1 className="type-heading-h3 text-navy-900">{title}</h1>
            <p className="text-sm leading-5 text-[#5A6A80]">{description}</p>
            {onRetry ? (
                <button
                    type="button"
                    onClick={onRetry}
                    className="mt-1 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                >
                    Coba lagi
                </button>
            ) : null}
            <Link
                href={backHref}
                className="mt-1 inline-flex h-10 items-center justify-center rounded-full border border-[#BFCBDD] px-5 text-sm leading-5 font-semibold text-navy-800"
            >
                Kembali ke beranda
            </Link>
        </section>
    </main>
);

const PrototypeNotice = () => (
    <p
        role="note"
        className="rounded-xl border border-[#EADDA8] bg-gold-100 px-4 py-3 text-xs leading-4 font-medium text-navy-800"
    >
        {lecturerSessionNotePreview.notice}
    </p>
);

const ResultScreen = ({
    studentName,
    sessionLabel,
    topic,
    teamSlug,
}: {
    studentName: string;
    sessionLabel: string;
    topic: string;
    teamSlug: string;
}) => (
    <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <header className="flex flex-col gap-1">
            <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                CATATAN BIMBINGAN
            </p>
            <h1 className="type-heading-h1 text-navy-900">Isi catatan sesi</h1>
            <p className="text-sm leading-5 text-[#46566B]">
                {studentName} · {sessionLabel}
            </p>
        </header>
        <section className="mx-auto w-full max-w-[760px] rounded-2xl border border-[#DCE3EC] bg-white p-6 sm:p-8">
            <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-[#EFF4FA] text-[#214B82]">
                <span aria-hidden="true" className="text-3xl font-semibold">
                    ✓
                </span>
            </span>
            <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                TERKIRIM · SIMULASI
            </p>
            <h2 className="mt-3 text-2xl leading-8 font-bold text-[#101B2D] sm:text-[32px] sm:leading-10">
                Catatan sesi terkirim
            </h2>
            <p className="mt-4 text-base leading-6 text-[#46566B]">
                Catatan bimbingan {studentName} masuk ke tampilan antrean
                verifikasi. Status ini hanya simulasi dan belum disimpan.
            </p>
            <dl className="mt-4 grid gap-3 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] p-4 sm:grid-cols-[170px_minmax(0,1fr)]">
                <dt className="text-xs leading-4 text-[#5A6A80]">Mahasiswa</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {studentName}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Sesi</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {sessionLabel}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Topik</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {topic}
                </dd>
                <dt className="text-xs leading-4 text-[#5A6A80]">Status</dt>
                <dd className="text-sm leading-5 font-semibold text-[#101B2D]">
                    Menunggu verifikasi
                </dd>
            </dl>
            <div className="mt-4">
                <PrototypeNotice />
            </div>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                    href={`/${teamSlug}/dashboard`}
                    className="inline-flex h-12 min-w-52 items-center justify-center rounded-full bg-navy-800 px-6 text-sm font-semibold text-white"
                >
                    Kembali ke dashboard
                </Link>
                <Link
                    href={`/${teamSlug}/lecturer/logbook`}
                    className="inline-flex h-12 min-w-48 items-center justify-center rounded-full border border-[#BFCBDD] px-6 text-sm font-semibold text-navy-800"
                >
                    Lihat logbook
                </Link>
            </div>
        </section>
    </main>
);

export const LecturerSessionNotePage = ({
    userName,
    department = null,
    teamSlug,
    sessionId,
}: Props) => {
    const [discussionSummary, setDiscussionSummary] = useState('');
    const [followUpTasks, setFollowUpTasks] = useState('');
    const [studentGuidance, setStudentGuidance] = useState('');
    const [submitted, setSubmitted] = useState(false);
    const { data, isPending, isError, refetch } = useLecturerStudentsPage();
    const initials = getLecturerInitials(userName);
    const roleLabel = getLecturerRoleLabel(department);
    const backHref = `/${teamSlug}/dashboard`;

    if (isPending) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="beranda"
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
                activeItem="beranda"
            >
                <StateMessage
                    title="Gagal memuat sesi"
                    description="Periksa koneksi lalu coba lagi."
                    onRetry={() => void refetch()}
                    backHref={backHref}
                />
            </LecturerShell>
        );
    }

    const entry = data.logbook.find((item) => item.session_id === sessionId);

    if (!entry || entry.session_status !== 'completed' || entry.note !== null) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="beranda"
            >
                <StateMessage
                    title="Sesi tidak tersedia untuk dicatat"
                    description="Sesi ini tidak ditemukan, belum selesai, atau sudah memiliki catatan."
                    backHref={backHref}
                />
            </LecturerShell>
        );
    }

    const student = data.students.find(
        (item) => item.supervision_id === entry.supervision_id,
    );
    const studentName = student?.student.name ?? 'Mahasiswa bimbingan';
    const sessionLabel = `${formatLongDate(entry.scheduled_at)} · ${formatTime(entry.scheduled_at)} WIB`;
    const supervisionEntries = data.logbook.filter(
        (item) => item.supervision_id === entry.supervision_id,
    );
    const nextSession = supervisionEntries
        .filter(
            (item) =>
                Date.parse(item.scheduled_at) > Date.now() &&
                ['pending', 'approved', 'rescheduled'].includes(
                    item.session_status,
                ),
        )
        .sort(
            (left, right) =>
                Date.parse(left.scheduled_at) - Date.parse(right.scheduled_at),
        )[0];

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="beranda"
        >
            {submitted ? (
                <ResultScreen
                    studentName={studentName}
                    sessionLabel={sessionLabel}
                    topic={entry.topic}
                    teamSlug={teamSlug}
                />
            ) : (
                <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                    <header className="flex flex-col gap-1">
                        <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                            CATATAN BIMBINGAN
                        </p>
                        <h1 className="type-heading-h1 text-navy-900">
                            Isi catatan sesi
                        </h1>
                        <p className="text-sm leading-5 text-[#46566B]">
                            {studentName} · Sesi {sessionLabel}
                        </p>
                        <p className="text-sm leading-5 text-[#46566B]">
                            Topik: {entry.topic}
                        </p>
                    </header>
                    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(300px,0.9fr)]">
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                setSubmitted(true);
                            }}
                            className="flex min-w-0 flex-col gap-5 rounded-2xl border border-[#DCE3EC] bg-white p-5 sm:p-6"
                        >
                            <div className="flex flex-wrap items-start gap-3">
                                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">
                                    {getLecturerInitials(studentName)}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <h2 className="text-base leading-6 font-semibold text-[#101B2D]">
                                        {studentName}
                                    </h2>
                                    <p className="text-xs leading-4 text-[#5A6A80]">
                                        {student?.student.identity_number
                                            ? `NIM ${student.student.identity_number}`
                                            : 'Mahasiswa bimbingan'}
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-2.5 py-1 text-xs leading-4 font-semibold text-[#8A5200]">
                                    <span
                                        aria-hidden="true"
                                        className="size-1.5 rounded-full bg-current"
                                    />
                                    Menunggu catatan
                                </span>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="session-note-summary"
                                    className="text-xs leading-4 font-semibold text-navy-700"
                                >
                                    Ringkasan bimbingan
                                </label>
                                <textarea
                                    id="session-note-summary"
                                    required
                                    rows={4}
                                    value={discussionSummary}
                                    onChange={(event) =>
                                        setDiscussionSummary(event.target.value)
                                    }
                                    placeholder={
                                        lecturerSessionNotePreview.discussionSummary
                                    }
                                    className="w-full resize-y rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#7A8798] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="session-note-follow-up"
                                    className="text-xs leading-4 font-semibold text-navy-700"
                                >
                                    Tugas tindak lanjut
                                </label>
                                <textarea
                                    id="session-note-follow-up"
                                    required
                                    rows={3}
                                    value={followUpTasks}
                                    onChange={(event) =>
                                        setFollowUpTasks(event.target.value)
                                    }
                                    placeholder={
                                        lecturerSessionNotePreview.followUpTasks
                                    }
                                    className="w-full resize-y rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#7A8798] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="session-note-guidance"
                                    className="text-xs leading-4 font-semibold text-navy-700"
                                >
                                    Arahan untuk mahasiswa
                                </label>
                                <textarea
                                    id="session-note-guidance"
                                    required
                                    rows={3}
                                    value={studentGuidance}
                                    onChange={(event) =>
                                        setStudentGuidance(event.target.value)
                                    }
                                    placeholder={
                                        lecturerSessionNotePreview.studentGuidance
                                    }
                                    className="w-full resize-y rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#7A8798] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <p className="text-xs leading-4 font-semibold text-navy-700">
                                    Kehadiran
                                </p>
                                <p className="rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D]">
                                    Sesi selesai ·{' '}
                                    {formatLongDate(entry.scheduled_at)}
                                </p>
                            </div>
                            <PrototypeNotice />
                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <button
                                    type="submit"
                                    className="inline-flex h-12 min-w-56 items-center justify-center rounded-full bg-navy-800 px-6 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                >
                                    Kirim catatan (simulasi)
                                </button>
                                <Link
                                    href={backHref}
                                    className="inline-flex h-12 items-center justify-center rounded-full px-5 text-sm font-semibold text-navy-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                >
                                    Batal
                                </Link>
                            </div>
                        </form>

                        <aside className="flex min-w-0 flex-col gap-4">
                            <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5">
                                <h2 className="text-base leading-6 font-semibold text-navy-900">
                                    Konteks mahasiswa
                                </h2>
                                <dl className="mt-4 flex flex-col gap-3 text-xs leading-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <dt className="text-[#5A6A80]">
                                            Bimbingan terverifikasi
                                        </dt>
                                        <dd className="font-semibold text-navy-800">
                                            {student?.verified_sessions ?? 0}
                                            {supervisionEntries.length
                                                ? ` / ${supervisionEntries.length}`
                                                : ''}
                                        </dd>
                                    </div>
                                    <div className="flex items-start justify-between gap-4">
                                        <dt className="text-[#5A6A80]">
                                            Sesi terakhir
                                        </dt>
                                        <dd className="text-right font-semibold text-navy-800">
                                            {formatShortDate(
                                                student?.last_guidance_at,
                                            )}
                                        </dd>
                                    </div>
                                    <div className="flex items-start justify-between gap-4">
                                        <dt className="text-[#5A6A80]">
                                            Sesi berikutnya
                                        </dt>
                                        <dd className="text-right font-semibold text-navy-800">
                                            {nextSession
                                                ? formatShortDate(
                                                      nextSession.scheduled_at,
                                                  )
                                                : 'Belum dijadwalkan'}
                                        </dd>
                                    </div>
                                </dl>
                            </section>
                            <section className="rounded-2xl border border-[#DCE3EC] bg-[#F0F4FA] p-5">
                                <h2 className="text-base leading-6 font-semibold text-navy-800">
                                    Setelah dikirim
                                </h2>
                                <p className="mt-2 text-sm leading-5 text-[#46566B]">
                                    Catatan masuk antrean verifikasi dosen.
                                    Mahasiswa dapat melihat status di logbook
                                    setelah catatan ditinjau.
                                </p>
                            </section>
                            <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5">
                                <h2 className="text-base leading-6 font-semibold text-navy-900">
                                    Lampiran sesi
                                </h2>
                                <p className="mt-2 text-sm leading-5 text-[#5A6A80]">
                                    Belum ada lampiran sesi.
                                </p>
                            </section>
                        </aside>
                    </div>
                </main>
            )}
        </LecturerShell>
    );
};
