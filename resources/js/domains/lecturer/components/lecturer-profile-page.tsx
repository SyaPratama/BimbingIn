import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import { Bell, LogOut } from 'lucide-react';
import { logout } from '@/routes';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import { useLecturerStudentsPage } from '../hooks/use-lecturer-portal';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    email: string;
    identityNumber: string | null;
    teamSlug: string;
};

const PrototypeNotice = () => (
    <p className="rounded-xl border border-[#EADDA8] bg-gold-100 px-4 py-3 text-xs leading-4 font-medium text-navy-800">
        Prototipe lokal: preferensi notifikasi dan pengaturan kuota belum
        tersimpan ke server.
    </p>
);

const ProfileCard = ({
    userName,
    department,
    email,
    identityNumber,
}: {
    userName: string;
    department: string | null;
    email: string;
    identityNumber: string | null;
}) => (
    <section
        aria-label="Informasi profil dosen"
        className="flex flex-col rounded-2xl border border-[#DCE3EC] bg-white p-7"
    >
        <span className="flex size-[88px] items-center justify-center rounded-full bg-[#EFF4FA] text-[32px] leading-10 font-bold text-[#214B82]">
            {getLecturerInitials(userName)}
        </span>
        <h2 className="mt-4 text-xl leading-7 font-bold text-[#101B2D]">
            {userName}
        </h2>
        <p className="mt-2 text-sm leading-5 text-[#46566B]">
            Dosen Pembimbing · {department ?? 'Departemen belum tersedia'}
        </p>
        <dl className="mt-3 flex flex-col gap-3 border-t border-[#DCE3EC] pt-4">
            <div>
                <dt className="text-xs leading-4 text-[#5A6A80]">NIDN</dt>
                <dd className="mt-1 text-sm leading-5 text-[#101B2D]">
                    {identityNumber ?? 'Belum tersedia'}
                </dd>
            </div>
            <div>
                <dt className="text-xs leading-4 text-[#5A6A80]">
                    Email kampus
                </dt>
                <dd className="mt-1 text-sm leading-5 break-all text-[#101B2D]">
                    {email}
                </dd>
            </div>
            <div>
                <dt className="text-xs leading-4 text-[#5A6A80]">Ruang</dt>
                <dd className="mt-1 text-sm leading-5 text-[#101B2D]">
                    Belum diatur
                </dd>
            </div>
            <div>
                <dt className="text-xs leading-4 text-[#5A6A80]">
                    Jam konsultasi
                </dt>
                <dd className="mt-1 text-sm leading-5 text-[#101B2D]">
                    Belum diatur
                </dd>
            </div>
        </dl>
    </section>
);

const PreferenceRow = ({ label, value }: { label: string; value: string }) => (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(130px,auto)] items-start gap-4 text-sm leading-5">
        <dt className="text-[#46566B]">{label}</dt>
        <dd className="text-sm leading-5 font-semibold text-[#174D94]">
            {value}
        </dd>
    </div>
);

export const LecturerProfilePage = ({
    userName,
    department = null,
    email,
    identityNumber,
    teamSlug,
}: Props) => {
    const [maxQuota, setMaxQuota] = useState('12');
    const [minimumVerifiedSessions, setMinimumVerifiedSessions] = useState('8');
    const [saved, setSaved] = useState(false);
    const { data, isPending, isError, refetch } = useLecturerStudentsPage();
    const initials = getLecturerInitials(userName);
    const roleLabel = getLecturerRoleLabel(department);
    const activeStudents =
        data?.students.filter((student) => !student.is_passive).length ?? null;
    const quotaNumber = Number(maxQuota);
    const remainingSlots =
        activeStudents !== null && Number.isFinite(quotaNumber)
            ? Math.max(0, quotaNumber - activeStudents)
            : null;

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="profil"
        >
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                <header className="flex flex-col gap-1">
                    <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                        PROFIL
                    </p>
                    <h1 className="type-heading-h1 text-navy-900">
                        Profil dosen
                    </h1>
                    <p className="text-sm leading-5 text-[#46566B]">
                        Informasi akun dan preferensi ruang kerja.
                    </p>
                </header>

                <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(360px,0.9fr)_minmax(0,1.8fr)]">
                    <ProfileCard
                        userName={userName}
                        department={department}
                        email={email}
                        identityNumber={identityNumber}
                    />
                    <div className="flex min-w-0 flex-col gap-4">
                        <PrototypeNotice />

                        <section
                            aria-label="Preferensi notifikasi"
                            className="flex flex-col gap-4 rounded-2xl border border-[#DCE3EC] bg-white p-6"
                        >
                            <h2 className="text-base leading-6 font-semibold text-[#101B2D]">
                                Preferensi notifikasi
                            </h2>
                            <dl className="flex flex-col gap-4">
                                <PreferenceRow
                                    label="Email kampus"
                                    value="Aktif"
                                />
                                <PreferenceRow
                                    label="Notifikasi dalam aplikasi"
                                    value="Aktif"
                                />
                                <PreferenceRow
                                    label="Pengingat jadwal"
                                    value="30 menit sebelum sesi"
                                />
                            </dl>
                        </section>

                        <section
                            aria-label="Kuota bimbingan"
                            className="flex flex-col gap-4 rounded-2xl border border-[#DCE3EC] bg-white p-6"
                        >
                            <div>
                                <h2 className="text-base leading-6 font-semibold text-[#101B2D]">
                                    Kuota bimbingan
                                </h2>
                                <p className="mt-2 text-sm leading-5 text-[#46566B]">
                                    Atur batas mahasiswa bimbingan aktif dan
                                    jumlah sesi terverifikasi minimal untuk
                                    syarat sidang.
                                </p>
                            </div>
                            <p className="text-xs leading-4 text-[#46566B]">
                                Terpakai saat ini{' '}
                                <span className="font-semibold text-[#174D94]">
                                    {isPending
                                        ? 'Memuat...'
                                        : activeStudents === null
                                          ? 'Belum dapat dimuat'
                                          : `${activeStudents} dari ${maxQuota} · ${remainingSlots} slot tersisa`}
                                </span>
                            </p>
                            {isError ? (
                                <div
                                    role="alert"
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F3C4C0] bg-[#FDF3F2] px-3.5 py-3 text-sm text-[#B42318]"
                                >
                                    <span>
                                        Gagal memuat jumlah mahasiswa aktif.
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => void refetch()}
                                        className="font-semibold underline"
                                    >
                                        Coba lagi
                                    </button>
                                </div>
                            ) : null}
                            <form
                                onSubmit={(event) => {
                                    event.preventDefault();
                                    setSaved(true);
                                }}
                                className="flex flex-col gap-3"
                            >
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="flex flex-col gap-1.5 text-xs leading-4 font-semibold text-[#46566B]">
                                        Kuota maksimal
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={maxQuota}
                                            onChange={(event) => {
                                                setMaxQuota(event.target.value);
                                                setSaved(false);
                                            }}
                                            className="h-[52px] w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 text-sm leading-5 font-normal text-[#101B2D] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1.5 text-xs leading-4 font-semibold text-[#46566B]">
                                        Minimal sesi terverifikasi
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={minimumVerifiedSessions}
                                            onChange={(event) => {
                                                setMinimumVerifiedSessions(
                                                    event.target.value,
                                                );
                                                setSaved(false);
                                            }}
                                            className="h-[52px] w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 text-sm leading-5 font-normal text-[#101B2D] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                        />
                                    </label>
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <button
                                        type="submit"
                                        className="inline-flex h-12 min-w-[180px] items-center justify-center rounded-full bg-navy-800 px-6 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                    >
                                        Simpan kuota
                                    </button>
                                    <p className="text-sm leading-5 text-[#46566B]">
                                        Perubahan berlaku untuk pengajuan baru
                                        berikutnya.
                                    </p>
                                </div>
                                {saved ? (
                                    <p
                                        role="status"
                                        className="text-xs leading-4 font-medium text-[#137444]"
                                    >
                                        Perubahan disimpan untuk prototipe ini
                                        saja.
                                    </p>
                                ) : null}
                            </form>
                        </section>

                        <section
                            aria-label="Akses cepat"
                            className="flex flex-col gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-6"
                        >
                            <h2 className="text-base leading-6 font-semibold text-[#101B2D]">
                                Akses cepat
                            </h2>
                            <button
                                type="button"
                                disabled
                                title="Halaman notifikasi belum tersedia"
                                className="inline-flex h-12 w-full max-w-[300px] items-center justify-center gap-2 rounded-full bg-navy-800 px-6 text-sm font-semibold text-white opacity-60"
                            >
                                <Bell aria-hidden="true" className="size-4" />
                                Buka notifikasi
                            </button>
                            <Link
                                href={`/${teamSlug}/dashboard`}
                                className="inline-flex h-12 w-full max-w-[300px] items-center justify-center rounded-full border border-[#BFCBDD] px-6 text-sm font-semibold text-navy-800"
                            >
                                Kembali ke dashboard
                            </Link>
                            <button
                                type="button"
                                onClick={() => router.post(logout.url())}
                                className="inline-flex h-10 w-full max-w-[300px] items-center justify-center gap-2 text-sm font-semibold text-[#174D94]"
                            >
                                <LogOut aria-hidden="true" className="size-4" />
                                Keluar dari portal
                            </button>
                        </section>
                    </div>
                </div>
            </main>
        </LecturerShell>
    );
};
