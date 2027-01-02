import { Head, Link, usePage } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import {
    useStudentLecturers,
    useStudentSupervisions,
} from '@/domains/student/hooks/use-student-portal';
import {
    getInitials,
    getSupervisionRoleLabel,
} from '@/domains/student/utils/student-document-view';
import { dashboard as dashboardRoute } from '@/routes';
import { create as scheduleCreateRoute } from '@/routes/student/schedule';
import { index as supervisorsIndexRoute } from '@/routes/student/supervisors';

const GUIDANCE_TYPE_LABELS: Record<string, string> = {
    skripsi: 'Skripsi / Tugas Akhir',
    kerja_praktik: 'Kerja Praktik',
    akademik: 'Bimbingan Akademik',
    mbkm: 'MBKM',
};

const DetailField = ({ label, value }: { label: string; value: string }) => (
    <div className="flex flex-col gap-0.5">
        <span className="text-xs leading-4 font-medium text-[#5A6A80]">
            {label}
        </span>
        <span className="text-sm leading-5 font-semibold break-words text-[#101B2D]">
            {value}
        </span>
    </div>
);

export default function StudentSupervisor() {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? '';

    const {
        data: supervisions = [],
        isLoading,
        isError,
        refetch,
    } = useStudentSupervisions();
    const { data: lecturers = [] } = useStudentLecturers();

    const dashboardHref = dashboardRoute({ current_team: teamSlug }).url;
    const activeSupervisions = supervisions.filter(
        (item) => item.status === 'active',
    );
    const displaySupervisions =
        activeSupervisions.length > 0 ? activeSupervisions : supervisions;

    return (
        <>
            <Head title="Dosen pembimbing" />
            <StudentSubpageFrame>
                <StudentAppBar
                    title="Dosen pembimbing"
                    backHref={dashboardHref}
                />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    {isLoading ? (
                        <div
                            aria-busy="true"
                            aria-label="Memuat dosen pembimbing"
                            className="flex flex-col gap-4"
                        >
                            <Skeleton className="h-[88px] w-full rounded-2xl" />
                            <Skeleton className="h-[260px] w-full rounded-2xl" />
                            <Skeleton className="h-12 w-full rounded-full" />
                        </div>
                    ) : isError ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat data dosen pembimbing
                            </h2>
                            <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                Periksa koneksi lalu coba lagi.
                            </p>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : displaySupervisions.length === 0 ? (
                        <section className="flex flex-col items-center gap-4 rounded-[24px] border border-[#DCE3EC] bg-white px-5 py-8 text-center">
                            <span className="flex size-16 items-center justify-center rounded-full bg-navy-050 text-navy-800">
                                <UserPlus
                                    aria-hidden="true"
                                    className="size-7"
                                />
                            </span>
                            <div className="flex flex-col gap-1">
                                <h2 className="font-display text-[19px] leading-6 font-semibold text-navy-900">
                                    Belum ada dosen pembimbing
                                </h2>
                                <p className="text-sm leading-5 text-[#5A6A80]">
                                    Pilih dosen sesuai topikmu untuk mengajukan
                                    pembimbing.
                                </p>
                            </div>
                            <Link
                                href={
                                    supervisorsIndexRoute({
                                        current_team: teamSlug,
                                    }).url
                                }
                                className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                            >
                                Cari dosen pembimbing
                            </Link>
                        </section>
                    ) : (
                        <>
                            {displaySupervisions.map((supervision) => {
                                const lecturerMeta = lecturers.find(
                                    (item) =>
                                        item.id === supervision.lecturer.id,
                                );
                                const scheduleCreateHref = scheduleCreateRoute(
                                    { current_team: teamSlug },
                                    {
                                        query: {
                                            supervisionId: supervision.id,
                                        },
                                    },
                                ).url;

                                return (
                                    <div
                                        key={supervision.id}
                                        className="flex flex-col gap-3.5"
                                    >
                                        <section className="flex items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                            <span
                                                aria-hidden="true"
                                                className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy-050 font-display text-sm leading-5 font-semibold text-navy-800"
                                            >
                                                {getInitials(
                                                    supervision.lecturer.name,
                                                )}
                                            </span>
                                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                <h2 className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                                    {supervision.lecturer.name}
                                                </h2>
                                                <p className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                                                    {[
                                                        lecturerMeta?.department,
                                                        getSupervisionRoleLabel(
                                                            supervision.role_type,
                                                        ),
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </p>
                                            </div>
                                            <Link
                                                href={scheduleCreateHref}
                                                className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-navy-800 px-4 text-xs leading-4 font-semibold text-white transition-colors hover:bg-navy-700"
                                            >
                                                Ajukan
                                            </Link>
                                        </section>

                                        <section className="flex flex-col gap-4 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                            <DetailField
                                                label="Peran pembimbing"
                                                value={getSupervisionRoleLabel(
                                                    supervision.role_type,
                                                )}
                                            />
                                            <DetailField
                                                label="Bidang keahlian"
                                                value={
                                                    lecturerMeta?.expertise?.trim() ||
                                                    '—'
                                                }
                                            />
                                            <DetailField
                                                label="Program studi"
                                                value={
                                                    lecturerMeta?.department?.trim() ||
                                                    '—'
                                                }
                                            />
                                            <DetailField
                                                label="Jenis bimbingan"
                                                value={
                                                    supervision.guidance_type
                                                        ? (GUIDANCE_TYPE_LABELS[
                                                              supervision
                                                                  .guidance_type
                                                          ] ??
                                                          supervision.guidance_type)
                                                        : 'Skripsi / Tugas Akhir'
                                                }
                                            />
                                            <DetailField
                                                label="Judul tugas akhir"
                                                value={
                                                    supervision.thesis_title?.trim() ||
                                                    '—'
                                                }
                                            />
                                            <DetailField
                                                label="Periode akademik"
                                                value={
                                                    supervision.academic_period ||
                                                    '—'
                                                }
                                            />
                                            <DetailField
                                                label="Target bimbingan terverifikasi"
                                                value={`${supervision.minimum_sessions ?? 8} sesi`}
                                            />
                                        </section>
                                    </div>
                                );
                            })}

                            <div className="flex flex-col gap-3 pt-1">
                                <Link
                                    href={
                                        scheduleCreateRoute(
                                            { current_team: teamSlug },
                                            {
                                                query: {
                                                    supervisionId:
                                                        displaySupervisions[0]
                                                            .id,
                                                },
                                            },
                                        ).url
                                    }
                                    className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                >
                                    Ajukan jadwal
                                </Link>
                                <Link
                                    href={dashboardHref}
                                    className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                >
                                    Kembali ke Beranda
                                </Link>
                            </div>
                        </>
                    )}
                </main>
            </StudentSubpageFrame>
        </>
    );
}
