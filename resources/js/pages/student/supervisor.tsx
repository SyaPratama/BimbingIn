import { Head, Link, usePage } from '@inertiajs/react';
import { Loader2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import {
    useEndSupervisionApplication,
    useStudentLecturers,
    useStudentSupervisionApplications,
    useStudentSupervisions,
} from '@/domains/student/hooks/use-student-portal';
import {
    getInitials,
    getSupervisionRoleLabel,
} from '@/domains/student/utils/student-document-view';
import { dashboard as dashboardRoute } from '@/routes';
import { create as scheduleCreateRoute } from '@/routes/student/schedule';
import { index as applicationsIndexRoute } from '@/routes/student/supervision-applications';
import { index as supervisorsIndexRoute } from '@/routes/student/supervisors';
import {
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';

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
    const { data: applications = [] } = useStudentSupervisionApplications();
    const endMutation = useEndSupervisionApplication();

    const [endTarget, setEndTarget] = useState<{
        applicationId: string;
        lecturerName: string;
    } | null>(null);
    const [endReason, setEndReason] = useState('');
    const [endError, setEndError] = useState<string | null>(null);

    const dashboardHref = dashboardRoute({ current_team: teamSlug }).url;
    const supervisorsHref = supervisorsIndexRoute({
        current_team: teamSlug,
    }).url;
    const applicationsHref = applicationsIndexRoute({
        current_team: teamSlug,
    }).url;

    const activeSupervisions = supervisions.filter(
        (item) => item.status === 'active',
    );
    const displaySupervisions =
        activeSupervisions.length > 0 ? activeSupervisions : supervisions;

    const handleConfirmEnd = () => {
        if (!endTarget) {
            return;
        }
        const trimmed = endReason.trim();
        if (!trimmed) {
            setEndError('Alasan pengakhiran bimbingan wajib diisi.');
            return;
        }
        setEndError(null);

        endMutation.mutate(
            {
                applicationId: endTarget.applicationId,
                reason: trimmed,
            },
            {
                onSuccess: () => {
                    setEndTarget(null);
                    setEndReason('');
                    toast.success('Hubungan bimbingan berhasil diakhiri');
                },
                onError: (error) => {
                    const message = getUserFriendlyMessage(
                        handleApiError(error),
                    );
                    setEndError(message);
                    toast.error(message);
                },
            },
        );
    };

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
                                href={supervisorsHref}
                                className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                            >
                                Cari dosen pembimbing
                            </Link>
                            {applications.length > 0 ? (
                                <Link
                                    href={applicationsHref}
                                    className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                >
                                    Lihat status pengajuan
                                </Link>
                            ) : null}
                        </section>
                    ) : (
                        <>
                            {displaySupervisions.map((supervision) => {
                                const lecturerMeta = lecturers.find(
                                    (item) =>
                                        item.id === supervision.lecturer.id,
                                );
                                const acceptedApplication = applications.find(
                                    (app) =>
                                        app.status === 'accepted' &&
                                        app.supervision_id === supervision.id,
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
                                            {acceptedApplication &&
                                            supervision.status === 'active' ? (
                                                <div className="border-t border-[#DCE3EC] pt-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEndReason('');
                                                            setEndError(null);
                                                            setEndTarget({
                                                                applicationId:
                                                                    acceptedApplication.id,
                                                                lecturerName:
                                                                    supervision
                                                                        .lecturer
                                                                        .name,
                                                            });
                                                        }}
                                                        className="text-xs leading-4 font-semibold text-[#A3231B] hover:underline"
                                                    >
                                                        Akhiri bimbingan ini
                                                    </button>
                                                </div>
                                            ) : null}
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
                                    href={supervisorsHref}
                                    className="flex h-12 w-full items-center justify-center rounded-full border border-[#C3CEDD] bg-white px-5 text-[15px] leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                >
                                    Ajukan pembimbing lain
                                </Link>
                                <Link
                                    href={applicationsHref}
                                    className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                >
                                    Lihat riwayat &amp; status pengajuan
                                </Link>
                            </div>
                        </>
                    )}
                </main>
            </StudentSubpageFrame>

            <Dialog
                open={endTarget !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setEndTarget(null);
                        setEndError(null);
                    }
                }}
            >
                <DialogContent className="rounded-[24px] border-[#DCE3EC] p-6 sm:max-w-[390px]">
                    <DialogHeader className="text-left">
                        <DialogTitle className="font-display text-[20px] leading-7 font-semibold text-navy-900">
                            Akhiri bimbingan?
                        </DialogTitle>
                        <DialogDescription className="text-sm leading-5 text-[#5A6A80]">
                            Hubungan bimbingan aktif dengan{' '}
                            {endTarget?.lecturerName} akan diakhiri. Riwayat
                            logbook dan dokumen tetap tersimpan.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-1 flex flex-col gap-3">
                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="end-supervision-reason"
                                className="text-xs font-semibold text-[#101B2D]"
                            >
                                Alasan pengakhiran (wajib)
                            </label>
                            <textarea
                                id="end-supervision-reason"
                                rows={3}
                                value={endReason}
                                onChange={(event) =>
                                    setEndReason(event.target.value)
                                }
                                placeholder="Contoh: perubahan topik penelitian sehingga berpindah pembimbing."
                                className="w-full rounded-xl border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm text-[#101B2D] placeholder:text-[#5A6A80]"
                            />
                        </div>
                        {endError ? (
                            <p
                                role="alert"
                                className="text-xs font-medium text-[#A3231B]"
                            >
                                {endError}
                            </p>
                        ) : null}
                        <button
                            type="button"
                            disabled={endMutation.isPending}
                            onClick={handleConfirmEnd}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-full text-[15px] leading-5 font-semibold text-[#A3231B] transition-colors hover:bg-[#FDECEC] disabled:opacity-60"
                        >
                            {endMutation.isPending ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : null}
                            Ya, akhiri bimbingan
                        </button>
                        <button
                            type="button"
                            disabled={endMutation.isPending}
                            onClick={() => setEndTarget(null)}
                            className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                        >
                            Batal
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
