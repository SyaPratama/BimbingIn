import { Head, Link, usePage } from '@inertiajs/react';
import { Clock, FileText, Loader2, UserPlus } from 'lucide-react';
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
    StudentStatusPill,
    StudentStatusTimeline,
    type TimelineStep,
} from '@/domains/student/components/student-ui-primitives';
import {
    useCancelSupervisionApplication,
    useStudentSupervisionApplications,
} from '@/domains/student/hooks/use-student-portal';
import type { StudentSupervisionApplication } from '@/domains/student/types';
import { getSupervisionRoleLabel } from '@/domains/student/utils/student-document-view';
import { dashboard as dashboardRoute } from '@/routes';
import { supervisor as supervisorRoute } from '@/routes/student';
import { create as scheduleCreateRoute } from '@/routes/student/schedule';
import {
    apply as supervisorApplyRoute,
    index as supervisorsIndexRoute,
} from '@/routes/student/supervisors';
import {
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';

const formatDateTime = (value?: string | null) => {
    if (!value) {
        return '—';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    const day = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(date);

    const time = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(date);

    return `${day} · ${time}`;
};

const formatDeadlineDate = (submittedAt?: string | null) => {
    const base = submittedAt ? new Date(submittedAt) : new Date();
    const target = new Date(base.getTime() + 3 * 24 * 60 * 60 * 1000);

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(target);
};

const buildReferenceCode = (application: StudentSupervisionApplication) =>
    `PBG-${application.id.slice(0, 8).toUpperCase()}`;

const buildTimeline = (
    application: StudentSupervisionApplication,
): TimelineStep[] => {
    const submittedText = formatDateTime(application.submitted_at);
    const decidedText = formatDateTime(application.decided_at);

    if (application.status === 'accepted') {
        return [
            {
                title: 'Pengajuan terkirim',
                subtitle: submittedText,
                state: 'done',
            },
            {
                title: 'Ditinjau dosen',
                subtitle: decidedText,
                state: 'done',
            },
            {
                title: 'Pembimbing ditetapkan',
                subtitle: decidedText,
                state: 'done',
            },
        ];
    }

    if (
        application.status === 'rejected' ||
        application.status === 'cancelled' ||
        application.status === 'terminated'
    ) {
        return [
            {
                title: 'Pengajuan terkirim',
                subtitle: submittedText,
                state: 'done',
            },
            {
                title: 'Ditinjau dosen',
                subtitle:
                    application.status === 'cancelled'
                        ? 'Dibatalkan sebelum ditinjau'
                        : decidedText,
                state: application.status === 'cancelled' ? 'pending' : 'done',
            },
            {
                title:
                    application.status === 'cancelled'
                        ? 'Pengajuan dibatalkan'
                        : application.status === 'terminated'
                          ? 'Bimbingan diakhiri'
                          : 'Pengajuan ditolak',
                subtitle: formatDateTime(
                    application.decided_at ?? application.ended_at,
                ),
                state: 'rejected',
            },
        ];
    }

    return [
        {
            title: 'Pengajuan terkirim',
            subtitle: submittedText,
            state: 'done',
        },
        {
            title: 'Ditinjau dosen',
            subtitle: 'Menunggu jawaban',
            state: 'pending',
        },
        {
            title: 'Pembimbing ditetapkan',
            subtitle: 'Setelah disetujui',
            state: 'pending',
        },
    ];
};

export default function StudentSupervisionApplications() {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? '';

    const {
        data: applications = [],
        isLoading,
        isError,
        refetch,
    } = useStudentSupervisionApplications();
    const cancelMutation = useCancelSupervisionApplication();

    const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
    const [selectedAppId, setSelectedAppId] = useState<string | null>(null);

    const dashboardHref = dashboardRoute({ current_team: teamSlug }).url;
    const supervisorsHref = supervisorsIndexRoute({
        current_team: teamSlug,
    }).url;
    const supervisorHref = supervisorRoute({ current_team: teamSlug }).url;
    const scheduleCreateHref = scheduleCreateRoute({
        current_team: teamSlug,
    }).url;

    const latestApplication =
        applications.find((item) => item.id === selectedAppId) ??
        applications[0] ??
        null;

    const handleConfirmCancel = () => {
        if (!latestApplication) {
            return;
        }

        cancelMutation.mutate(latestApplication.id, {
            onSuccess: () => {
                setCancelDialogOpen(false);
                toast.success('Pengajuan pembimbing berhasil dibatalkan');
            },
            onError: (error) => {
                toast.error(getUserFriendlyMessage(handleApiError(error)));
            },
        });
    };

    const statusMeta = (() => {
        switch (latestApplication?.status) {
            case 'accepted':
                return {
                    pill: (
                        <StudentStatusPill tone="success" icon="check">
                            Diterima
                        </StudentStatusPill>
                    ),
                    heading: 'Kamu sudah punya pembimbing',
                    subtitle: `${latestApplication.lecturer?.name ?? 'Dosen'} menyetujui pengajuanmu.`,
                };
            case 'rejected':
                return {
                    pill: (
                        <StudentStatusPill tone="warning" icon="refresh">
                            Ditolak
                        </StudentStatusPill>
                    ),
                    heading: 'Pengajuan belum disetujui',
                    subtitle:
                        'Kamu bisa memilih dosen lain atau mengajukan ulang dengan topik yang disesuaikan.',
                };
            case 'cancelled':
                return {
                    pill: (
                        <StudentStatusPill tone="neutral" icon="x">
                            Dibatalkan
                        </StudentStatusPill>
                    ),
                    heading: 'Pengajuan sudah dibatalkan',
                    subtitle:
                        'Kamu dapat memilih dosen pembimbing lain kapan saja.',
                };
            case 'terminated':
                return {
                    pill: (
                        <StudentStatusPill tone="danger" icon="x">
                            Diakhiri
                        </StudentStatusPill>
                    ),
                    heading: 'Bimbingan telah berakhir',
                    subtitle:
                        'Ajukan dosen pembimbing baru jika masih memerlukan bimbingan.',
                };
            default:
                return {
                    pill: (
                        <StudentStatusPill tone="info" icon="clock">
                            Diajukan
                        </StudentStatusPill>
                    ),
                    heading: 'Menunggu jawaban dosen',
                    subtitle: `Dijawab paling lambat ${formatDeadlineDate(latestApplication?.submitted_at)}.`,
                };
        }
    })();

    return (
        <>
            <Head title="Status pengajuan" />
            <StudentSubpageFrame>
                <StudentAppBar
                    title="Status pengajuan"
                    backHref={dashboardHref}
                />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    {isLoading ? (
                        <div
                            aria-busy="true"
                            aria-label="Memuat status pengajuan"
                            className="flex flex-col gap-4"
                        >
                            <Skeleton className="h-7 w-32 rounded-full" />
                            <Skeleton className="h-8 w-64" />
                            <Skeleton className="h-[132px] w-full rounded-2xl" />
                            <Skeleton className="h-[160px] w-full rounded-2xl" />
                        </div>
                    ) : isError ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat status pengajuan
                            </h2>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : !latestApplication ? (
                        <section className="flex flex-col items-center gap-4 rounded-[24px] border border-[#DCE3EC] bg-white px-5 py-8 text-center">
                            <span className="flex size-16 items-center justify-center rounded-full bg-navy-050 text-navy-800">
                                <UserPlus
                                    aria-hidden="true"
                                    className="size-7"
                                />
                            </span>
                            <div className="flex flex-col gap-1">
                                <h2 className="font-display text-[19px] leading-6 font-semibold text-navy-900">
                                    Belum ada pengajuan pembimbing
                                </h2>
                                <p className="text-sm leading-5 text-[#5A6A80]">
                                    Pilih dosen pembimbing yang sesuai dengan
                                    topik tugas akhirmu.
                                </p>
                            </div>
                            <Link
                                href={supervisorsHref}
                                className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white"
                            >
                                Cari dosen pembimbing
                            </Link>
                        </section>
                    ) : (
                        <>
                            {applications.length > 1 ? (
                                <div
                                    role="tablist"
                                    aria-label="Daftar pengajuan pembimbing"
                                    className="flex gap-2 overflow-x-auto pb-1"
                                >
                                    {applications.map((item) => {
                                        const active =
                                            item.id === latestApplication.id;
                                        return (
                                            <button
                                                key={item.id}
                                                type="button"
                                                role="tab"
                                                aria-selected={active}
                                                onClick={() =>
                                                    setSelectedAppId(item.id)
                                                }
                                                className={`shrink-0 rounded-full px-3.5 py-2 text-xs leading-4 transition-colors ${
                                                    active
                                                        ? 'bg-navy-800 font-semibold text-white'
                                                        : 'border border-[#DCE3EC] bg-white font-medium text-[#46566B] hover:border-navy-600'
                                                }`}
                                            >
                                                {getSupervisionRoleLabel(
                                                    item.role_type,
                                                )}{' '}
                                                ·{' '}
                                                {item.lecturer?.name ?? 'Dosen'}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : null}

                            <div className="flex items-center justify-between gap-2">
                                {statusMeta.pill}
                                <span className="font-mono text-xs leading-4 font-medium text-[#5A6A80]">
                                    {buildReferenceCode(latestApplication)}
                                </span>
                            </div>

                            <div className="flex flex-col gap-1">
                                <h2 className="font-display text-[22px] leading-7 font-semibold text-navy-900">
                                    {statusMeta.heading}
                                </h2>
                                <p className="text-sm leading-5 font-medium text-[#5A6A80]">
                                    {statusMeta.subtitle}
                                </p>
                            </div>

                            <section className="flex flex-col gap-3.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                                <div className="flex items-start gap-3">
                                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-navy-050 text-navy-800">
                                        <UserPlus
                                            aria-hidden="true"
                                            className="size-4"
                                        />
                                    </span>
                                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                            Dosen
                                        </span>
                                        <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                            {latestApplication.lecturer?.name ??
                                                '—'}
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
                                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                        <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                            Judul sementara
                                        </span>
                                        <span className="text-sm leading-5 font-semibold break-words text-[#101B2D]">
                                            {latestApplication.thesis_title ||
                                                latestApplication.reason ||
                                                '—'}
                                        </span>
                                    </div>
                                </div>
                            </section>

                            {latestApplication.status === 'accepted' &&
                            latestApplication.decision_reason ? (
                                <section className="flex flex-col gap-1 rounded-2xl bg-[#E6F4EC] p-4">
                                    <h3 className="text-xs leading-4 font-semibold text-[#146C43]">
                                        Pesan dari dosen
                                    </h3>
                                    <p className="text-sm leading-5 text-[#101B2D]">
                                        {latestApplication.decision_reason}
                                    </p>
                                </section>
                            ) : null}

                            {latestApplication.status === 'rejected' &&
                            latestApplication.decision_reason ? (
                                <section className="flex flex-col gap-1 rounded-2xl bg-[#FFF3D6] p-4">
                                    <h3 className="text-xs leading-4 font-semibold text-[#7A4B00]">
                                        Alasan dosen
                                    </h3>
                                    <p className="text-sm leading-5 text-[#101B2D]">
                                        {latestApplication.decision_reason}
                                    </p>
                                </section>
                            ) : null}

                            <StudentStatusTimeline
                                steps={buildTimeline(latestApplication)}
                            />

                            {latestApplication.status === 'submitted' ? (
                                <>
                                    <aside className="flex items-start gap-2.5 rounded-xl bg-[#EEF3F9] p-3.5 text-xs leading-4 font-medium text-[#46566B]">
                                        <Clock
                                            aria-hidden="true"
                                            className="mt-0.5 size-4 shrink-0 text-navy-800"
                                        />
                                        <p>
                                            Belum dijawab setelah 3 hari kerja?
                                            Batalkan, lalu ajukan ke dosen lain.
                                        </p>
                                    </aside>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCancelDialogOpen(true)
                                        }
                                        className="mx-auto mt-1 rounded-full px-5 py-2.5 text-[15px] leading-5 font-semibold text-[#A3231B] transition-colors hover:bg-[#A3231B]/5"
                                    >
                                        Batalkan pengajuan
                                    </button>
                                </>
                            ) : latestApplication.status === 'accepted' ? (
                                <div className="flex flex-col gap-3 pt-1">
                                    <Link
                                        href={scheduleCreateHref}
                                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                    >
                                        Ajukan jadwal pertama
                                    </Link>
                                    <Link
                                        href={supervisorHref}
                                        className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                    >
                                        Lihat profil pembimbing
                                    </Link>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-3 pt-1">
                                    <Link
                                        href={supervisorsHref}
                                        className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                                    >
                                        Pilih dosen lain
                                    </Link>
                                    {latestApplication.lecturer?.id ? (
                                        <Link
                                            href={
                                                supervisorApplyRoute({
                                                    current_team: teamSlug,
                                                    lecturerId:
                                                        latestApplication
                                                            .lecturer.id,
                                                }).url
                                            }
                                            className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                                        >
                                            Ubah topik dan ajukan ulang
                                        </Link>
                                    ) : null}
                                </div>
                            )}
                        </>
                    )}
                </main>
            </StudentSubpageFrame>

            <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <DialogContent className="rounded-[24px] border-[#DCE3EC] p-6 sm:max-w-[390px]">
                    <DialogHeader className="text-left">
                        <DialogTitle className="font-display text-[20px] leading-7 font-semibold text-navy-900">
                            Batalkan pengajuan ini?
                        </DialogTitle>
                        <DialogDescription className="text-sm leading-5 text-[#5A6A80]">
                            Pengajuan ke{' '}
                            {latestApplication?.lecturer?.name ?? 'dosen'} akan
                            ditarik. Setelah itu kamu bisa memilih dosen lain.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="mt-2 flex flex-col gap-2.5">
                        <button
                            type="button"
                            disabled={cancelMutation.isPending}
                            onClick={handleConfirmCancel}
                            className="flex h-11 w-full items-center justify-center gap-2 rounded-full text-[15px] leading-5 font-semibold text-[#A3231B] transition-colors hover:bg-[#FDECEC] disabled:opacity-60"
                        >
                            {cancelMutation.isPending ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : null}
                            Ya, batalkan
                        </button>
                        <button
                            type="button"
                            disabled={cancelMutation.isPending}
                            onClick={() => setCancelDialogOpen(false)}
                            className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                        >
                            Tetap menunggu
                        </button>
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
