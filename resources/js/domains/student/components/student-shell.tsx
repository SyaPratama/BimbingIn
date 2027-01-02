import { Link } from '@inertiajs/react';
import bellButtonIcon from '@/assets/dashboard/bell-button.svg';
import navBookIcon from '@/assets/dashboard/nav-book.svg';
import navCalendarIcon from '@/assets/dashboard/nav-calendar.svg';
import navDocumentIcon from '@/assets/dashboard/nav-document.svg';
import navHomeIcon from '@/assets/dashboard/nav-home.svg';
import navProfileIcon from '@/assets/dashboard/nav-profile.svg';
import { dashboard as dashboardRoute } from '@/routes';
import {
    documents as documentsRoute,
    logbook as logbookRoute,
    notifications as notificationsRoute,
    profile as profileRoute,
    schedule as scheduleRoute,
} from '@/routes/student';
import { getInitials } from '../utils/student-document-view';

type StudentTab = 'home' | 'schedule' | 'logbook' | 'documents' | 'profile';

type NavItem = {
    label: string;
    icon: string;
    href?: string;
    active: boolean;
    disabled?: boolean;
};

type StudentShellHeader = {
    label: string;
    title: string;
};

type StudentShellProps = {
    userName: string;
    teamSlug: string;
    activeTab: StudentTab;
    header?: StudentShellHeader;
    unreadNotifications?: number;
    children: React.ReactNode;
};

const PageFrame = ({ children }: { children: React.ReactNode }) => (
    <div
        className="min-h-svh w-full bg-[#F5F7FA] font-sans text-[#101B2D]"
        style={{ paddingTop: 'max(0px, env(safe-area-inset-top))' }}
    >
        <div className="mx-auto flex min-h-svh w-full flex-col px-2 lg:max-w-full lg:px-8 lg:py-6">
            {children}
        </div>
    </div>
);

const StudentBellLink = ({
    teamSlug,
    unreadNotifications = 0,
}: {
    teamSlug: string;
    unreadNotifications?: number;
}) => {
    const label =
        unreadNotifications > 0
            ? `${unreadNotifications} notifikasi belum dibaca`
            : 'Notifikasi';

    return (
        <Link
            href={notificationsRoute({ current_team: teamSlug }).url}
            aria-label={label}
            className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 [&>img]:size-11"
        >
            <img
                src={bellButtonIcon}
                alt=""
                aria-hidden="true"
                draggable={false}
            />
            {unreadNotifications > 0 ? (
                <span
                    aria-hidden="true"
                    className="absolute -top-0.5 -right-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-gold-500 px-1.5 py-0.5 text-[11px] leading-3 font-semibold text-navy-900"
                >
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                </span>
            ) : null}
        </Link>
    );
};

const StudentHeader = ({
    greeting,
    dateLabel,
    initials,
    teamSlug,
    unreadNotifications = 0,
}: {
    greeting: string;
    dateLabel: string;
    initials: string;
    teamSlug: string;
    unreadNotifications?: number;
}) => (
    <header className="flex h-16 items-center gap-3 px-4 py-2 lg:h-auto lg:gap-4 lg:px-0 lg:py-2">
        <div className="min-w-0 flex-1">
            <p className="truncate text-xs leading-4 font-semibold text-[#5A6A80]">
                {dateLabel}
            </p>
            <h1 className="type-heading-h2 truncate text-navy-900 lg:text-heading-h1">
                {greeting}
            </h1>
        </div>
        <StudentBellLink
            teamSlug={teamSlug}
            unreadNotifications={unreadNotifications}
        />
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-800 text-sm leading-5 font-semibold text-white">
            {initials}
        </span>
    </header>
);

const StudentPageHeader = ({
    label,
    title,
    initials,
    teamSlug,
    unreadNotifications = 0,
}: {
    label: string;
    title: string;
    initials: string;
    teamSlug: string;
    unreadNotifications?: number;
}) => (
    <header className="flex items-center gap-3 px-2 pt-2 pb-1 lg:px-0 lg:pt-0">
        <div className="min-w-0 flex-1">
            <p className="truncate text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                {label}
            </p>
            <h1 className="truncate font-display text-[20px] leading-7 font-semibold tracking-[-0.003em] text-navy-900">
                {title}
            </h1>
        </div>
        <StudentBellLink
            teamSlug={teamSlug}
            unreadNotifications={unreadNotifications}
        />
        <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-800"
        >
            {initials}
        </span>
    </header>
);

const StudentBottomNav = ({
    teamSlug,
    activeTab,
}: {
    teamSlug: string;
    activeTab: StudentTab;
}) => {
    const navItems: NavItem[] = [
        {
            label: 'Beranda',
            icon: navHomeIcon,
            href: dashboardRoute({ current_team: teamSlug }).url,
            active: activeTab === 'home',
        },
        {
            label: 'Jadwal',
            icon: navCalendarIcon,
            href: scheduleRoute({ current_team: teamSlug }).url,
            active: activeTab === 'schedule',
        },
        {
            label: 'Logbook',
            icon: navBookIcon,
            href: logbookRoute({ current_team: teamSlug }).url,
            active: activeTab === 'logbook',
        },
        {
            label: 'Dokumen',
            icon: navDocumentIcon,
            href: documentsRoute({ current_team: teamSlug }).url,
            active: activeTab === 'documents',
        },
        {
            label: 'Profil',
            icon: navProfileIcon,
            href: profileRoute({ current_team: teamSlug }).url,
            active: activeTab === 'profile',
        },
    ];

    return (
        <nav
            aria-label="Navigasi utama"
            className="sticky bottom-0 z-10 order-3 grid h-[72px] grid-cols-5 border-t border-[#DCE3EC] bg-white px-2 py-2 lg:static lg:order-2 lg:mt-4 lg:mb-2 lg:flex lg:h-14 lg:items-center lg:gap-1 lg:rounded-2xl lg:border lg:px-2 lg:py-1.5"
            style={{ paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }}
        >
            {navItems.map((item) =>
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
                    <Link
                        key={item.label}
                        href={item.href || '#'}
                        className="relative flex h-full flex-col items-center justify-center gap-1 px-3 text-xs leading-4 font-medium text-[#5A6A80] hover:text-navy-800 lg:flex-row lg:gap-2 lg:px-4"
                    >
                        <img
                            src={item.icon}
                            alt=""
                            className="size-[22px]"
                            draggable={false}
                        />
                        {item.label}
                    </Link>
                ),
            )}
        </nav>
    );
};

export const StudentShell = ({
    userName,
    teamSlug,
    activeTab,
    header,
    unreadNotifications = 0,
    children,
}: StudentShellProps) => {
    const names = userName.trim().split(/\s+/).filter(Boolean);
    const greeting = `Halo, ${names[0] ?? 'Mahasiswa'}`;
    const initials = getInitials(userName || 'Mahasiswa');
    const dateLabel = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    return (
        <PageFrame>
            {header ? (
                <StudentPageHeader
                    label={header.label}
                    title={header.title}
                    initials={initials}
                    teamSlug={teamSlug}
                    unreadNotifications={unreadNotifications}
                />
            ) : (
                <StudentHeader
                    greeting={greeting}
                    dateLabel={dateLabel}
                    initials={initials}
                    teamSlug={teamSlug}
                    unreadNotifications={unreadNotifications}
                />
            )}
            {children}
            <StudentBottomNav teamSlug={teamSlug} activeTab={activeTab} />
        </PageFrame>
    );
};
