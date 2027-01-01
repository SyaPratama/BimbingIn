import { Link, router } from '@inertiajs/react';
import { logout } from '@/routes';
import logoMark from '@/assets/dashboard/lecturer/logo-mark.png';
import navBookIcon from '@/assets/dashboard/lecturer/nav-book.svg';
import navCalendarIcon from '@/assets/dashboard/lecturer/nav-calendar.svg';
import navDocumentIcon from '@/assets/dashboard/lecturer/nav-document.svg';
import navHomeIcon from '@/assets/dashboard/lecturer/nav-home.svg';
import navSignoutIcon from '@/assets/dashboard/lecturer/nav-signout.svg';
import navStudentsIcon from '@/assets/dashboard/lecturer/nav-students.svg';
import navVerifyIcon from '@/assets/dashboard/lecturer/nav-verify.svg';

export type LecturerShellActiveItem = 'beranda' | 'mahasiswa' | 'verifikasi';

type Props = {
    userName: string;
    initials: string;
    roleLabel: string;
    teamSlug: string;
    activeItem: LecturerShellActiveItem;
    verificationBadge?: number | null;
    children: React.ReactNode;
};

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

const navItems = (teamSlug: string) =>
    [
        {
            key: 'beranda',
            label: 'Beranda',
            icon: navHomeIcon,
            href: `/${teamSlug}/dashboard`,
        },
        {
            key: 'mahasiswa',
            label: 'Mahasiswa',
            icon: navStudentsIcon,
            href: `/${teamSlug}/lecturer/students`,
        },
        {
            key: 'jadwal',
            label: 'Jadwal',
            icon: navCalendarIcon,
        },
        {
            key: 'verifikasi',
            label: 'Verifikasi',
            icon: navVerifyIcon,
            href: `/${teamSlug}/lecturer/verification`,
        },
        {
            key: 'logbook',
            label: 'Logbook',
            icon: navBookIcon,
        },
        {
            key: 'dokumen',
            label: 'Dokumen',
            icon: navDocumentIcon,
        },
    ] as const;

const itemClass = (active: boolean) =>
    active
        ? 'relative flex items-center gap-2.5 rounded-xl bg-navy-700 py-[11px] pr-3 pl-3.5 text-sm leading-5 font-semibold text-white'
        : 'flex w-full items-center gap-2.5 rounded-xl py-[11px] pr-3 pl-3.5 text-left text-sm leading-5 font-normal text-navy-100 hover:bg-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500';

const Sidebar = ({
    userName,
    initials,
    roleLabel,
    teamSlug,
    activeItem,
    verificationBadge,
}: Omit<Props, 'children'>) => (
    <aside className="hidden w-[248px] shrink-0 flex-col bg-navy-800 px-4 pt-6 pb-5 lg:flex">
        <Brand inverted />
        <p className="mt-7 text-xs leading-4 font-semibold tracking-[0.002em] text-gold-500">
            MENU
        </p>
        <nav
            aria-label="Navigasi utama"
            className="mt-2.5 flex flex-col gap-0.5"
        >
            {navItems(teamSlug).map((item) => {
                const hasHref = 'href' in item;
                const active = hasHref && activeItem === item.key;
                const badge =
                    item.key === 'verifikasi' ? verificationBadge : null;
                const label =
                    badge !== null && badge !== undefined
                        ? `${item.label} ${badge}`
                        : item.label;

                if (!hasHref) {
                    return (
                        <button
                            key={item.key}
                            type="button"
                            disabled
                            title={ACTIONS_UNAVAILABLE}
                            aria-label={item.label}
                            className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-xl py-[11px] pr-3 pl-3.5 text-left text-sm leading-5 font-normal text-navy-100"
                        >
                            <img
                                src={item.icon}
                                alt=""
                                className="size-5 shrink-0"
                                draggable={false}
                            />
                            <span className="flex-1">{item.label}</span>
                        </button>
                    );
                }

                return (
                    <Link
                        key={item.key}
                        href={item.href}
                        aria-current={active ? 'page' : undefined}
                        aria-label={label}
                        className={itemClass(active)}
                    >
                        {active ? (
                            <span
                                aria-hidden="true"
                                className="absolute top-[15px] left-[5px] h-[18px] w-[3px] rounded-full bg-gold-500"
                            />
                        ) : null}
                        <img
                            src={item.icon}
                            alt=""
                            className="size-5 shrink-0"
                            draggable={false}
                        />
                        <span className="flex-1">{item.label}</span>
                        {badge !== null && badge !== undefined ? (
                            <span className="inline-flex items-center justify-center rounded-full bg-gold-500 px-[7px] py-[2px] text-xs leading-4 font-semibold tracking-[0.002em] text-navy-900">
                                {badge}
                            </span>
                        ) : null}
                    </Link>
                );
            })}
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

export const LecturerShell = ({
    userName,
    initials,
    roleLabel,
    teamSlug,
    activeItem,
    verificationBadge = null,
    children,
}: Props) => (
    <div className="min-h-svh w-full bg-[#F5F7FA] font-sans text-[#101B2D]">
        <div className="flex min-h-svh">
            <Sidebar
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem={activeItem}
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
