import { Head, Link, usePage } from '@inertiajs/react';
import { Building2, Clock, FileText, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { useStudentLecturers } from '@/domains/student/hooks/use-student-portal';
import { getInitials } from '@/domains/student/utils/student-document-view';
import {
    apply as supervisorApplyRoute,
    index as supervisorsIndexRoute,
} from '@/routes/student/supervisors';

type Props = {
    lecturerId: string;
};

export default function StudentSupervisorDetail({ lecturerId }: Props) {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? '';

    const {
        data: lecturers = [],
        isLoading,
        isError,
        refetch,
    } = useStudentLecturers();

    const lecturer = lecturers.find((item) => item.id === lecturerId) ?? null;
    const backHref = supervisorsIndexRoute({ current_team: teamSlug }).url;

    const expertiseTags = (lecturer?.expertise ?? '')
        .split(/[,;/|]+/)
        .map((item) => item.trim())
        .filter(Boolean);

    const quotaRatio =
        lecturer && lecturer.supervision_quota > 0
            ? Math.min(
                  100,
                  Math.round(
                      (lecturer.active_students / lecturer.supervision_quota) *
                          100,
                  ),
              )
            : 0;

    return (
        <>
            <Head title="Profil dosen" />
            <StudentSubpageFrame>
                <StudentAppBar title="Profil dosen" backHref={backHref} />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    {isLoading ? (
                        <div
                            aria-busy="true"
                            aria-label="Memuat profil dosen"
                            className="flex flex-col gap-4"
                        >
                            <Skeleton className="h-[156px] w-full rounded-2xl" />
                            <Skeleton className="h-[96px] w-full rounded-2xl" />
                            <Skeleton className="h-[120px] w-full rounded-2xl" />
                            <Skeleton className="h-12 w-full rounded-full" />
                        </div>
                    ) : isError ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat profil dosen
                            </h2>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : !lecturer ? (
                        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center">
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Dosen tidak ditemukan
                            </h2>
                            <Link
                                href={backHref}
                                className="inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Kembali ke daftar dosen
                            </Link>
                        </div>
                    ) : (
                        <>
                            <section className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-6 text-center">
                                <span
                                    aria-hidden="true"
                                    className="flex size-16 items-center justify-center rounded-full bg-navy-050 font-display text-lg leading-6 font-semibold text-navy-800"
                                >
                                    {getInitials(lecturer.name)}
                                </span>
                                <h2 className="mt-1 font-display text-[19px] leading-6 font-semibold text-navy-900">
                                    {lecturer.name}
                                </h2>
                                <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                    {lecturer.department
                                        ? `Dosen ${lecturer.department}`
                                        : 'Dosen Pembimbing'}
                                </p>
                            </section>

                            <section
                                aria-label="Kuota bimbingan"
                                className="flex flex-col gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white p-4"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                        Kuota bimbingan
                                    </h3>
                                    <span className="text-xs leading-4 font-semibold text-navy-700">
                                        {lecturer.remaining_quota > 0
                                            ? `${lecturer.remaining_quota} slot tersisa`
                                            : 'Kuota penuh'}
                                    </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-navy-100">
                                    <div
                                        className="h-full rounded-full bg-gold-500 transition-all"
                                        style={{ width: `${quotaRatio}%` }}
                                    />
                                </div>
                                <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                    {lecturer.active_students} dari{' '}
                                    {lecturer.supervision_quota} mahasiswa sudah
                                    terisi
                                </p>
                            </section>

                            <section className="flex flex-col gap-2.5">
                                <h3 className="text-xs leading-4 font-semibold text-[#46566B]">
                                    Bidang keahlian
                                </h3>
                                {expertiseTags.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {expertiseTags.map((tag) => (
                                            <span
                                                key={tag}
                                                className="inline-flex items-center rounded-full bg-navy-050 px-3.5 py-1.5 text-xs leading-4 font-semibold text-navy-800"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-xs leading-4 text-[#5A6A80]">
                                        Bidang keahlian belum dicantumkan.
                                    </p>
                                )}
                            </section>

                            <section className="flex flex-col gap-2.5">
                                <h3 className="text-xs leading-4 font-semibold text-[#46566B]">
                                    Informasi bimbingan
                                </h3>
                                <div className="flex flex-col gap-3.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                            <Building2
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                                Program studi
                                            </span>
                                            <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                {lecturer.department || '—'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                            <Users
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                                Status penerimaan
                                            </span>
                                            <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                {lecturer.can_accept_application
                                                    ? 'Menerima pengajuan bimbingan baru'
                                                    : 'Kuota bimbingan penuh'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                            <Clock
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                                Perkiraan respons
                                            </span>
                                            <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                Maksimal 3 hari kerja
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                            <FileText
                                                aria-hidden="true"
                                                className="size-4"
                                            />
                                        </span>
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                                Yang perlu disiapkan
                                            </span>
                                            <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                Judul sementara dan gambaran
                                                singkat topik
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <div className="pt-1">
                                {lecturer.can_accept_application ? (
                                    <Link
                                        href={
                                            supervisorApplyRoute({
                                                current_team: teamSlug,
                                                lecturerId: lecturer.id,
                                            }).url
                                        }
                                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                    >
                                        Ajukan sebagai pembimbing
                                    </Link>
                                ) : (
                                    <button
                                        type="button"
                                        disabled
                                        className="flex h-12 w-full cursor-not-allowed items-center justify-center rounded-full bg-[#7B8BA0] px-5 text-[15px] leading-5 font-semibold text-white"
                                    >
                                        Kuota pembimbing penuh
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </main>
            </StudentSubpageFrame>
        </>
    );
}
