import { Link } from '@inertiajs/react';
import { Skeleton } from '@/components/ui/skeleton';
import bellButtonIcon from '@/assets/dashboard/bell-button.svg';
import chevronRightIcon from '@/assets/dashboard/chevron-right.svg';
import menuBookIcon from '@/assets/dashboard/menu-book.svg';
import menuCalendarIcon from '@/assets/dashboard/menu-calendar.svg';
import menuDocumentIcon from '@/assets/dashboard/menu-document.svg';
import menuUsersIcon from '@/assets/dashboard/menu-users.svg';
import navBookIcon from '@/assets/dashboard/nav-book.svg';
import navCalendarIcon from '@/assets/dashboard/nav-calendar.svg';
import navDocumentIcon from '@/assets/dashboard/nav-document.svg';
import navHomeIcon from '@/assets/dashboard/nav-home.svg';
import navProfileIcon from '@/assets/dashboard/nav-profile.svg';
import {
    schedule as scheduleRoute,
    logbook as logbookRoute,
} from '@/routes/student';
import { dashboard as dashboardRoute } from '@/routes';

type NavItem = {
    label: string;
    icon: string;
    href?: string;
    active: boolean;
    disabled?: boolean;
};

type StudentShellProps = {
    userName: string;
    teamSlug: string;
    activeTab: 'home' | 'schedule' | 'logbook';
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

const StudentHeader = ({
    greeting,
    dateLabel,
    initials,
}: {
    greeting: string;
    dateLabel: string;
    initials: string;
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
        <span
            role="img"
            aria-label="Notifikasi"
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

const StudentBottomNav = ({
    teamSlug,
    activeTab,
}: {
    teamSlug: string;
    activeTab: 'home' | 'schedule' | 'logbook';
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
            disabled: true,
            active: false,
        },
        {
            label: 'Profil',
            icon: navProfileIcon,
            disabled: true,
            active: false,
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
                ) : item.disabled ? (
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
    children,
}: StudentShellProps) => {
    const names = userName.trim().split(/\s+/).filter(Boolean);
    const greeting = `Halo, ${names[0] ?? 'Mahasiswa'}`;
    const initials =
        names
            .slice(0, 2)
            .map((name) => name[0]?.toUpperCase() ?? '')
            .join('') || 'M';
    const dateLabel = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date());

    return (
        <PageFrame>
            <StudentHeader
                greeting={greeting}
                dateLabel={dateLabel}
                initials={initials}
            />
            {children}
            <StudentBottomNav teamSlug={teamSlug} activeTab={activeTab} />
        </PageFrame>
    );
};
