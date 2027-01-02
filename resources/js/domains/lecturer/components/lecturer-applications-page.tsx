import { useMemo, useState } from 'react';
import {
    ArrowLeft,
    Check,
    CircleCheck,
    CircleX,
    Clock3,
    Search,
    X,
} from 'lucide-react';
import { NotificationsButton } from '@/domains/notifications/components/notifications-dialog';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import type { LecturerSupervisionApplication } from '@/shared/types/api';
import {
    useDecideLecturerApplication,
    useEndLecturerSupervision,
    useLecturerApplications,
} from '../hooks/use-lecturer-portal';
import { formatShortDate } from '../utils/lecturer-format';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

type ApplicationTab = 'semua' | 'aktif' | 'pengajuan';
type ApplicationScreen = 'list' | 'detail' | 'result';
type DialogAction = 'accept' | 'reject' | 'end' | null;
type ApplicationDecision = 'accepted' | 'rejected';

const REJECTION_REASONS = [
    'Topik di luar bidang saya',
    'Topik perlu diperjelas',
    'Kuota bimbingan sudah penuh',
] as const;

const TAB_LABELS: Record<ApplicationTab, string> = {
    semua: 'Semua',
    aktif: 'Aktif',
    pengajuan: 'Pengajuan',
};

const STATUS_LABELS: Record<LecturerSupervisionApplication['status'], string> =
    {
        submitted: 'Diajukan',
        accepted: 'Aktif',
        rejected: 'Ditolak',
        cancelled: 'Dibatalkan',
        terminated: 'Diakhiri',
    };

const STATUS_STYLES: Record<LecturerSupervisionApplication['status'], string> =
    {
        submitted: 'bg-navy-100 text-navy-800',
        accepted: 'bg-[#E7F6EE] text-[#1E7A4C]',
        rejected: 'bg-[#FFF3D6] text-[#8A5200]',
        cancelled: 'bg-[#F0F4FA] text-[#52647D]',
        terminated: 'bg-[#FFF3D6] text-[#8A5200]',
    };

const GUIDANCE_LABELS: Record<string, string> = {
    akademik: 'Bimbingan akademik',
    skripsi: 'Skripsi',
    kerja_praktik: 'Kerja praktik',
    mbkm: 'MBKM',
};

const ROLE_LABELS: Record<string, string> = {
    pembimbing_1: 'Pembimbing 1',
    pembimbing_2: 'Pembimbing 2',
    pa: 'Dosen PA',
};

const getStatusIcon = (status: LecturerSupervisionApplication['status']) => {
    if (status === 'accepted') {
        return <Check aria-hidden="true" className="size-3" />;
    }
    if (status === 'rejected' || status === 'terminated') {
        return <CircleX aria-hidden="true" className="size-3" />;
    }
    return <Clock3 aria-hidden="true" className="size-3" />;
};

const StatusPill = ({
    status,
}: {
    status: LecturerSupervisionApplication['status'];
}) => (
    <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-medium ${STATUS_STYLES[status]}`}
    >
        {getStatusIcon(status)}
        {STATUS_LABELS[status]}
    </span>
);

const getApplicationTitle = (application: LecturerSupervisionApplication) =>
    application.thesis_title?.trim() || 'Judul belum dicantumkan';

const getApplicationRows = (
    applications: LecturerSupervisionApplication[],
    tab: ApplicationTab,
) => {
    if (tab === 'aktif') {
        return applications.filter(
            (application) => application.status === 'accepted',
        );
    }
    if (tab === 'pengajuan') {
        return applications.filter(
            (application) => application.status === 'submitted',
        );
    }
    return applications;
};

const ApplicationsList = ({
    applications,
    initials,
    onOpen,
}: {
    applications: LecturerSupervisionApplication[];
    initials: string;
    onOpen: (applicationId: string) => void;
}) => {
    const [tab, setTab] = useState<ApplicationTab>('semua');
    const [search, setSearch] = useState('');
    const activeCount = applications.filter(
        (application) => application.status === 'accepted',
    ).length;
    const pendingCount = applications.filter(
        (application) => application.status === 'submitted',
    ).length;
    const tabs: ApplicationTab[] = ['semua', 'aktif', 'pengajuan'];
    const counts: Record<ApplicationTab, number> = {
        semua: applications.length,
        aktif: activeCount,
        pengajuan: pendingCount,
    };
    const rows = useMemo(() => {
        const query = search.trim().toLocaleLowerCase();

        return getApplicationRows(applications, tab).filter((application) =>
            [
                application.student.name,
                application.thesis_title ?? '',
                application.guidance_type,
            ].some((value) => value.toLocaleLowerCase().includes(query)),
        );
    }, [applications, search, tab]);

    return (
        <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
            <header className="flex items-start justify-between gap-6">
                <div>
                    <p className="text-xs leading-4 font-semibold text-navy-700">
                        PENGAJUAN PEMBIMBING
                    </p>
                    <h1 className="type-heading-h1 mt-1 text-navy-900">
                        Pengajuan masuk
                    </h1>
                    <p className="mt-1 text-sm leading-5 text-[#46566B]">
                        {activeCount} bimbingan aktif · {pendingCount} pengajuan
                        menunggu jawaban
                    </p>
                </div>
                <div className="flex items-center gap-4 pt-1">
                    <NotificationsButton label="Notifikasi" />
                    <span className="flex size-11 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">
                        {initials}
                    </span>
                </div>
            </header>

            <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
                    <label className="relative block w-full xl:max-w-[340px]">
                        <Search
                            aria-hidden="true"
                            className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-[#5A6A80]"
                        />
                        <Input
                            type="search"
                            aria-label="Cari nama atau judul"
                            placeholder="Cari nama atau judul"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            className="h-12 rounded-xl border-[#DCE3EC] bg-white pl-10 text-sm text-[#101B2D] placeholder:text-[#68788F] focus-visible:border-navy-700 focus-visible:ring-gold-500/30"
                        />
                    </label>

                    <div
                        role="tablist"
                        aria-label="Filter pengajuan"
                        className="flex flex-wrap items-center gap-1"
                    >
                        {tabs.map((key) => {
                            const selected = tab === key;

                            return (
                                <button
                                    key={key}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    onClick={() => setTab(key)}
                                    className={`relative px-3 py-3 text-sm leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${
                                        selected
                                            ? 'font-semibold text-navy-900'
                                            : 'font-normal text-[#68788F] hover:text-navy-900'
                                    }`}
                                >
                                    {key === 'pengajuan'
                                        ? `${TAB_LABELS[key]} (${counts[key]})`
                                        : TAB_LABELS[key]}
                                    {selected ? (
                                        <span
                                            aria-hidden="true"
                                            className="absolute right-1/2 bottom-0 h-0.5 w-6 translate-x-1/2 rounded-full bg-gold-500"
                                        />
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {rows.length === 0 ? (
                    <div className="rounded-2xl border border-[#DCE3EC] bg-white p-6">
                        <p className="text-sm leading-5 text-[#5A6A80]">
                            {search.trim()
                                ? 'Tidak ada pengajuan yang cocok dengan pencarian.'
                                : 'Belum ada pengajuan pada kategori ini.'}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-2xl border border-[#DCE3EC] bg-white">
                        <table
                            aria-label="Daftar pengajuan bimbingan"
                            className="w-full min-w-[820px] border-collapse text-left"
                        >
                            <thead>
                                <tr className="border-b border-[#DCE3EC] bg-[#F0F4FA]">
                                    {[
                                        'Mahasiswa',
                                        'Judul sementara',
                                        'Diajukan',
                                        'Status',
                                        '',
                                    ].map((title, index) => (
                                        <th
                                            key={`${title}-${index}`}
                                            scope="col"
                                            className={`px-6 py-3 text-xs leading-4 font-semibold tracking-[0.002em] text-[#52647D] ${index === 4 ? 'text-right' : ''}`}
                                        >
                                            {title}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((application) => (
                                    <tr
                                        key={application.id}
                                        className="border-b border-[#DCE3EC] last:border-b-0"
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">
                                                    {getLecturerInitials(
                                                        application.student
                                                            .name,
                                                    )}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                        {
                                                            application.student
                                                                .name
                                                        }
                                                    </p>
                                                    <p className="text-xs leading-4 font-medium text-[#68788F]">
                                                        {ROLE_LABELS[
                                                            application
                                                                .role_type
                                                        ] ??
                                                            application.role_type}{' '}
                                                        ·{' '}
                                                        {GUIDANCE_LABELS[
                                                            application
                                                                .guidance_type
                                                        ] ??
                                                            application.guidance_type}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="max-w-[340px] px-6 py-4">
                                            <p className="text-sm leading-5 text-[#101B2D]">
                                                {getApplicationTitle(
                                                    application,
                                                )}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4 text-sm leading-5 text-[#101B2D]">
                                            {formatShortDate(
                                                application.submitted_at,
                                            )}
                                        </td>
                                        <td className="px-6 py-4">
                                            <StatusPill
                                                status={application.status}
                                            />
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    onOpen(application.id)
                                                }
                                                aria-label={`${application.status === 'submitted' ? 'Tinjau' : 'Lihat'} pengajuan ${application.student.name}`}
                                                className="text-xs leading-4 font-semibold text-navy-700 hover:text-navy-900 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                            >
                                                {application.status ===
                                                'submitted'
                                                    ? 'Tinjau'
                                                    : 'Lihat'}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </main>
    );
};

const ApplicationDetail = ({
    application,
    activeCount,
    pendingCount,
    onBack,
    onDecision,
    onEnd,
    isPending,
    error,
}: {
    application: LecturerSupervisionApplication;
    activeCount: number;
    pendingCount: number;
    onBack: () => void;
    onDecision: (decision: ApplicationDecision, reason?: string) => void;
    onEnd: (reason: string) => void;
    isPending: boolean;
    error: boolean;
}) => {
    const [dialog, setDialog] = useState<DialogAction>(null);
    const [reason, setReason] = useState<string>(REJECTION_REASONS[0]);
    const [endReason, setEndReason] = useState('');
    const canDecide = application.status === 'submitted';
    const canEnd = application.status === 'accepted';
    const title = getApplicationTitle(application);

    return (
        <>
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                <div className="flex flex-col gap-8">
                    <header className="flex flex-wrap items-start justify-between gap-5">
                        <div className="flex items-center gap-3">
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={onBack}
                                aria-label="Kembali ke pengajuan"
                                className="size-11 rounded-full border-[#DCE3EC] bg-white text-navy-800"
                            >
                                <ArrowLeft aria-hidden="true" />
                            </Button>
                            <button
                                type="button"
                                onClick={onBack}
                                className="text-xs leading-4 font-medium text-navy-700 hover:text-navy-900"
                            >
                                Kembali ke pengajuan
                            </button>
                        </div>
                        <div className="flex items-center gap-2 text-xs leading-4 text-[#68788F]">
                            <StatusPill status={application.status} />
                            <span>
                                Diajukan{' '}
                                {formatShortDate(application.submitted_at)}
                            </span>
                        </div>
                    </header>

                    <section className="flex flex-wrap items-center justify-between gap-5">
                        <div className="flex items-center gap-4">
                            <span className="flex size-14 items-center justify-center rounded-full bg-navy-100 text-base font-semibold text-navy-800">
                                {getLecturerInitials(application.student.name)}
                            </span>
                            <div>
                                <h1 className="type-heading-h1 text-navy-900">
                                    {application.student.name}
                                </h1>
                                <p className="mt-1 text-sm leading-5 text-[#46566B]">
                                    {ROLE_LABELS[application.role_type] ??
                                        application.role_type}{' '}
                                    ·{' '}
                                    {GUIDANCE_LABELS[
                                        application.guidance_type
                                    ] ?? application.guidance_type}
                                </p>
                            </div>
                        </div>
                    </section>

                    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,0.9fr)]">
                        <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5 lg:p-6">
                            <div className="border-b border-[#DCE3EC] pb-4">
                                <p className="text-xs leading-4 font-semibold text-[#52647D]">
                                    JUDUL SEMENTARA
                                </p>
                                <h2 className="mt-3 text-lg leading-6 font-semibold text-navy-900">
                                    {title}
                                </h2>
                            </div>
                            <div className="border-b border-[#DCE3EC] py-4">
                                <h3 className="text-xs leading-4 font-semibold text-[#52647D]">
                                    ALASAN MEMILIH DOSEN
                                </h3>
                                <p className="mt-3 text-base leading-6 text-[#18263A]">
                                    {application.reason?.trim() ||
                                        'Mahasiswa tidak menyertakan alasan.'}
                                </p>
                            </div>
                            {application.status === 'rejected' ||
                            application.status === 'terminated' ? (
                                <div className="pt-4">
                                    <h3 className="text-xs leading-4 font-semibold text-[#52647D]">
                                        {application.status === 'rejected'
                                            ? 'ALASAN PENOLAKAN'
                                            : 'ALASAN MENGAKHIRI BIMBINGAN'}
                                    </h3>
                                    <p className="mt-3 text-base leading-6 text-[#18263A]">
                                        {application.decision_reason || '-'}
                                    </p>
                                </div>
                            ) : null}
                        </section>

                        <aside className="flex flex-col gap-6">
                            <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5">
                                <h2 className="text-lg leading-6 font-semibold text-navy-900">
                                    Keputusan
                                </h2>
                                <p className="mt-3 text-xs leading-4 text-[#46566B]">
                                    {canDecide
                                        ? 'Pilih terima untuk membuat bimbingan aktif, atau tolak dengan alasan yang akan tersimpan pada pengajuan.'
                                        : canEnd
                                          ? 'Bimbingan ini aktif. Mengakhiri bimbingan memerlukan alasan dan akan memperbarui status melalui API.'
                                          : `Status saat ini: ${STATUS_LABELS[application.status]}.`}
                                </p>
                                {error ? (
                                    <p
                                        role="alert"
                                        className="mt-3 rounded-lg bg-[#FCE9E8] p-3 text-sm text-[#B42318]"
                                    >
                                        Perubahan belum tersimpan. Periksa
                                        koneksi atau status pengajuan lalu coba
                                        lagi.
                                    </p>
                                ) : null}
                                {canDecide ? (
                                    <>
                                        <Button
                                            type="button"
                                            disabled={isPending}
                                            onClick={() => setDialog('accept')}
                                            className="mt-3 h-12 w-full rounded-full bg-navy-800 text-sm font-semibold text-white hover:bg-navy-700"
                                        >
                                            Terima pengajuan
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            disabled={isPending}
                                            onClick={() => setDialog('reject')}
                                            className="mt-2 h-10 w-full rounded-full text-sm font-semibold text-[#C52216] hover:bg-red-50 hover:text-[#A61B12]"
                                        >
                                            Tolak pengajuan
                                        </Button>
                                    </>
                                ) : null}
                                {canEnd ? (
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        disabled={isPending}
                                        onClick={() => setDialog('end')}
                                        className="mt-3 h-12 w-full rounded-full text-sm font-semibold text-[#C52216] hover:bg-red-50 hover:text-[#A61B12]"
                                    >
                                        Akhiri bimbingan
                                    </Button>
                                ) : null}
                                <div className="mt-3 border-t border-[#DCE3EC] pt-3">
                                    <p className="text-xs leading-4 text-[#5A6A80]">
                                        {activeCount} bimbingan aktif ·{' '}
                                        {pendingCount} pengajuan menunggu
                                    </p>
                                </div>
                            </section>

                            <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5">
                                <h2 className="text-lg leading-6 font-semibold text-navy-900">
                                    Ringkasan
                                </h2>
                                <dl className="mt-4 flex flex-col gap-3 text-xs leading-4">
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#68788F]">
                                            Jenis bimbingan
                                        </dt>
                                        <dd className="font-semibold text-[#18263A]">
                                            {GUIDANCE_LABELS[
                                                application.guidance_type
                                            ] ?? application.guidance_type}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#68788F]">
                                            Peran dosen
                                        </dt>
                                        <dd className="font-semibold text-[#18263A]">
                                            {ROLE_LABELS[
                                                application.role_type
                                            ] ?? application.role_type}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#68788F]">
                                            Diajukan
                                        </dt>
                                        <dd className="font-semibold text-[#18263A]">
                                            {formatShortDate(
                                                application.submitted_at,
                                            )}
                                        </dd>
                                    </div>
                                </dl>
                                <button
                                    type="button"
                                    onClick={onBack}
                                    className="mt-4 text-xs leading-4 font-semibold text-navy-700 hover:text-navy-900"
                                >
                                    Lihat semua pengajuan
                                </button>
                            </section>
                        </aside>
                    </div>
                </div>
            </main>

            <Dialog
                open={dialog !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setDialog(null);
                    }
                }}
            >
                {dialog === 'accept' ? (
                    <DialogContent className="max-w-[520px] rounded-[24px] border-0 bg-white p-7 shadow-xl sm:max-w-[520px] [&>button]:hidden">
                        <DialogHeader className="gap-3">
                            <DialogTitle className="text-xl leading-7 font-semibold text-navy-900">
                                Terima {application.student.name.split(' ')[0]}{' '}
                                sebagai mahasiswa bimbingan?
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-5 text-[#52647D]">
                                Bimbingan akan diaktifkan dan pengajuan
                                diperbarui melalui API.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="grid grid-cols-2 gap-3 sm:justify-stretch">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDialog(null)}
                                className="h-12 rounded-full border-[#C6D3E5] text-sm font-semibold text-navy-800"
                            >
                                Kembali
                            </Button>
                            <Button
                                type="button"
                                disabled={isPending}
                                onClick={() => onDecision('accepted')}
                                className="h-12 rounded-full bg-navy-800 text-sm font-semibold text-white hover:bg-navy-700"
                            >
                                Ya, terima
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                ) : null}
                {dialog === 'reject' ? (
                    <DialogContent className="max-w-[520px] rounded-[24px] border-0 bg-white p-7 shadow-xl sm:max-w-[520px] [&>button]:hidden">
                        <DialogHeader className="gap-3">
                            <DialogTitle className="text-xl leading-7 font-semibold text-navy-900">
                                Tolak pengajuan {application.student.name}?
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-5 text-[#52647D]">
                                Alasan terpilih akan dikirim dan disimpan pada
                                pengajuan.
                            </DialogDescription>
                        </DialogHeader>
                        <fieldset className="mt-1">
                            <legend className="mb-3 text-xs leading-4 font-semibold text-[#46566B]">
                                Alasan penolakan
                            </legend>
                            <div className="flex flex-col gap-2">
                                {REJECTION_REASONS.map((option) => (
                                    <label
                                        key={option}
                                        className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3.5 text-sm leading-5 text-[#18263A] ${
                                            reason === option
                                                ? 'border-navy-700 bg-[#F0F4FA] ring-1 ring-navy-700'
                                                : 'border-[#DCE3EC] bg-white'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="reason"
                                            value={option}
                                            checked={reason === option}
                                            onChange={() => setReason(option)}
                                            className="size-4 accent-navy-700"
                                        />
                                        {option}
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <DialogFooter className="grid grid-cols-2 gap-3 sm:justify-stretch">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDialog(null)}
                                className="h-12 rounded-full border-[#C6D3E5] text-sm font-semibold text-navy-800"
                            >
                                Kembali
                            </Button>
                            <Button
                                type="button"
                                disabled={isPending || !reason.trim()}
                                onClick={() => onDecision('rejected', reason)}
                                className="h-12 rounded-full text-sm font-semibold text-[#C52216] hover:bg-red-50"
                            >
                                Tolak pengajuan
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                ) : null}
                {dialog === 'end' ? (
                    <DialogContent className="max-w-[520px] rounded-[24px] border-0 bg-white p-7 shadow-xl sm:max-w-[520px] [&>button]:hidden">
                        <DialogHeader className="gap-3">
                            <DialogTitle className="text-xl leading-7 font-semibold text-navy-900">
                                Akhiri bimbingan {application.student.name}?
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-5 text-[#52647D]">
                                Alasan wajib diisi dan akan dikirim ke API serta
                                disampaikan kepada mahasiswa.
                            </DialogDescription>
                        </DialogHeader>
                        <label className="mt-1 block">
                            <span className="mb-2 block text-xs leading-4 font-semibold text-[#46566B]">
                                Alasan mengakhiri bimbingan
                            </span>
                            <textarea
                                aria-label="Alasan mengakhiri bimbingan"
                                maxLength={2000}
                                value={endReason}
                                onChange={(event) =>
                                    setEndReason(event.target.value)
                                }
                                className="min-h-[120px] w-full resize-y rounded-xl border border-[#C6D3E5] px-3 py-3 text-sm leading-5 text-[#18263A] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                            />
                        </label>
                        <DialogFooter className="grid grid-cols-2 gap-3 sm:justify-stretch">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDialog(null)}
                                className="h-12 rounded-full border-[#C6D3E5] text-sm font-semibold text-navy-800"
                            >
                                Kembali
                            </Button>
                            <Button
                                type="button"
                                disabled={isPending || !endReason.trim()}
                                onClick={() => onEnd(endReason.trim())}
                                className="h-12 rounded-full text-sm font-semibold text-[#C52216] hover:bg-red-50"
                            >
                                Akhiri bimbingan
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                ) : null}
            </Dialog>
        </>
    );
};

const ApplicationResult = ({
    application,
    onShowApplications,
    teamSlug,
}: {
    application: LecturerSupervisionApplication;
    onShowApplications: () => void;
    teamSlug: string;
}) => {
    const accepted = application.status === 'accepted';
    const ended = application.status === 'terminated';
    const rejected = application.status === 'rejected';
    const title = accepted
        ? 'Pengajuan diterima'
        : rejected
          ? 'Pengajuan ditolak'
          : 'Bimbingan diakhiri';
    const label = accepted ? 'DITERIMA' : rejected ? 'DITOLAK' : 'DIAKHIRI';

    return (
        <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
            <header>
                <p className="text-xs leading-4 font-semibold text-navy-700">
                    PENGAJUAN PEMBIMBING
                </p>
                <h1 className="type-heading-h1 mt-1 text-navy-900">
                    Pengajuan masuk
                </h1>
            </header>

            <section
                aria-labelledby="application-result-heading"
                className="mx-auto mt-1 w-full max-w-[760px] rounded-2xl border border-[#DCE3EC] bg-white p-6 lg:mt-2 lg:p-8"
            >
                <div
                    className={`flex size-16 items-center justify-center rounded-full ${accepted ? 'bg-[#F0F4FA] text-navy-700' : 'bg-[#FDE9E7] text-[#B42318]'}`}
                >
                    {accepted ? (
                        <CircleCheck aria-hidden="true" className="size-9" />
                    ) : (
                        <X aria-hidden="true" className="size-8" />
                    )}
                </div>
                <p
                    className={`mt-4 text-xs leading-4 font-semibold ${accepted ? 'text-navy-700' : 'text-[#B42318]'}`}
                >
                    {label}
                </p>
                <h2
                    id="application-result-heading"
                    className="mt-3 text-3xl leading-9 font-bold text-[#101B2D]"
                >
                    {title}
                </h2>
                <p className="mt-4 text-base leading-6 text-[#52647D]">
                    {accepted
                        ? `${application.student.name} tercatat sebagai mahasiswa bimbingan aktif.`
                        : rejected
                          ? `Pengajuan ${application.student.name} ditolak dan alasan telah dikirim.`
                          : `Bimbingan ${application.student.name} telah diakhiri.`}
                </p>

                <dl className="mt-4 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] px-4 py-3">
                    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                        <dt className="text-xs leading-4 text-[#68788F]">
                            Mahasiswa
                        </dt>
                        <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                            {application.student.name}
                        </dd>
                    </div>
                    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                        <dt className="text-xs leading-4 text-[#68788F]">
                            Judul sementara
                        </dt>
                        <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                            {getApplicationTitle(application)}
                        </dd>
                    </div>
                    {rejected || ended ? (
                        <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                            <dt className="text-xs leading-4 text-[#68788F]">
                                Alasan
                            </dt>
                            <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                                {application.decision_reason}
                            </dd>
                        </div>
                    ) : null}
                    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                        <dt className="text-xs leading-4 text-[#68788F]">
                            Status
                        </dt>
                        <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                            {STATUS_LABELS[application.status]}
                        </dd>
                    </div>
                </dl>

                <div className="mt-4 flex flex-wrap justify-center gap-3">
                    <Button
                        type="button"
                        onClick={onShowApplications}
                        className="h-12 min-w-[190px] rounded-full bg-navy-800 px-6 text-sm font-semibold text-white hover:bg-navy-700"
                    >
                        Pengajuan lain
                    </Button>
                    <a
                        href={`/${teamSlug}/dashboard`}
                        className="inline-flex h-12 min-w-[220px] items-center justify-center rounded-full border border-[#C6D3E5] bg-white px-6 text-sm font-semibold text-navy-800 hover:bg-navy-050 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                    >
                        Kembali ke beranda
                    </a>
                </div>
            </section>
        </main>
    );
};

const ApplicationsError = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex min-w-0 flex-1 flex-col gap-4 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center"
        >
            <h1 className="type-heading-h2 text-navy-900">
                Gagal memuat pengajuan
            </h1>
            <p className="text-sm leading-5 text-[#5A6A80]">
                Periksa koneksi lalu coba lagi.
            </p>
            <Button type="button" onClick={onRetry}>
                Coba lagi
            </Button>
        </section>
    </main>
);

export const LecturerApplicationsPage = ({
    userName,
    department = null,
    teamSlug,
}: Props) => {
    const applicationsQuery = useLecturerApplications();
    const decisionMutation = useDecideLecturerApplication();
    const endMutation = useEndLecturerSupervision();
    const [screen, setScreen] = useState<ApplicationScreen>('list');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [resultApplication, setResultApplication] =
        useState<LecturerSupervisionApplication | null>(null);
    const applications = applicationsQuery.data ?? [];
    const selectedApplication =
        applications.find((application) => application.id === selectedId) ??
        (resultApplication?.id === selectedId ? resultApplication : null);
    const activeCount = applications.filter(
        (application) => application.status === 'accepted',
    ).length;
    const pendingCount = applications.filter(
        (application) => application.status === 'submitted',
    ).length;
    const isMutationPending =
        decisionMutation.isPending || endMutation.isPending;

    const openApplication = (applicationId: string) => {
        setSelectedId(applicationId);
        setResultApplication(null);
        setScreen('detail');
    };

    const decide = (decision: ApplicationDecision, reason?: string) => {
        if (!selectedId || (decision === 'rejected' && !reason?.trim())) {
            return;
        }

        decisionMutation.mutate(
            {
                applicationId: selectedId,
                decision,
                ...(decision === 'rejected' ? { decision_reason: reason } : {}),
            },
            {
                onSuccess: (application) => {
                    setResultApplication(application);
                    setScreen('result');
                },
            },
        );
    };

    const endSupervision = (reason: string) => {
        if (!selectedId || !reason.trim()) {
            return;
        }

        endMutation.mutate(
            { applicationId: selectedId, reason },
            {
                onSuccess: (application) => {
                    setResultApplication(application);
                    setScreen('result');
                },
            },
        );
    };

    const initials = getLecturerInitials(userName);
    const roleLabel = getLecturerRoleLabel(department);

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="pengajuan"
        >
            {applicationsQuery.isPending ? (
                <main
                    role="status"
                    className="flex min-w-0 flex-1 items-start px-4 pt-8 lg:px-10"
                >
                    <p className="text-sm text-[#5A6A80]">
                        Memuat pengajuan...
                    </p>
                </main>
            ) : applicationsQuery.isError ? (
                <ApplicationsError
                    onRetry={() => void applicationsQuery.refetch()}
                />
            ) : screen === 'detail' && selectedApplication ? (
                <ApplicationDetail
                    application={selectedApplication}
                    activeCount={activeCount}
                    pendingCount={pendingCount}
                    onBack={() => setScreen('list')}
                    onDecision={decide}
                    onEnd={endSupervision}
                    isPending={isMutationPending}
                    error={decisionMutation.isError || endMutation.isError}
                />
            ) : screen === 'result' && resultApplication ? (
                <ApplicationResult
                    application={resultApplication}
                    onShowApplications={() => {
                        setSelectedId(null);
                        setScreen('list');
                    }}
                    teamSlug={teamSlug}
                />
            ) : (
                <ApplicationsList
                    applications={applications}
                    initials={initials}
                    onOpen={openApplication}
                />
            )}
        </LecturerShell>
    );
};
