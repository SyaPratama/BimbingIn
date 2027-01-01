<<<<<<< HEAD
﻿import { Link } from '@inertiajs/react';
import { schedule as scheduleRoute, logbook as logbookRoute } from '@/routes/student';
import { Skeleton } from '@/components/ui/skeleton';
import { StudentShell } from '@/domains/student/components/student-shell';
=======
﻿import { Skeleton } from '@/components/ui/skeleton';
import bellButtonIcon from '@/assets/dashboard/bell-button.svg';
>>>>>>> origin/main
import chevronRightIcon from '@/assets/dashboard/chevron-right.svg';
import chipCalendarIcon from '@/assets/dashboard/chip-calendar.svg';
import menuBookIcon from '@/assets/dashboard/menu-book.svg';
import menuCalendarIcon from '@/assets/dashboard/menu-calendar.svg';
import menuDocumentIcon from '@/assets/dashboard/menu-document.svg';
import menuUsersIcon from '@/assets/dashboard/menu-users.svg';
<<<<<<< HEAD
import { useStudentDashboard } from '../hooks/use-student-dashboard';
import {
	buildStudentDashboardView,
	buildStudentHeader,
	type StudentDashboardView,
} from '../utils/student-dashboard-view';

type Props = {
	userName: string;
	teamSlug: string;
=======
import navBookIcon from '@/assets/dashboard/nav-book.svg';
import navCalendarIcon from '@/assets/dashboard/nav-calendar.svg';
import navDocumentIcon from '@/assets/dashboard/nav-document.svg';
import navHomeIcon from '@/assets/dashboard/nav-home.svg';
import navProfileIcon from '@/assets/dashboard/nav-profile.svg';
import { useStudentDashboard } from '../hooks/use-student-dashboard';
import {
    buildStudentDashboardView,
    buildStudentHeader,
    type StudentDashboardHeader,
    type StudentDashboardView,
} from '../utils/student-dashboard-view';

type Props = {
    userName: string;
>>>>>>> origin/main
};

type NearestSessionView = NonNullable<StudentDashboardView['nearestSession']>;

<<<<<<< HEAD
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
				className={`${className} hover:border-navy-200 hover:bg-navy-050 transition-colors`}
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
			disabled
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
	const header = buildStudentHeader(userName);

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
		>
			{content}
		</StudentShell>
	);
=======
const NAV_ITEMS = [
    { label: 'Beranda', icon: navHomeIcon, active: true },
    { label: 'Jadwal', icon: navCalendarIcon, active: false },
    { label: 'Logbook', icon: navBookIcon, active: false },
    { label: 'Dokumen', icon: navDocumentIcon, active: false },
    { label: 'Profil', icon: navProfileIcon, active: false },
] as const;

const PageFrame = ({ children }: { children: React.ReactNode }) => (
    <div className="min-h-svh w-full bg-[#F5F7FA] font-sans text-[#101B2D]">
        <div className="mx-auto flex min-h-svh w-full flex-col px-2 lg:max-w-full lg:px-8 lg:py-6">
            {children}
        </div>
    </div>
);

const StudentHeader = ({
    greeting,
    dateLabel,
    initials,
    unreadNotifications,
}: StudentDashboardHeader & { unreadNotifications?: number }) => {
    const bellLabel =
        unreadNotifications === undefined
            ? 'Notifikasi'
            : unreadNotifications > 0
              ? `${unreadNotifications} notifikasi belum dibaca`
              : 'Tidak ada notifikasi belum dibaca';

    return (
        <header className="flex h-[70px] items-center gap-3 px-4 py-3 lg:h-auto lg:gap-4 lg:px-0 lg:py-2">
            <div className="min-w-0 flex-1">
                <p className="truncate text-xs leading-4 font-semibold text-[#5A6A80]">
                    {dateLabel}
                </p>
                <h1 className="type-heading-h2 truncate text-navy-900 lg:text-heading-h1">
                    {greeting}
                </h1>
            </div>
            <span
                role="img"
                aria-label={bellLabel}
                className="inline-flex shrink-0"
            >
                <img
                    src={bellButtonIcon}
                    alt=""
                    className="size-11"
                    draggable={false}
                />
            </span>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-800 text-sm leading-5 font-semibold text-white">
                {initials}
            </span>
        </header>
    );
};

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
    disabled = false,
}: {
    icon: string;
    title: string;
    meta: string;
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

    return <div className={className}>{content}</div>;
};

const QuickAccess = ({
    quickAccess,
    className = '',
}: {
    quickAccess: StudentDashboardView['quickAccess'];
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
            disabled
        />
        <QuickAccessCard
            icon={menuBookIcon}
            title="Logbook"
            meta={quickAccess.logbook}
            disabled
        />
        <QuickAccessCard
            icon={menuDocumentIcon}
            title="Dokumen"
            meta={quickAccess.documents}
            disabled
        />
    </section>
);

const StudentBottomNav = () => (
    <nav
        aria-label="Navigasi utama"
        className="sticky bottom-0 z-10 order-3 grid h-[72px] grid-cols-5 border-t border-[#DCE3EC] bg-white px-2 py-2 lg:static lg:order-2 lg:mt-4 lg:mb-2 lg:flex lg:h-14 lg:items-center lg:gap-1 lg:rounded-2xl lg:border lg:px-2 lg:py-1.5"
    >
        {NAV_ITEMS.map((item) =>
            item.active ? (
                <span
                    key={item.label}
                    aria-current="page"
                    className="relative flex h-full flex-col items-center justify-center gap-1 px-3 text-xs leading-4 font-semibold text-navy-800 lg:flex-row lg:gap-2 lg:px-4"
                >
                    <span
                        aria-hidden="true"
                        className="absolute -top-2 left-1/2 h-[3px] w-9 -translate-x-1/2 rounded-full bg-gold-500 lg:top-auto lg:bottom-0 lg:h-[2px]"
                    />
                    <img
                        src={item.icon}
                        alt=""
                        className="size-[22px]"
                        draggable={false}
                    />
                    {item.label}
                </span>
            ) : (
                <button
                    key={item.label}
                    type="button"
                    disabled
                    title="Halaman ini belum tersedia"
                    className="relative flex h-full cursor-not-allowed flex-col items-center justify-center gap-1 px-3 text-xs leading-4 font-medium text-[#5A6A80] lg:flex-row lg:gap-2 lg:px-4"
                >
                    <img
                        src={item.icon}
                        alt=""
                        className="size-[22px]"
                        draggable={false}
                    />
                    {item.label}
                </button>
            ),
        )}
    </nav>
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

export const StudentDashboard = ({ userName }: Props) => {
    const { data, isPending, isError, refetch } = useStudentDashboard();
    const header = buildStudentHeader(userName);

    if (isPending) {
        return (
            <PageFrame>
                <StudentHeader {...header} />
                <LoadingState />
                <StudentBottomNav />
            </PageFrame>
        );
    }

    if (isError || !data) {
        return (
            <PageFrame>
                <StudentHeader {...header} />
                <ErrorState onRetry={() => void refetch()} />
                <StudentBottomNav />
            </PageFrame>
        );
    }

    const view = buildStudentDashboardView(data.dashboard, {
        userName,
        nearestSessionDetail: data.nearestSessionDetail,
    });

    return (
        <PageFrame>
            <StudentHeader
                greeting={view.greeting}
                dateLabel={view.dateLabel}
                initials={view.initials}
                unreadNotifications={view.unreadNotifications}
            />
            {view.noSupervisor ? (
                <NoSupervisorState />
            ) : (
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
            )}
            <StudentBottomNav />
        </PageFrame>
    );
>>>>>>> origin/main
};
