import { Head, Link, router, usePage } from '@inertiajs/react';
import chevronRightIcon from '@/assets/dashboard/chevron-right.svg';
import badgeCheckIcon from '@/assets/student/profile/badge-check.svg';
import bellIcon from '@/assets/student/profile/bell.svg';
import graduationCapIcon from '@/assets/student/profile/graduation-cap.svg';
import helpIcon from '@/assets/student/profile/help.svg';
import mailIcon from '@/assets/student/profile/mail.svg';
import shieldIcon from '@/assets/student/profile/shield.svg';
import userIcon from '@/assets/student/profile/user.svg';
import { Skeleton } from '@/components/ui/skeleton';
import { StudentShell } from '@/domains/student/components/student-shell';
import { useStudentSupervisions } from '@/domains/student/hooks/use-student-portal';
import {
    getInitials,
    getSupervisionRoleLabel,
} from '@/domains/student/utils/student-document-view';
import { logout } from '@/routes';
import { edit as securityEditRoute } from '@/routes/security';
import {
    help as helpRoute,
    notifications as notificationsRoute,
    supervisor as supervisorRoute,
} from '@/routes/student';
import { index as supervisorsIndexRoute } from '@/routes/student/supervisors';

type ProfileUser = {
    name?: string | null;
    email?: string | null;
    identity_number?: string | null;
    department?: string | null;
    is_active?: boolean | null;
};

const SectionHeading = ({
    id,
    title,
    aside,
}: {
    id: string;
    title: string;
    aside?: string;
}) => (
    <div className="flex items-center justify-between gap-3">
        <h2
            id={id}
            className="min-w-0 flex-1 font-display text-[17px] leading-6 font-semibold text-navy-900"
        >
            {title}
        </h2>
        {aside ? (
            <span className="shrink-0 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                {aside}
            </span>
        ) : null}
    </div>
);

const InfoRow = ({
    icon,
    label,
    value,
}: {
    icon: string;
    label: string;
    value: string;
}) => (
    <div className="flex items-start gap-3 py-3.5">
        <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[9px] bg-navy-050">
            <img
                src={icon}
                alt=""
                aria-hidden="true"
                className="size-4"
                draggable={false}
            />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                {label}
            </span>
            <span className="text-sm leading-5 font-semibold break-words text-[#101B2D]">
                {value}
            </span>
        </div>
    </div>
);

const SettingRow = ({
    icon,
    title,
    description,
    href,
}: {
    icon: string;
    title: string;
    description: string;
    href: string;
}) => (
    <Link
        href={href}
        className="flex w-full items-center gap-3 py-3.5 text-left transition-colors hover:bg-navy-050/50"
    >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-navy-050">
            <img
                src={icon}
                alt=""
                aria-hidden="true"
                className="size-[17px]"
                draggable={false}
            />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                {title}
            </span>
            <span className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                {description}
            </span>
        </span>
        <img
            src={chevronRightIcon}
            alt=""
            aria-hidden="true"
            className="size-[18px] shrink-0"
            draggable={false}
        />
    </Link>
);

export default function StudentProfile() {
    const { props } = usePage<any>();
    const user: ProfileUser = props.auth?.user ?? {};
    const userName = user.name ?? props.userName ?? 'Mahasiswa';
    const teamSlug = props.teamSlug ?? '';

    const {
        data: supervisions = [],
        isLoading: supervisionsLoading,
        isError: supervisionsError,
    } = useStudentSupervisions();

    const initials = getInitials(userName);
    const isActive = user.is_active !== false;
    const identityNumber = user.identity_number?.trim() || '—';
    const departmentValue =
        user.department && user.department !== 'Unassigned'
            ? user.department
            : '—';
    const emailValue = user.email?.trim() || '—';

    const handleLogout = () => {
        router.post(logout().url);
    };

    return (
        <>
            <Head title="Profil" />
            <StudentShell
                userName={userName}
                teamSlug={teamSlug}
                activeTab="profile"
                header={{ label: 'Akun mahasiswa', title: 'Profil' }}
            >
                <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-4 px-2 pt-2 pb-6 lg:max-w-2xl">
                    <section
                        aria-label="Kartu mahasiswa"
                        className="flex flex-col gap-4 rounded-[24px] bg-navy-800 px-[18px] py-5"
                    >
                        <div className="flex items-center gap-3.5">
                            <span
                                aria-hidden="true"
                                className="flex size-[60px] shrink-0 items-center justify-center rounded-full bg-navy-600 font-display text-[17px] leading-6 font-semibold text-white"
                            >
                                {initials}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                                <h2 className="w-full truncate font-display text-[17px] leading-6 font-semibold text-white">
                                    {userName}
                                </h2>
                                <p className="w-full truncate text-xs leading-4 font-medium tracking-[0.002em] text-navy-100">
                                    NIM {identityNumber}
                                </p>
                                {isActive ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-2 py-[3px] text-xs leading-4 font-semibold tracking-[0.002em] text-navy-900">
                                        <img
                                            src={badgeCheckIcon}
                                            alt=""
                                            aria-hidden="true"
                                            className="size-[11px] shrink-0"
                                            draggable={false}
                                        />
                                        Mahasiswa aktif
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center rounded-full bg-navy-600 px-2 py-[3px] text-xs leading-4 font-semibold tracking-[0.002em] text-white">
                                        Akun tidak aktif
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 border-t border-navy-600 pt-3.5">
                            <div className="flex min-w-0 flex-col gap-1">
                                <span className="text-xs leading-4 font-medium tracking-[0.002em] text-navy-100">
                                    Program studi
                                </span>
                                <span className="text-sm leading-5 font-semibold break-words text-white">
                                    {departmentValue}
                                </span>
                            </div>
                            <div className="flex min-w-0 flex-col gap-1">
                                <span className="text-xs leading-4 font-medium tracking-[0.002em] text-navy-100">
                                    Angkatan
                                </span>
                                <span className="text-sm leading-5 font-semibold text-white">
                                    —
                                </span>
                            </div>
                            <div className="flex min-w-0 flex-col gap-1">
                                <span className="text-xs leading-4 font-medium tracking-[0.002em] text-navy-100">
                                    Semester
                                </span>
                                <span className="text-sm leading-5 font-semibold text-white">
                                    —
                                </span>
                            </div>
                        </div>
                    </section>

                    <section aria-label="Dosen pembimbing">
                        {supervisionsLoading ? (
                            <div
                                aria-busy="true"
                                aria-label="Memuat dosen pembimbing"
                                className="flex items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-3.5"
                            >
                                <Skeleton className="size-11 shrink-0 rounded-full" />
                                <div className="flex flex-1 flex-col gap-1.5">
                                    <Skeleton className="h-3 w-28" />
                                    <Skeleton className="h-4 w-44" />
                                    <Skeleton className="h-3 w-36" />
                                </div>
                            </div>
                        ) : supervisionsError ? (
                            <div
                                role="alert"
                                className="rounded-2xl border border-[#DCE3EC] bg-white px-3.5 py-3.5 text-xs leading-4 font-medium text-[#5A6A80]"
                            >
                                Gagal memuat data dosen pembimbing.
                            </div>
                        ) : supervisions.length === 0 ? (
                            <Link
                                href={
                                    supervisorsIndexRoute({
                                        current_team: teamSlug,
                                    }).url
                                }
                                className="flex items-center justify-between gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-3.5 py-3.5 text-left transition-colors hover:bg-navy-050/50"
                            >
                                <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                    Belum ada dosen pembimbing. Pilih dosen
                                    pembimbing.
                                </span>
                                <img
                                    src={chevronRightIcon}
                                    alt=""
                                    aria-hidden="true"
                                    className="size-[18px] shrink-0"
                                    draggable={false}
                                />
                            </Link>
                        ) : (
                            <div className="flex flex-col divide-y divide-[#DCE3EC] rounded-2xl border border-[#DCE3EC] bg-white px-3.5">
                                {supervisions.map((supervision) => (
                                    <Link
                                        key={supervision.id}
                                        href={
                                            supervisorRoute({
                                                current_team: teamSlug,
                                            }).url
                                        }
                                        className="flex w-full items-center gap-3 py-3.5 text-left transition-colors hover:bg-navy-050/50"
                                    >
                                        <span
                                            aria-hidden="true"
                                            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-700"
                                        >
                                            {getInitials(
                                                supervision.lecturer.name,
                                            )}
                                        </span>
                                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                            <span className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                                Dosen pembimbing
                                            </span>
                                            <span className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                                {supervision.lecturer.name}
                                            </span>
                                            <span className="truncate text-xs leading-4 font-medium tracking-[0.002em] text-[#46566B]">
                                                {getSupervisionRoleLabel(
                                                    supervision.role_type,
                                                )}{' '}
                                                · {supervision.academic_period}
                                            </span>
                                        </span>
                                        <img
                                            src={chevronRightIcon}
                                            alt=""
                                            aria-hidden="true"
                                            className="size-[18px] shrink-0"
                                            draggable={false}
                                        />
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>

                    <section
                        aria-labelledby="profile-academic-heading"
                        className="flex flex-col gap-2.5"
                    >
                        <SectionHeading
                            id="profile-academic-heading"
                            title="Data akademik"
                            aside="Dari SIAKAD"
                        />
                        <div className="flex flex-col divide-y divide-[#DCE3EC] rounded-2xl border border-[#DCE3EC] bg-white px-3.5">
                            <InfoRow
                                icon={graduationCapIcon}
                                label="Program studi"
                                value={departmentValue}
                            />
                            <InfoRow
                                icon={userIcon}
                                label="Nama lengkap"
                                value={user.name?.trim() || '—'}
                            />
                            <InfoRow
                                icon={mailIcon}
                                label="Email kampus"
                                value={emailValue}
                            />
                        </div>
                    </section>

                    <section
                        aria-labelledby="profile-settings-heading"
                        className="flex flex-col gap-2.5"
                    >
                        <SectionHeading
                            id="profile-settings-heading"
                            title="Pengaturan"
                        />
                        <div className="flex flex-col divide-y divide-[#DCE3EC] rounded-2xl border border-[#DCE3EC] bg-white px-3.5">
                            <SettingRow
                                icon={bellIcon}
                                title="Notifikasi & pengingat"
                                description="Pengingat sesi, catatan, dan tenggat tugas"
                                href={
                                    notificationsRoute({
                                        current_team: teamSlug,
                                    }).url
                                }
                            />
                            <SettingRow
                                icon={shieldIcon}
                                title="Keamanan akun"
                                description="Kata sandi dikelola SSO kampus"
                                href={securityEditRoute().url}
                            />
                            <SettingRow
                                icon={helpIcon}
                                title="Bantuan & panduan"
                                description="Cara mengajukan jadwal dan mengisi catatan"
                                href={helpRoute({ current_team: teamSlug }).url}
                            />
                        </div>
                    </section>

                    <div className="flex flex-col gap-3 pt-2">
                        <button
                            type="button"
                            onClick={handleLogout}
                            className="mx-auto rounded-full px-5 py-2.5 text-[15px] leading-5 font-semibold text-[#A3231B] transition-colors hover:bg-[#A3231B]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                        >
                            Keluar dari akun
                        </button>
                        <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                            Kamu akan kembali ke halaman masuk. Tidak ada data
                            yang dihapus.
                        </p>
                    </div>

                    <footer className="flex flex-col items-center gap-0.5 text-center text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                        <p>Portal Bimbingan UTY · Versi 1.0.0</p>
                        <p>Data akun disinkronkan dari SIAKAD setiap hari.</p>
                    </footer>
                </main>
            </StudentShell>
        </>
    );
}
