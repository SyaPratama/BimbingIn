import { Head, Link, usePage } from '@inertiajs/react';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { request as passwordRequestRoute } from '@/routes/password';
import { profile as profileRoute } from '@/routes/student';

const GUIDE_STEPS = [
    {
        step: 1,
        title: 'Ajukan jadwal',
        description: 'Pilih dosen, tanggal, dan slot yang tersedia.',
    },
    {
        step: 2,
        title: 'Hadiri sesi bimbingan',
        description: 'Datang sesuai jadwal atau buka tautan daring.',
    },
    {
        step: 3,
        title: 'Isi catatan sesi',
        description: 'Lengkapi catatan maksimal 3 hari setelah sesi.',
    },
    {
        step: 4,
        title: 'Tunggu verifikasi dosen',
        description: 'Dosen menyetujui atau meminta perbaikan catatan.',
    },
];

export default function StudentHelp() {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const profileHref = profileRoute({ current_team: teamSlug }).url;

    return (
        <>
            <Head title="Bantuan & panduan" />
            <StudentSubpageFrame>
                <StudentAppBar
                    title="Bantuan & panduan"
                    backHref={profileHref}
                />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-1 pb-8">
                    <p className="text-sm leading-5 text-[#46566B]">
                        Alur bimbingan dari pengajuan jadwal sampai catatan
                        terverifikasi.
                    </p>

                    <section className="flex flex-col gap-4 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                        {GUIDE_STEPS.map((item) => (
                            <div
                                key={item.step}
                                className="flex items-start gap-3"
                            >
                                <span
                                    aria-hidden="true"
                                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-navy-050 text-xs leading-4 font-semibold text-navy-800"
                                >
                                    {item.step}
                                </span>
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                        {item.title}
                                    </h2>
                                    <p className="text-xs leading-4 text-[#5A6A80]">
                                        {item.description}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </section>

                    <section className="flex flex-col gap-1.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                        <h2 className="text-[15px] leading-6 font-semibold text-[#101B2D]">
                            Butuh bantuan akun?
                        </h2>
                        <p className="text-sm leading-5 text-[#46566B]">
                            Buka halaman Bantuan akun untuk reset kata sandi
                            atau menghubungi admin prodi.
                        </p>
                    </section>

                    <div className="flex flex-col gap-3 pt-1">
                        <Link
                            href={passwordRequestRoute().url}
                            className="flex h-12 w-full items-center justify-center rounded-full border border-[#C3CEDD] bg-white px-5 text-[15px] leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                        >
                            Buka bantuan akun
                        </Link>
                        <Link
                            href={profileHref}
                            className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                        >
                            Kembali ke Profil
                        </Link>
                    </div>
                </main>
            </StudentSubpageFrame>
        </>
    );
}
