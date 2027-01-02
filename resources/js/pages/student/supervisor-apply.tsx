import { Head, Link, usePage } from '@inertiajs/react';
import { Clock, FileText, Loader2, UserPlus } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { StudentConfirmationView } from '@/domains/student/components/student-ui-primitives';
import {
    useCreateSupervisionApplication,
    useStudentLecturers,
} from '@/domains/student/hooks/use-student-portal';
import type { StudentSupervisionApplication } from '@/domains/student/types';
import { getInitials } from '@/domains/student/utils/student-document-view';
import { dashboard as dashboardRoute } from '@/routes';
import { index as applicationsIndexRoute } from '@/routes/student/supervision-applications';
import {
    index as supervisorsIndexRoute,
    show as supervisorDetailRoute,
} from '@/routes/student/supervisors';
import type { SupervisionRole } from '@/shared/constants/enums';
import {
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';

type Props = {
    lecturerId: string;
};

type GuidanceTypeValue = 'skripsi' | 'kerja_praktik' | 'akademik' | 'mbkm';

const GUIDANCE_OPTIONS: Array<{ value: GuidanceTypeValue; label: string }> = [
    { value: 'skripsi', label: 'Skripsi' },
    { value: 'kerja_praktik', label: 'Kerja Praktik' },
    { value: 'akademik', label: 'Akademik' },
    { value: 'mbkm', label: 'MBKM' },
];

const ROLE_OPTIONS: Array<{ value: SupervisionRole; label: string }> = [
    { value: 'pembimbing_1', label: 'Pembimbing 1' },
    { value: 'pembimbing_2', label: 'Pembimbing 2' },
];

const formatEstimateDate = (baseDate = new Date()) => {
    const target = new Date(baseDate.getTime() + 3 * 24 * 60 * 60 * 1000);

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(target);
};

export default function StudentSupervisorApply({ lecturerId }: Props) {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? '';

    const { data: lecturers = [], isLoading } = useStudentLecturers();
    const createMutation = useCreateSupervisionApplication();

    const lecturer = lecturers.find((item) => item.id === lecturerId) ?? null;

    const [guidanceType, setGuidanceType] =
        useState<GuidanceTypeValue>('skripsi');
    const [roleType, setRoleType] = useState<SupervisionRole>('pembimbing_1');
    const [thesisTitle, setThesisTitle] = useState('');
    const [topicOverview, setTopicOverview] = useState('');
    const [lecturerReason, setLecturerReason] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [submittedApp, setSubmittedApp] =
        useState<StudentSupervisionApplication | null>(null);

    const detailHref = supervisorDetailRoute({
        current_team: teamSlug,
        lecturerId,
    }).url;
    const supervisorsHref = supervisorsIndexRoute({
        current_team: teamSlug,
    }).url;
    const applicationsHref = applicationsIndexRoute({
        current_team: teamSlug,
    }).url;
    const dashboardHref = dashboardRoute({ current_team: teamSlug }).url;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setErrorMessage(null);

        const cleanTitle = thesisTitle.trim();
        const combinedReason = [
            topicOverview.trim(),
            lecturerReason.trim()
                ? `Alasan memilih dosen: ${lecturerReason.trim()}`
                : '',
        ]
            .filter(Boolean)
            .join('\n\n');

        if (!cleanTitle && !combinedReason) {
            setErrorMessage(
                'Isi judul sementara atau gambaran topik terlebih dahulu.',
            );
            return;
        }

        createMutation.mutate(
            {
                lecturer_id: lecturerId,
                guidance_type: guidanceType,
                role_type: roleType,
                thesis_title: cleanTitle || null,
                reason: combinedReason || null,
            },
            {
                onSuccess: (application) => {
                    setSubmittedApp(application);
                    toast.success('Pengajuan pembimbing berhasil dikirim');
                },
                onError: (error) => {
                    const message = getUserFriendlyMessage(
                        handleApiError(error),
                    );
                    setErrorMessage(message);
                    toast.error(message);
                },
            },
        );
    };

    if (submittedApp) {
        return (
            <>
                <Head title="Pengajuan terkirim" />
                <StudentSubpageFrame>
                    <StudentAppBar
                        title="Pengajuan terkirim"
                        backHref={dashboardHref}
                    />
                    <StudentConfirmationView
                        tone="success"
                        title="Pengajuan sudah dikirim"
                        description={`${lecturer?.name ?? submittedApp.lecturer?.name ?? 'Dosen pembimbing'} akan menerima notifikasi. Kamu akan dikabari begitu ada jawaban.`}
                        rows={[
                            {
                                icon: (
                                    <UserPlus
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label: 'Calon pembimbing',
                                value:
                                    lecturer?.name ??
                                    submittedApp.lecturer?.name ??
                                    '—',
                            },
                            {
                                icon: (
                                    <FileText
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label: 'Judul sementara',
                                value:
                                    submittedApp.thesis_title ||
                                    thesisTitle.trim() ||
                                    '—',
                            },
                            {
                                icon: (
                                    <Clock
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label: 'Perkiraan dijawab',
                                value: `Paling lambat ${formatEstimateDate()}`,
                            },
                        ]}
                        primaryAction={{
                            label: 'Lihat status pengajuan',
                            href: applicationsHref,
                        }}
                        secondaryAction={{
                            label: 'Kembali ke Beranda',
                            href: dashboardHref,
                        }}
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    return (
        <>
            <Head title="Ajukan pembimbing" />
            <StudentSubpageFrame>
                <StudentAppBar
                    title="Ajukan pembimbing"
                    backHref={detailHref}
                />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    {isLoading ? (
                        <Skeleton className="h-[82px] w-full rounded-2xl" />
                    ) : lecturer ? (
                        <section className="flex items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-3.5">
                            <span
                                aria-hidden="true"
                                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-050 font-display text-sm leading-5 font-semibold text-navy-800"
                            >
                                {getInitials(lecturer.name)}
                            </span>
                            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                <h2 className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                    {lecturer.name}
                                </h2>
                                <p className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                                    {lecturer.expertise ||
                                        lecturer.department ||
                                        'Dosen Pembimbing'}
                                </p>
                                <p className="text-xs leading-4 font-medium text-[#46566B]">
                                    {lecturer.remaining_quota} slot tersisa
                                </p>
                            </div>
                            <Link
                                href={supervisorsHref}
                                className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-navy-800 px-4 text-xs leading-4 font-semibold text-white transition-colors hover:bg-navy-700"
                            >
                                Ganti
                            </Link>
                        </section>
                    ) : null}

                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4"
                        noValidate
                    >
                        <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="guidance-type"
                                    className="text-xs leading-4 font-semibold text-[#101B2D]"
                                >
                                    Jenis bimbingan
                                </label>
                                <select
                                    id="guidance-type"
                                    value={guidanceType}
                                    onChange={(event) =>
                                        setGuidanceType(
                                            event.target
                                                .value as GuidanceTypeValue,
                                        )
                                    }
                                    className="h-11 rounded-xl border border-[#DCE3EC] bg-white px-3 text-sm leading-5 text-[#101B2D] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                                >
                                    {GUIDANCE_OPTIONS.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <label
                                    htmlFor="role-type"
                                    className="text-xs leading-4 font-semibold text-[#101B2D]"
                                >
                                    Peran pembimbing
                                </label>
                                <select
                                    id="role-type"
                                    value={roleType}
                                    onChange={(event) =>
                                        setRoleType(
                                            event.target
                                                .value as SupervisionRole,
                                        )
                                    }
                                    className="h-11 rounded-xl border border-[#DCE3EC] bg-white px-3 text-sm leading-5 text-[#101B2D] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                                >
                                    {ROLE_OPTIONS.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-col gap-1">
                            <label
                                htmlFor="thesis-title"
                                className="text-xs leading-4 font-semibold text-[#101B2D]"
                            >
                                Judul sementara
                            </label>
                            <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                Masih bisa diubah setelah disetujui.
                            </p>
                            <textarea
                                id="thesis-title"
                                rows={2}
                                value={thesisTitle}
                                onChange={(event) =>
                                    setThesisTitle(event.target.value)
                                }
                                placeholder="Contoh: Aplikasi Peminjaman Alat Laboratorium Berbasis Web"
                                className="mt-1 w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="topic-overview"
                                className="text-xs leading-4 font-semibold text-[#101B2D]"
                            >
                                Gambaran topik
                            </label>
                            <textarea
                                id="topic-overview"
                                rows={4}
                                value={topicOverview}
                                onChange={(event) =>
                                    setTopicOverview(event.target.value)
                                }
                                placeholder="Jelaskan masalah yang ingin diselesaikan, metode, dan hasil yang diharapkan."
                                className="w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="lecturer-reason"
                                className="text-xs leading-4 font-semibold text-[#101B2D]"
                            >
                                Alasan memilih dosen ini (opsional)
                            </label>
                            <textarea
                                id="lecturer-reason"
                                rows={2}
                                value={lecturerReason}
                                onChange={(event) =>
                                    setLecturerReason(event.target.value)
                                }
                                placeholder="Contoh: topik saya sesuai dengan bidang Bapak/Ibu."
                                className="w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                            />
                        </div>

                        {errorMessage ? (
                            <p
                                role="alert"
                                className="rounded-xl bg-[#FDECEC] px-3.5 py-2.5 text-xs leading-4 font-medium text-[#A3231B]"
                            >
                                {errorMessage}
                            </p>
                        ) : null}

                        <aside className="flex items-start gap-2.5 rounded-xl bg-[#EEF3F9] p-3.5 text-xs leading-4 font-medium text-[#46566B]">
                            <Clock
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-navy-800"
                            />
                            <p>
                                Dosen biasanya menjawab dalam 3 hari kerja.
                                Selama menunggu, kamu belum bisa mengajukan ke
                                dosen lain.
                            </p>
                        </aside>

                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {createMutation.isPending ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : null}
                            Kirim pengajuan
                        </button>
                    </form>
                </main>
            </StudentSubpageFrame>
        </>
    );
}
