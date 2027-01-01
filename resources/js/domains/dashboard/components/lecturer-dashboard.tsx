<<<<<<< HEAD
import { Link } from '@inertiajs/react';
import { Skeleton } from '@/components/ui/skeleton';
import { LecturerShell } from '@/domains/lecturer/components/lecturer-shell';
=======
import { router } from '@inertiajs/react';
import { Skeleton } from '@/components/ui/skeleton';
import { logout } from '@/routes';
>>>>>>> origin/main
import attentionAlertIcon from '@/assets/dashboard/lecturer/attention-alert.svg';
import bannerAlertIcon from '@/assets/dashboard/lecturer/banner-alert.svg';
import bellIcon from '@/assets/dashboard/lecturer/bell.svg';
import chevronRightIcon from '@/assets/dashboard/lecturer/chevron-right.svg';
import chipScheduledIcon from '@/assets/dashboard/lecturer/chip-scheduled.svg';
import chipWarningIcon from '@/assets/dashboard/lecturer/chip-warning.svg';
<<<<<<< HEAD
=======
import logoMark from '@/assets/dashboard/lecturer/logo-mark.png';
import navBookIcon from '@/assets/dashboard/lecturer/nav-book.svg';
import navCalendarIcon from '@/assets/dashboard/lecturer/nav-calendar.svg';
import navDocumentIcon from '@/assets/dashboard/lecturer/nav-document.svg';
import navHomeIcon from '@/assets/dashboard/lecturer/nav-home.svg';
import navSignoutIcon from '@/assets/dashboard/lecturer/nav-signout.svg';
import navStudentsIcon from '@/assets/dashboard/lecturer/nav-students.svg';
import navVerifyIcon from '@/assets/dashboard/lecturer/nav-verify.svg';
>>>>>>> origin/main
import verifiedCheckIcon from '@/assets/dashboard/lecturer/verified-check.svg';
import { useLecturerDashboard } from '../hooks/use-lecturer-dashboard';
import {
    buildLecturerDashboardView,
    getLecturerInitials,
    getLecturerRoleLabel,
    type LecturerDashboardView,
} from '../utils/lecturer-dashboard-view';

type Props = {
    userName: string;
    department?: string | null;
<<<<<<< HEAD
    teamSlug: string;
=======
};

type DashboardChromeProps = {
    userName: string;
    initials: string;
    roleLabel: string;
    verificationBadge: number | null;
    children: React.ReactNode;
>>>>>>> origin/main
};

type QueueItem = LecturerDashboardView['queue']['items'][number];

<<<<<<< HEAD
const ACTIONS_UNAVAILABLE = 'Halaman ini belum tersedia';

=======
const NAV_ITEMS = [
    { label: 'Beranda', icon: navHomeIcon, active: true },
    { label: 'Mahasiswa', icon: navStudentsIcon, active: false },
    { label: 'Jadwal', icon: navCalendarIcon, active: false },
    { label: 'Verifikasi', icon: navVerifyIcon, active: false },
    { label: 'Logbook', icon: navBookIcon, active: false },
    { label: 'Dokumen', icon: navDocumentIcon, active: false },
] as const;

const ACTIONS_UNAVAILABLE = 'Halaman ini belum tersedia';

const signOut = () => router.post(logout.url());

const Brand = ({ inverted = false }: { inverted?: boolean }) => (
    <div className="flex min-w-0 items-center gap-2.5">
        <img
            src={logoMark}
            alt=""
            className="size-10 shrink-0 object-contain"
            draggable={false}
        />
        <div className="min-w-0">
            <p
                className={`truncate text-sm leading-5 font-semibold ${
                    inverted ? 'text-white' : 'text-navy-900'
                }`}
            >
                Portal Bimbingan
            </p>
            <p
                className={`text-xs leading-4 font-medium tracking-[0.002em] ${
                    inverted ? 'text-navy-100' : 'text-[#46566B]'
                }`}
            >
                Dosen Pembimbing
            </p>
        </div>
    </div>
);

const Sidebar = ({
    userName,
    initials,
    roleLabel,
    verificationBadge,
}: Omit<DashboardChromeProps, 'children'>) => (
    <aside className="hidden w-[248px] shrink-0 flex-col bg-navy-800 px-4 pt-6 pb-5 lg:flex">
        <Brand inverted />
        <p className="mt-7 text-xs leading-4 font-semibold tracking-[0.002em] text-gold-500">
            MENU
        </p>
        <nav
            aria-label="Navigasi utama"
            className="mt-2.5 flex flex-col gap-0.5"
        >
            {NAV_ITEMS.map((item) =>
                item.active ? (
                    <span
                        key={item.label}
                        aria-current="page"
                        className="relative flex items-center gap-2.5 rounded-xl bg-navy-700 py-[11px] pr-3 pl-3.5 text-sm leading-5 font-semibold text-white"
                    >
                        <span
                            aria-hidden="true"
                            className="absolute top-[15px] left-[5px] h-[18px] w-[3px] rounded-full bg-gold-500"
                        />
                        <img
                            src={item.icon}
                            alt=""
                            className="size-5 shrink-0"
                            draggable={false}
                        />
                        {item.label}
                    </span>
                ) : (
                    <button
                        key={item.label}
                        type="button"
                        disabled
                        title={ACTIONS_UNAVAILABLE}
                        aria-label={
                            item.label === 'Verifikasi' && verificationBadge
                                ? `Verifikasi ${verificationBadge}`
                                : item.label
                        }
                        className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-xl py-[11px] pr-3 pl-3.5 text-left text-sm leading-5 font-normal text-navy-100"
                    >
                        <img
                            src={item.icon}
                            alt=""
                            className="size-5 shrink-0"
                            draggable={false}
                        />
                        <span className="flex-1">{item.label}</span>
                        {item.label === 'Verifikasi' && verificationBadge ? (
                            <span className="inline-flex items-center justify-center rounded-full bg-gold-500 px-[7px] py-[2px] text-xs leading-4 font-semibold tracking-[0.002em] text-navy-900">
                                {verificationBadge}
                            </span>
                        ) : null}
                    </button>
                ),
            )}
        </nav>
        <div className="min-h-6 flex-1" />
        <div className="h-px w-full bg-navy-600" />
        <div className="flex items-center gap-2.5 pt-3.5 pb-1.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-800">
                {initials}
            </span>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm leading-5 font-semibold text-white">
                    {userName}
                </p>
                <p className="truncate text-xs leading-4 font-medium tracking-[0.002em] text-navy-100">
                    {roleLabel}
                </p>
            </div>
        </div>
        <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center gap-2 rounded-lg py-2.5 pl-1 text-navy-100 hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
        >
            <img
                src={navSignoutIcon}
                alt=""
                className="size-4 shrink-0"
                draggable={false}
            />
            <span className="text-xs leading-4 font-medium tracking-[0.002em]">
                Keluar
            </span>
        </button>
    </aside>
);

const DashboardChrome = ({
    userName,
    initials,
    roleLabel,
    verificationBadge,
    children,
}: DashboardChromeProps) => (
    <div className="min-h-svh w-full bg-[#F5F7FA] font-sans text-[#101B2D]">
        <div className="flex min-h-svh">
            <Sidebar
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                verificationBadge={verificationBadge}
            />
            <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-center justify-between px-4 pt-4 lg:hidden">
                    <Brand />
                    <button
                        type="button"
                        onClick={signOut}
                        aria-label="Keluar dari akun"
                        title="Keluar"
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-[#DCE3EC] bg-white"
                    >
                        <img
                            src={navSignoutIcon}
                            alt=""
                            className="size-4"
                            draggable={false}
                        />
                    </button>
                </div>
                {children}
            </div>
        </div>
    </div>
);

>>>>>>> origin/main
const LecturerHeader = ({ view }: { view: LecturerDashboardView }) => {
    const bellLabel =
        view.unreadNotifications > 0
            ? `${view.unreadNotifications} notifikasi belum dibaca`
            : 'Tidak ada notifikasi belum dibaca';

    return (
        <header className="flex items-center gap-3 lg:gap-4">
            <div className="min-w-0 flex-1">
                <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                    {view.dateLabel}
                </p>
                <h1 className="type-heading-h1 truncate text-navy-900">
                    {view.greeting}
                </h1>
                <p className="text-sm leading-5 text-[#46566B]">
                    {view.summary}
                </p>
            </div>
            <button
                type="button"
                disabled
                title="Halaman notifikasi belum tersedia"
                aria-label={bellLabel}
                className="relative inline-flex size-12 shrink-0 cursor-not-allowed items-center justify-center rounded-full border border-[#DCE3EC] bg-white"
            >
                <img
                    src={bellIcon}
                    alt=""
                    className="size-5"
                    draggable={false}
                />
                {view.unreadNotifications > 0 ? (
                    <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-gold-500 px-[7px] py-[2px] text-xs leading-4 font-semibold tracking-[0.002em] text-navy-900"
                    >
                        {view.unreadNotifications}
                    </span>
                ) : null}
            </button>
            <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-800"
            >
                {view.initials}
            </span>
        </header>
    );
};

const SectionHeading = ({
    title,
    children,
}: {
    title: string;
    children?: React.ReactNode;
}) => (
    <div className="flex items-center justify-between gap-3">
        <h2 className="type-heading-h3 min-w-0 flex-1 text-navy-900">
            {title}
        </h2>
        {children}
    </div>
);

<<<<<<< HEAD
const TextAction = ({ label, href }: { label: string; href?: string }) =>
    href ? (
        <Link
            href={href}
            className="shrink-0 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
        >
            {label}
        </Link>
    ) : (
        <button
            type="button"
            disabled
            title={ACTIONS_UNAVAILABLE}
            className="shrink-0 cursor-not-allowed text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700"
        >
            {label}
        </button>
    );
=======
const TextAction = ({ label }: { label: string }) => (
    <button
        type="button"
        disabled
        title={ACTIONS_UNAVAILABLE}
        className="shrink-0 cursor-not-allowed text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700"
    >
        {label}
    </button>
);
>>>>>>> origin/main

const CardMessage = ({ children }: { children: React.ReactNode }) => (
    <p className="px-4 py-5 text-sm leading-5 font-medium text-[#5A6A80]">
        {children}
    </p>
);

const StatusChip = ({
    tone,
    label,
}: {
    tone: 'scheduled' | 'warning';
    label: string;
}) => {
    const scheduled = tone === 'scheduled';

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-[5px] rounded-full px-[9px] py-[5px] text-xs leading-4 font-semibold tracking-[0.002em] ${
                scheduled
                    ? 'bg-navy-100 text-navy-800'
                    : 'bg-[#FFF3D6] text-warning'
            }`}
        >
            <img
                src={scheduled ? chipScheduledIcon : chipWarningIcon}
                alt=""
                className="size-[13px]"
                draggable={false}
            />
            {label}
        </span>
    );
};

const VerificationBanner = ({
    banner,
<<<<<<< HEAD
    teamSlug,
}: {
    banner: NonNullable<LecturerDashboardView['banner']>;
    teamSlug: string;
=======
}: {
    banner: NonNullable<LecturerDashboardView['banner']>;
>>>>>>> origin/main
}) => (
    // shortcut: Figma gold-200 token is missing; keep the hex until it is added
    <section
        aria-label="Catatan menunggu verifikasi"
        className="flex flex-col gap-3 rounded-2xl border border-[#EADDA8] bg-gold-100 px-[18px] py-4 lg:flex-row lg:items-center lg:gap-3.5"
    >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white">
            <img
                src={bannerAlertIcon}
                alt=""
                className="size-[22px]"
                draggable={false}
            />
        </span>
        <div className="min-w-0 flex-1">
            <h2 className="type-heading-h3 text-navy-900">{banner.title}</h2>
            <p className="text-xs leading-4 font-medium tracking-[0.002em] text-navy-700">
                {banner.detail}
            </p>
        </div>
<<<<<<< HEAD
        <Link
            href={`/${teamSlug}/lecturer/verification`}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-gold-500 px-[22px] py-3.5 text-[15px] leading-5 font-semibold text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
        >
            Tinjau antrean
        </Link>
=======
        <button
            type="button"
            disabled
            title="Halaman verifikasi belum tersedia"
            className="inline-flex shrink-0 cursor-not-allowed items-center justify-center rounded-full bg-gold-500 px-[22px] py-3.5 text-[15px] leading-5 font-semibold text-navy-900"
        >
            Tinjau antrean
        </button>
>>>>>>> origin/main
    </section>
);

const AgendaSection = ({
    agenda,
}: {
    agenda: LecturerDashboardView['agenda'];
}) => (
    <section aria-label="Jadwal hari ini" className="flex flex-col gap-6">
        <SectionHeading title="Jadwal hari ini">
            <TextAction label="Buka kalender" />
        </SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {agenda.length === 0 ? (
                <CardMessage>Belum ada jadwal bimbingan hari ini.</CardMessage>
            ) : (
                agenda.map((item, index) => (
                    <div key={item.id}>
                        {index > 0 ? (
                            <div className="h-px w-full bg-[#DCE3EC]" />
                        ) : null}
                        <div className="flex flex-col gap-3 p-[18px] md:flex-row md:items-center md:gap-4">
                            <div className="flex w-[52px] shrink-0 flex-col">
                                <p className="type-heading-h3 text-navy-900">
                                    {item.timeLabel}
                                </p>
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                    WIB
                                </p>
                            </div>
                            <div className="hidden h-10 w-px shrink-0 bg-[#DCE3EC] md:block" />
                            <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                                <p className="text-base leading-6 font-semibold text-[#101B2D]">
                                    {item.studentName}
                                </p>
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#46566B]">
                                    {item.topic}
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 md:justify-end">
                                <StatusChip
                                    tone={item.chipTone}
                                    label={item.chipLabel}
                                />
                                <button
                                    type="button"
                                    disabled
                                    title="Halaman detail sesi belum tersedia"
                                    className="inline-flex shrink-0 cursor-not-allowed items-center justify-center rounded-full px-3.5 py-4 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700"
                                >
                                    Lihat detail
                                </button>
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
    </section>
);

const ScheduleRequests = ({
    pendingSessions,
    label,
}: {
    pendingSessions: number;
    label: string;
}) => (
    <section
        aria-label="Permintaan jadwal baru"
        className="flex flex-col gap-6"
    >
        <SectionHeading title="Permintaan jadwal baru">
            <p className="shrink-0 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                {label}
            </p>
        </SectionHeading>
        <div className="rounded-2xl border border-[#DCE3EC] bg-white">
            <CardMessage>
                {pendingSessions > 0
                    ? 'Daftar permintaan jadwal belum tersedia.'
                    : 'Tidak ada permintaan jadwal baru.'}
            </CardMessage>
        </div>
    </section>
);

<<<<<<< HEAD
const QueueRow = ({
    item,
    divider,
    teamSlug,
}: {
    item: QueueItem;
    divider: boolean;
    teamSlug: string;
}) => (
    <div>
        {divider ? <div className="h-px w-full bg-[#DCE3EC]" /> : null}
        <Link
            href={`/${teamSlug}/lecturer/verification/${item.noteId}`}
            aria-label={`Tinjau catatan ${item.studentName}`}
            className="flex w-full items-center gap-3 p-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold-500"
=======
const QueueRow = ({ item, divider }: { item: QueueItem; divider: boolean }) => (
    <div>
        {divider ? <div className="h-px w-full bg-[#DCE3EC]" /> : null}
        <button
            type="button"
            disabled
            title="Halaman verifikasi belum tersedia"
            className="flex w-full cursor-not-allowed items-center gap-3 p-3.5 text-left"
>>>>>>> origin/main
        >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-800">
                {item.initials}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-5 font-semibold text-[#101B2D]">
                    {item.studentName}
                </span>
                <span className="block text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                    {item.metaLabel}
                </span>
            </span>
            <span className="shrink-0 text-right text-xs leading-4 tracking-[0.002em]">
                <span className="block font-semibold text-warning">
                    {item.waitLabel}
                </span>
                <span className="block font-medium text-[#5A6A80]">
                    menunggu
                </span>
            </span>
            <img
                src={chevronRightIcon}
                alt=""
                className="size-4 shrink-0"
                draggable={false}
            />
<<<<<<< HEAD
        </Link>
    </div>
);

const QueueSection = ({
    queue,
    teamSlug,
}: {
    queue: LecturerDashboardView['queue'];
    teamSlug: string;
}) => (
    <section aria-label="Antrean verifikasi" className="flex flex-col gap-6">
        <SectionHeading title="Antrean verifikasi">
            <TextAction
                label="Lihat semua"
                href={`/${teamSlug}/lecturer/verification`}
            />
=======
        </button>
    </div>
);

const QueueSection = ({ queue }: { queue: LecturerDashboardView['queue'] }) => (
    <section aria-label="Antrean verifikasi" className="flex flex-col gap-6">
        <SectionHeading title="Antrean verifikasi">
            <TextAction label="Lihat semua" />
>>>>>>> origin/main
        </SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {!queue.loaded ? (
                <CardMessage>
                    Antrean verifikasi belum dapat dimuat.
                </CardMessage>
            ) : queue.items.length === 0 ? (
                <CardMessage>
                    Tidak ada catatan yang menunggu verifikasi.
                </CardMessage>
            ) : (
                queue.items.map((item, index) => (
                    <QueueRow
                        key={item.sessionId}
                        item={item}
                        divider={index > 0}
<<<<<<< HEAD
                        teamSlug={teamSlug}
=======
>>>>>>> origin/main
                    />
                ))
            )}
        </div>
    </section>
);

const AttentionSection = ({
    attention,
}: {
    attention: LecturerDashboardView['attention'];
}) => (
    <section aria-label="Perlu perhatian" className="flex flex-col gap-6">
        <SectionHeading title="Perlu perhatian" />
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {!attention.loaded ? (
                <CardMessage>Data mahasiswa belum dapat dimuat.</CardMessage>
            ) : attention.items.length === 0 ? (
                <CardMessage>Semua mahasiswa bimbingan aktif.</CardMessage>
            ) : (
                attention.items.map((item, index) => (
                    <div key={item.supervisionId}>
                        {index > 0 ? (
                            <div className="h-px w-full bg-[#DCE3EC]" />
                        ) : null}
                        <div className="flex flex-wrap items-center gap-3 p-3.5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#FFF3D6]">
                                <img
                                    src={attentionAlertIcon}
                                    alt=""
                                    className="size-[18px]"
                                    draggable={false}
                                />
                            </span>
                            <div className="min-w-[140px] flex-1">
                                <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    {item.studentName}
                                </p>
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#46566B]">
                                    {item.detailLabel}
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled
                                title="Halaman penjadwalan belum tersedia"
                                className="ml-auto shrink-0 cursor-not-allowed px-3.5 py-4 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700"
                            >
                                Jadwalkan sesi
                            </button>
                        </div>
                    </div>
                ))
            )}
        </div>
    </section>
);

const VerifiedSection = ({
    verified,
}: {
    verified: LecturerDashboardView['verified'];
}) => (
    <section aria-label="Baru diverifikasi" className="flex flex-col gap-6">
        <SectionHeading title="Baru diverifikasi">
            <TextAction label="Logbook" />
        </SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {!verified.loaded ? (
                <CardMessage>
                    Riwayat verifikasi belum dapat dimuat.
                </CardMessage>
            ) : verified.items.length === 0 ? (
                <CardMessage>
                    Belum ada catatan yang baru diverifikasi.
                </CardMessage>
            ) : (
                verified.items.map((item, index) => (
                    <div key={item.sessionId}>
                        {index > 0 ? (
                            <div className="h-px w-full bg-[#DCE3EC]" />
                        ) : null}
                        <div className="flex items-center gap-2.5 p-3.5">
                            <img
                                src={verifiedCheckIcon}
                                alt=""
                                className="size-4 shrink-0"
                                draggable={false}
                            />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    {item.studentName}
                                </p>
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                    {item.detailLabel}
                                </p>
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
    </section>
);

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat beranda"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8 lg:pb-10"
    >
        <div className="flex items-center gap-4">
            <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-40 bg-navy-050" />
                <Skeleton className="h-8 w-72 max-w-full bg-navy-050" />
                <Skeleton className="h-5 w-80 max-w-full bg-navy-050" />
            </div>
            <Skeleton className="size-12 shrink-0 rounded-full bg-navy-050" />
            <Skeleton className="size-11 shrink-0 rounded-full bg-navy-050" />
        </div>
        <Skeleton className="h-[76px] rounded-2xl bg-navy-050" />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_392px]">
            <div className="flex flex-col gap-4">
                <Skeleton className="h-6 w-40 bg-navy-050" />
                <Skeleton className="h-[180px] rounded-2xl bg-navy-050" />
                <Skeleton className="h-6 w-52 bg-navy-050" />
                <Skeleton className="h-[84px] rounded-2xl bg-navy-050" />
            </div>
            <div className="flex flex-col gap-4">
                <Skeleton className="h-6 w-44 bg-navy-050" />
                <Skeleton className="h-[200px] rounded-2xl bg-navy-050" />
                <Skeleton className="h-[180px] rounded-2xl bg-navy-050" />
            </div>
        </div>
    </main>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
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

<<<<<<< HEAD
export const LecturerDashboard = ({
    userName,
    department = null,
    teamSlug,
}: Props) => {
=======
export const LecturerDashboard = ({ userName, department = null }: Props) => {
>>>>>>> origin/main
    const { data, isPending, isError, refetch } = useLecturerDashboard();
    const fallbackInitials = getLecturerInitials(userName);
    const fallbackRoleLabel = getLecturerRoleLabel(department);

    if (isPending) {
        return (
<<<<<<< HEAD
            <LecturerShell
                userName={userName}
                initials={fallbackInitials}
                roleLabel={fallbackRoleLabel}
                teamSlug={teamSlug}
                activeItem="beranda"
                verificationBadge={null}
            >
                <LoadingState />
            </LecturerShell>
=======
            <DashboardChrome
                userName={userName}
                initials={fallbackInitials}
                roleLabel={fallbackRoleLabel}
                verificationBadge={null}
            >
                <LoadingState />
            </DashboardChrome>
>>>>>>> origin/main
        );
    }

    if (isError || !data) {
        return (
<<<<<<< HEAD
            <LecturerShell
                userName={userName}
                initials={fallbackInitials}
                roleLabel={fallbackRoleLabel}
                teamSlug={teamSlug}
                activeItem="beranda"
                verificationBadge={null}
            >
                <ErrorState onRetry={() => void refetch()} />
            </LecturerShell>
=======
            <DashboardChrome
                userName={userName}
                initials={fallbackInitials}
                roleLabel={fallbackRoleLabel}
                verificationBadge={null}
            >
                <ErrorState onRetry={() => void refetch()} />
            </DashboardChrome>
>>>>>>> origin/main
        );
    }

    const view = buildLecturerDashboardView({
        dashboard: data.dashboard,
        logbook: data.logbook,
        students: data.students,
        userName,
        department,
    });

    return (
<<<<<<< HEAD
        <LecturerShell
            userName={userName}
            initials={view.initials}
            roleLabel={view.roleLabel}
            teamSlug={teamSlug}
            activeItem="beranda"
=======
        <DashboardChrome
            userName={userName}
            initials={view.initials}
            roleLabel={view.roleLabel}
>>>>>>> origin/main
            verificationBadge={view.verificationBadge}
        >
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8 lg:pb-10">
                <LecturerHeader view={view} />
                {view.banner ? (
<<<<<<< HEAD
                    <VerificationBanner
                        banner={view.banner}
                        teamSlug={teamSlug}
                    />
=======
                    <VerificationBanner banner={view.banner} />
>>>>>>> origin/main
                ) : null}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_392px]">
                    <div className="flex min-w-0 flex-col gap-6">
                        <AgendaSection agenda={view.agenda} />
                        <ScheduleRequests
                            pendingSessions={data.dashboard.pending_sessions}
                            label={view.pendingSessionsLabel}
                        />
                    </div>
                    <div className="flex min-w-0 flex-col gap-6">
<<<<<<< HEAD
                        <QueueSection queue={view.queue} teamSlug={teamSlug} />
=======
                        <QueueSection queue={view.queue} />
>>>>>>> origin/main
                        <AttentionSection attention={view.attention} />
                        <VerifiedSection verified={view.verified} />
                    </div>
                </div>
            </main>
<<<<<<< HEAD
        </LecturerShell>
=======
        </DashboardChrome>
>>>>>>> origin/main
    );
};
