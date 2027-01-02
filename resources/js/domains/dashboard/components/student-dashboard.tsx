import { Link } from '@inertiajs/react';
import { BookOpen, Calendar, Clock, UserPlus } from 'lucide-react';
import chevronRightIcon from '@/assets/dashboard/chevron-right.svg';
import chipCalendarIcon from '@/assets/dashboard/chip-calendar.svg';
import menuBookIcon from '@/assets/dashboard/menu-book.svg';
import menuCalendarIcon from '@/assets/dashboard/menu-calendar.svg';
import menuDocumentIcon from '@/assets/dashboard/menu-document.svg';
import menuUsersIcon from '@/assets/dashboard/menu-users.svg';
import { Skeleton } from '@/components/ui/skeleton';
import { StudentShell } from '@/domains/student/components/student-shell';
import {
    StudentBulletChecklist,
    StudentStatusPill,
} from '@/domains/student/components/student-ui-primitives';
import { useStudentSupervisionApplications } from '@/domains/student/hooks/use-student-portal';
import {
    documents as documentsRoute,
    help as helpRoute,
    logbook as logbookRoute,
    schedule as scheduleRoute,
    session as sessionRoute,
    supervisor as supervisorRoute,
} from '@/routes/student';
import { show as documentShowRoute } from '@/routes/student/documents';
import { create as scheduleCreateRoute } from '@/routes/student/schedule';
import { index as applicationsIndexRoute } from '@/routes/student/supervision-applications';
import { index as supervisorsIndexRoute } from '@/routes/student/supervisors';
import { useStudentDashboard } from '../hooks/use-student-dashboard';
import {
    buildStudentDashboardView,
    type StudentDashboardView,
} from '../utils/student-dashboard-view';

type Props = {
    userName: string;
    teamSlug: string;
};

type NearestSessionView = NonNullable<StudentDashboardView['nearestSession']>;

const NextSessionBanner = ({
    session,
    teamSlug,
    className = '',
}: {
    session: NearestSessionView | null;
    teamSlug: string;
    className?: string;
}) => {
    if (!session) {
        return (
            <section
                aria-label="Bimbingan berikutnya"
                className={`flex min-h-[140px] flex-col justify-center gap-2.5 rounded-[24px] bg-navy-800 p-[18px] lg:min-h-[184px] lg:p-6 ${className}`}
            >
                <p className="text-[11px] leading-4 font-semibold tracking-[0.08em] text-gold-100 uppercase">
                    Bimbingan berikutnya
                </p>
                <h2 className="type-heading-h3 text-white">
                    Belum ada jadwal bimbingan
                </h2>
                <p className="text-sm leading-5 font-medium text-navy-100">
                    Sesi bimbingan berikutnya akan muncul di sini.
                </p>
                <div className="pt-1">
                    <Link
                        href={
                            scheduleCreateRoute({ current_team: teamSlug }).url
                        }
                        className="inline-flex h-10 items-center justify-center rounded-full bg-gold-500 px-5 text-sm leading-5 font-semibold text-navy-900 transition-opacity hover:opacity-95"
                    >
                        Ajukan jadwal
                    </Link>
                </div>
            </section>
        );
    }

    return (
        <section
            aria-label="Bimbingan berikutnya"
            className={`flex flex-col justify-between gap-2.5 rounded-[24px] bg-navy-800 p-[18px] lg:min-h-[184px] lg:p-6 ${className}`}
        >
            <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] leading-4 font-semibold tracking-[0.08em] text-gold-100 uppercase">
                    Bimbingan berikutnya
                </p>
                {session.countdownLabel ? (
                    <p className="shrink-0 text-xs leading-4 font-semibold text-gold-500">
                        {session.countdownLabel}
                    </p>
                ) : null}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
                <h2 className="type-heading-h3 text-white">{session.topic}</h2>
                <p className="text-sm leading-5 font-semibold text-white">
                    {session.scheduleLabel}
                </p>
                <p className="truncate text-sm leading-5 font-medium text-navy-100">
                    {session.metaLabel}
                </p>
            </div>
            <div className="mt-1.5 flex min-w-0 items-center gap-3">
                <span className="inline-flex h-8 max-w-[150px] min-w-0 items-center gap-1.5 rounded-full bg-gold-100 px-3 text-xs leading-4 font-semibold text-navy-900">
                    <img
                        src={chipCalendarIcon}
                        alt=""
                        className="size-[13px] shrink-0"
                        draggable={false}
                    />
                    <span className="truncate">{session.statusLabel}</span>
                </span>
                <span className="flex-1" />
                <Link
                    href={
                        sessionRoute({
                            current_team: teamSlug,
                            sessionId: session.id,
                        }).url
                    }
                    className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-gold-500 px-6 text-[15px] leading-5 font-semibold text-navy-900 transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-100"
                >
                    Lihat detail
                </Link>
            </div>
        </section>
    );
};

const ProgressCard = ({
    progress,
    teamSlug,
    className = '',
}: {
    progress: StudentDashboardView['progress'];
    teamSlug: string;
    className?: string;
}) => {
    const ratio = Math.min(
        100,
        Math.round((progress.total / Math.max(1, progress.target)) * 100),
    );

    return (
        <section
            aria-label="Bimbingan terverifikasi"
            className={`flex min-h-[94px] flex-col justify-center gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-3.5 lg:px-5 lg:py-4 ${className}`}
        >
            <div className="flex items-center justify-between gap-3">
                <p className="text-xs leading-4 font-semibold text-[#5A6A80]">
                    Bimbingan terverifikasi
                </p>
                <p className="shrink-0 text-sm leading-5 font-semibold text-navy-900">
                    {progress.valueLabel}
                </p>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-navy-100">
                <div
                    className="h-full rounded-full bg-gold-500 transition-all"
                    style={{ width: `${ratio}%` }}
                />
            </div>
            {progress.byLecturer.length > 1 ? (
                <ul className="flex flex-col gap-1">
                    {progress.byLecturer.map((item) => (
                        <li
                            key={item.supervisionId}
                            className="flex items-center justify-between gap-2 text-xs leading-4 text-[#5A6A80]"
                        >
                            <span className="truncate">
                                {item.lecturerName}
                            </span>
                            <span className="shrink-0 font-semibold text-navy-800">
                                {item.verifiedCount} / {item.minimumSessions}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : null}
            <div className="flex items-center justify-between gap-3">
                <p className="min-w-0 flex-1 text-xs leading-4 font-medium text-[#5A6A80]">
                    {progress.caption}
                </p>
                <Link
                    href={logbookRoute({ current_team: teamSlug }).url}
                    className="shrink-0 text-xs leading-4 font-semibold text-navy-700 hover:underline"
                >
                    Lihat logbook
                </Link>
            </div>
        </section>
    );
};

const QuickAccessCard = ({
    icon,
    title,
    meta,
    href,
}: {
    icon: string;
    title: string;
    meta: string;
    href: string;
}) => (
    <Link
        href={href}
        className="flex min-h-[108px] flex-col gap-2 rounded-2xl border border-[#DCE3EC] bg-white p-3.5 text-left transition-colors hover:border-navy-600/40 hover:bg-navy-050 lg:min-h-[120px] lg:p-4"
    >
        <span className="flex size-[30px] items-center justify-center rounded-[10px] bg-navy-050">
            <img src={icon} alt="" className="size-[17px]" draggable={false} />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                {title}
            </span>
            <span className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                {meta}
            </span>
        </span>
    </Link>
);

const QuickAccess = ({
    quickAccess,
    teamSlug,
    className = '',
}: {
    quickAccess: StudentDashboardView['quickAccess'];
    teamSlug: string;
    className?: string;
}) => (
    <section
        aria-label="Akses cepat"
        className={`grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-3 ${className}`}
    >
        <QuickAccessCard
            icon={menuUsersIcon}
            title="Dosen pembimbing"
            meta={quickAccess.lecturers}
            href={supervisorRoute({ current_team: teamSlug }).url}
        />
        <QuickAccessCard
            icon={menuCalendarIcon}
            title="Jadwal"
            meta={quickAccess.schedules}
            href={scheduleRoute({ current_team: teamSlug }).url}
        />
        <QuickAccessCard
            icon={menuBookIcon}
            title="Logbook"
            meta={quickAccess.logbook}
            href={logbookRoute({ current_team: teamSlug }).url}
        />
        <QuickAccessCard
            icon={menuDocumentIcon}
            title="Dokumen"
            meta={quickAccess.documents}
            href={documentsRoute({ current_team: teamSlug }).url}
        />
    </section>
);

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat beranda"
        className="order-2 flex flex-1 flex-col gap-3.5 px-4 pt-2 pb-4 lg:order-3 lg:grid lg:grid-cols-12 lg:gap-4 lg:px-0"
    >
        <Skeleton className="h-[174px] rounded-[24px] bg-navy-050 lg:col-span-7 lg:h-[184px]" />
        <Skeleton className="h-[94px] rounded-2xl bg-navy-050 lg:col-span-5 lg:h-[184px]" />
        <div className="grid grid-cols-2 gap-3 lg:col-span-12 lg:grid-cols-4 lg:gap-3">
            <Skeleton className="h-[108px] rounded-2xl bg-navy-050 lg:h-[120px]" />
            <Skeleton className="h-[108px] rounded-2xl bg-navy-050 lg:h-[120px]" />
            <Skeleton className="h-[108px] rounded-2xl bg-navy-050 lg:h-[120px]" />
            <Skeleton className="h-[108px] rounded-2xl bg-navy-050 lg:h-[120px]" />
        </div>
    </main>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="order-2 flex flex-1 flex-col px-4 pt-2 pb-4 lg:order-3 lg:px-0">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center lg:mx-auto lg:w-full lg:max-w-xl"
        >
            <h2 className="type-heading-h3 text-navy-900">
                Gagal memuat beranda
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

const NoSupervisorState = ({ teamSlug }: { teamSlug: string }) => {
    const { data: applications = [] } = useStudentSupervisionApplications();
    const pendingApplication = applications.find(
        (item) => item.status === 'submitted',
    );
    const helpHref = helpRoute({ current_team: teamSlug }).url;

    if (pendingApplication) {
        return (
            <main className="order-2 mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-4 pt-2 pb-6 lg:order-3 lg:max-w-2xl lg:px-0">
                <section className="flex flex-col items-center gap-3 rounded-[24px] border border-[#DCE3EC] bg-white px-5 py-7 text-center">
                    <span className="flex size-[68px] items-center justify-center rounded-full bg-navy-050 text-navy-800">
                        <Clock aria-hidden="true" className="size-7" />
                    </span>
                    <StudentStatusPill tone="info" icon="clock">
                        Diajukan
                    </StudentStatusPill>
                    <h2 className="font-display text-[20px] leading-7 font-semibold text-navy-900">
                        Menunggu jawaban dosen
                    </h2>
                    <p className="text-sm leading-5 text-[#5A6A80]">
                        Pengajuanmu ke{' '}
                        {pendingApplication.lecturer?.name ??
                            'dosen pembimbing'}{' '}
                        sudah terkirim dan belum dijawab.
                    </p>
                    <Link
                        href={
                            applicationsIndexRoute({ current_team: teamSlug })
                                .url
                        }
                        className="mt-1 flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                    >
                        Lihat status pengajuan
                    </Link>
                    <Link
                        href={helpHref}
                        className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                    >
                        Lihat cara kerja bimbingan
                    </Link>
                </section>

                <StudentBulletChecklist
                    title="Sambil menunggu"
                    items={[
                        {
                            title: 'Siapkan gambaran Bab 1',
                            description: 'Latar belakang dan rumusan masalah.',
                        },
                        {
                            title: 'Kumpulkan referensi awal',
                            description: 'Bahan untuk pertemuan pertama.',
                        },
                        {
                            title: 'Pantau notifikasi portal',
                            description:
                                'Hasil keputusan dosen masuk ke Notifikasi dan Beranda.',
                        },
                    ]}
                />

                <aside className="flex items-start gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-3 text-xs leading-4 font-medium text-[#5A6A80]">
                    <BookOpen
                        aria-hidden="true"
                        className="mt-0.5 size-4 shrink-0 text-navy-800"
                    />
                    <p>
                        Jadwal, logbook, dan dokumen aktif setelah pengajuan
                        disetujui.
                    </p>
                </aside>
            </main>
        );
    }

    return (
        <main className="order-2 mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-4 pt-2 pb-6 lg:order-3 lg:max-w-2xl lg:px-0">
            <section className="flex flex-col items-center gap-3 rounded-[24px] border border-[#DCE3EC] bg-white px-5 py-7 text-center">
                <span className="flex size-[68px] items-center justify-center rounded-full bg-navy-050 text-navy-800">
                    <UserPlus aria-hidden="true" className="size-7" />
                </span>
                <h2 className="font-display text-[20px] leading-7 font-semibold text-navy-900">
                    Belum ada dosen pembimbing
                </h2>
                <p className="text-sm leading-5 text-[#5A6A80]">
                    Pilih dosen dan kirim pengajuan. Jadwal bimbingan bisa
                    dibuat setelah dosen menyetujui.
                </p>
                <Link
                    href={supervisorsIndexRoute({ current_team: teamSlug }).url}
                    className="mt-1 flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                >
                    Cari dosen pembimbing
                </Link>
                <Link
                    href={helpHref}
                    className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                >
                    Lihat cara kerja bimbingan
                </Link>
            </section>

            <StudentBulletChecklist
                title="Cara mendapatkan pembimbing"
                items={[
                    {
                        title: 'Pilih dosen sesuai topik',
                        description: 'Lihat bidang keahlian dan sisa kuotanya.',
                    },
                    {
                        title: 'Kirim judul dan gambaran topik',
                        description: 'Lengkapi rencana penelitian awalmu.',
                    },
                    {
                        title: 'Tunggu persetujuan dosen',
                        description:
                            'Hasilnya masuk ke Notifikasi dan Beranda.',
                    },
                ]}
            />

            <aside className="flex items-start gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-3 text-xs leading-4 font-medium text-[#5A6A80]">
                <BookOpen
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-navy-800"
                />
                <p>
                    Jadwal, logbook, dan dokumen aktif setelah kamu punya
                    pembimbing.
                </p>
            </aside>
        </main>
    );
};

const EmptyGuidanceState = ({
    supervisorLabel,
    teamSlug,
}: {
    supervisorLabel: string | null;
    teamSlug: string;
}) => (
    <main className="order-2 mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-4 pt-2 pb-6 lg:order-3 lg:max-w-2xl lg:px-0">
        <section className="flex flex-col items-center gap-3 rounded-[24px] border border-[#DCE3EC] bg-white px-5 py-7 text-center">
            <span className="flex size-[68px] items-center justify-center rounded-full bg-navy-050 text-navy-800">
                <Calendar aria-hidden="true" className="size-7" />
            </span>
            <h2 className="font-display text-[20px] leading-7 font-semibold text-navy-900">
                Belum ada bimbingan
            </h2>
            <p className="text-sm leading-5 text-[#5A6A80]">
                {supervisorLabel
                    ? `Ajukan jadwal pertama ke ${supervisorLabel}. Setelah dosen menyetujui, sesi muncul di Beranda dan Jadwal.`
                    : 'Ajukan jadwal pertama ke dosen pembimbingmu. Setelah dosen menyetujui, sesi muncul di Beranda dan Jadwal.'}
            </p>
            <Link
                href={scheduleCreateRoute({ current_team: teamSlug }).url}
                className="mt-1 flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
            >
                Ajukan jadwal pertama
            </Link>
            <Link
                href={helpRoute({ current_team: teamSlug }).url}
                className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
            >
                Lihat cara kerja bimbingan
            </Link>
        </section>

        <StudentBulletChecklist
            title="Setelah kamu mengajukan"
            items={[
                {
                    title: 'Dosen menerima notifikasi',
                    description: 'Biasanya dijawab dalam 2 hari kerja.',
                },
                {
                    title: 'Sesi tercatat di Jadwal',
                    description:
                        'Kamu bisa membatalkan sebelum batas waktu pembatalan.',
                },
                {
                    title: 'Catatan jadi bagian logbook',
                    description:
                        'Hanya sesi terverifikasi yang dihitung untuk syarat sidang.',
                },
            ]}
        />

        <aside className="flex items-start gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-3 text-xs leading-4 font-medium text-[#5A6A80]">
            <BookOpen
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-navy-800"
            />
            <p>
                Syarat sidang: minimal 8 bimbingan terverifikasi. Progresmu 0
                dari 8.
            </p>
        </aside>
    </main>
);

export const StudentDashboard = ({ userName, teamSlug }: Props) => {
    const { data, isPending, isError, refetch } = useStudentDashboard();

    const content = (() => {
        if (isPending) {
            return <LoadingState />;
        }

        if (isError || !data) {
            return <ErrorState onRetry={() => void refetch()} />;
        }

        const view = buildStudentDashboardView(data.dashboard, {
            userName,
            nearestSessionDetail: data.nearestSessionDetail,
        });

        if (view.noSupervisor) {
            return <NoSupervisorState teamSlug={teamSlug} />;
        }

        if (
            !view.nearestSession &&
            view.progress.total === 0 &&
            data.dashboard.badges.pending_schedules === 0 &&
            !data.dashboard.latest_document
        ) {
            return (
                <EmptyGuidanceState
                    supervisorLabel={view.supervisorLabel}
                    teamSlug={teamSlug}
                />
            );
        }

        return (
            <main className="order-2 flex flex-1 flex-col gap-3.5 px-4 pt-2 pb-4 lg:order-3 lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-4 lg:px-0">
                <NextSessionBanner
                    session={view.nearestSession}
                    teamSlug={teamSlug}
                    className="lg:col-span-7"
                />
                <ProgressCard
                    progress={view.progress}
                    teamSlug={teamSlug}
                    className="lg:col-span-5"
                />
                <QuickAccess
                    quickAccess={view.quickAccess}
                    teamSlug={teamSlug}
                    className="lg:col-span-12"
                />
                <div className="flex items-center justify-between gap-3 lg:col-span-12">
                    <h2 className="type-heading-h3 text-navy-900">
                        Tugas mendatang
                    </h2>
                    <Link
                        href={documentsRoute({ current_team: teamSlug }).url}
                        className="inline-flex shrink-0 items-center gap-1 text-xs leading-4 font-semibold text-navy-700 hover:underline"
                    >
                        Lihat semua
                        <img
                            src={chevronRightIcon}
                            alt=""
                            className="size-[13px]"
                            draggable={false}
                        />
                    </Link>
                </div>
                {view.upcomingTask ? (
                    <Link
                        href={
                            documentShowRoute({
                                current_team: teamSlug,
                                documentId: view.upcomingTask.id,
                            }).url
                        }
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 transition-colors hover:bg-navy-050 lg:col-span-12 lg:px-5 lg:py-4"
                    >
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                {view.upcomingTask.title}
                            </p>
                            <p className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                                {view.upcomingTask.subtitle}
                            </p>
                        </div>
                        <img
                            src={chevronRightIcon}
                            alt=""
                            className="size-[16px] shrink-0"
                            draggable={false}
                        />
                    </Link>
                ) : (
                    <div className="rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 font-medium text-[#5A6A80] lg:col-span-12 lg:px-5 lg:py-4">
                        Belum ada tugas mendatang
                    </div>
                )}
            </main>
        );
    })();

    return (
        <StudentShell
            userName={userName}
            teamSlug={teamSlug}
            activeTab="home"
            unreadNotifications={
                data?.dashboard.badges.unread_notifications ?? 0
            }
        >
            {content}
        </StudentShell>
    );
};
