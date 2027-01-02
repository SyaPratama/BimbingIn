import { Link } from '@inertiajs/react';
import {
    documents as documentsRoute,
    schedule as scheduleRoute,
    logbook as logbookRoute,
} from '@/routes/student';
import { Skeleton } from '@/components/ui/skeleton';
import { StudentShell } from '@/domains/student/components/student-shell';
import chevronRightIcon from '@/assets/dashboard/chevron-right.svg';
import chipCalendarIcon from '@/assets/dashboard/chip-calendar.svg';
import menuBookIcon from '@/assets/dashboard/menu-book.svg';
import menuCalendarIcon from '@/assets/dashboard/menu-calendar.svg';
import menuDocumentIcon from '@/assets/dashboard/menu-document.svg';
import menuUsersIcon from '@/assets/dashboard/menu-users.svg';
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
    className = '',
}: {
    session: NearestSessionView | null;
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
            </section>
        );
    }

    return (
        <section
            aria-label="Bimbingan berikutnya"
            className={`flex flex-col justify-between gap-2.5 rounded-[24px] bg-navy-800 p-[18px] lg:min-h-[184px] lg:p-6 ${className}`}
        >
            <div className="flex items-center justify-between gap-3">
                {/* shortcut: Figma gold-200 is not in the local tokens; use gold-100 until it is added */}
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
                <button
                    type="button"
                    disabled
                    title="Halaman detail sesi belum tersedia"
                    className="inline-flex h-12 shrink-0 cursor-not-allowed items-center justify-center rounded-full bg-gold-500 px-6 text-[15px] leading-5 font-semibold text-navy-900"
                >
                    Lihat detail
                </button>
            </div>
        </section>
    );
};

const ProgressCard = ({
    progress,
    className = '',
}: {
    progress: StudentDashboardView['progress'];
    className?: string;
}) => (
    // shortcut: no verified target exists in the API, so the Figma progress
    // bar and "x dari 8" are omitted until the backend exposes them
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
        <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 flex-1 text-xs leading-4 font-medium text-[#5A6A80]">
                {progress.caption}
            </p>
            <button
                type="button"
                disabled
                className="shrink-0 cursor-not-allowed text-xs leading-4 font-semibold text-navy-700"
            >
                Lihat logbook
            </button>
        </div>
    </section>
);

const QuickAccessCard = ({
    icon,
    title,
    meta,
    href,
    disabled = false,
}: {
    icon: string;
    title: string;
    meta: string;
    href?: string;
    disabled?: boolean;
}) => {
    const content = (
        <>
            <span className="flex size-[30px] items-center justify-center rounded-[10px] bg-navy-050">
                <img
                    src={icon}
                    alt=""
                    className="size-[17px]"
                    draggable={false}
                />
            </span>
            <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                    {title}
                </span>
                <span className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                    {meta}
                </span>
            </span>
        </>
    );
    const className =
        'flex min-h-[108px] flex-col gap-2 rounded-2xl border border-[#DCE3EC] bg-white p-3.5 text-left lg:min-h-[120px] lg:p-4';

    if (disabled) {
        return (
            <button
                type="button"
                disabled
                aria-label={`${title}: ${meta}`}
                title="Halaman ini belum tersedia"
                className={`${className} cursor-not-allowed`}
            >
                {content}
            </button>
        );
    }

    if (href) {
        return (
            <Link
                href={href}
                className={`${className} hover:border-navy-200 transition-colors hover:bg-navy-050`}
            >
                {content}
            </Link>
        );
    }

    return <div className={className}>{content}</div>;
};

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

const NoSupervisorState = () => (
    <main className="order-2 flex flex-1 flex-col px-4 pt-2 pb-4 lg:order-3 lg:px-0">
        <section className="flex flex-col items-center gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center lg:mx-auto lg:w-full lg:max-w-xl">
            <h2 className="type-heading-h3 text-navy-900">
                Belum ada dosen pembimbing
            </h2>
            <p className="text-sm leading-5 text-[#5A6A80]">
                Beranda akan terisi setelah dosen pembimbing ditetapkan.
            </p>
        </section>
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
            return <NoSupervisorState />;
        }

        return (
            <main className="order-2 flex flex-1 flex-col gap-3.5 px-4 pt-2 pb-4 lg:order-3 lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-4 lg:px-0">
                <NextSessionBanner
                    session={view.nearestSession}
                    className="lg:col-span-7"
                />
                <ProgressCard
                    progress={view.progress}
                    className="lg:col-span-5"
                />
                <QuickAccess
                    quickAccess={view.quickAccess}
                    teamSlug={teamSlug}
                    className="lg:col-span-12"
                />
                {/* shortcut: no upcoming-tasks API exists yet; replace this empty state when the backend adds it */}
                <div className="flex items-center justify-between gap-3 lg:col-span-12">
                    <h2 className="type-heading-h3 text-navy-900">
                        Tugas mendatang
                    </h2>
                    <button
                        type="button"
                        disabled
                        className="inline-flex shrink-0 cursor-not-allowed items-center gap-1 text-xs leading-4 font-semibold text-navy-700"
                    >
                        Lihat semua
                        <img
                            src={chevronRightIcon}
                            alt=""
                            className="size-[13px]"
                            draggable={false}
                        />
                    </button>
                </div>
                <div className="rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 font-medium text-[#5A6A80] lg:col-span-12 lg:px-5 lg:py-4">
                    Belum ada tugas mendatang
                </div>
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
