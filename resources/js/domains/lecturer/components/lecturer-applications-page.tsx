import { useMemo, useState } from 'react';
import {
    ArrowDownToLine,
    ArrowLeft,
    Bell,
    Check,
    CircleCheck,
    CircleX,
    Clock3,
    FileText,
    Search,
    X,
} from 'lucide-react';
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
import {
    lecturerApplicationDemoDateLabel,
    lecturerApplicationDemoDefaultRejectionSuggestion,
    lecturerApplicationDemoFixtures,
    lecturerApplicationDemoInitialCapacity,
    lecturerApplicationDemoMessagePlaceholder,
    lecturerApplicationDemoRejectionReasons,
    type LecturerApplicationDemoFixture,
    type LecturerApplicationDemoStatus,
} from '../fixtures/lecturer-application-demo-fixtures';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

type ApplicationTab = 'semua' | 'aktif' | 'perhatian' | 'pengajuan';
type ApplicationScreen = 'list' | 'detail' | 'result';
type DecisionDialog = 'accept' | 'reject' | null;

const TAB_LABELS: Record<ApplicationTab, string> = {
    semua: 'Semua',
    aktif: 'Aktif',
    perhatian: 'Perlu perhatian',
    pengajuan: 'Pengajuan',
};

const STATUS_LABELS: Record<LecturerApplicationDemoStatus, string> = {
    pending: 'Diajukan',
    accepted: 'Diterima',
    rejected: 'Ditolak',
};

const STATUS_STYLES: Record<LecturerApplicationDemoStatus, string> = {
    pending: 'bg-navy-100 text-navy-800',
    accepted: 'bg-[#E7F6EE] text-[#1E7A4C]',
    rejected: 'bg-[#FFF3D6] text-[#8A5200]',
};

const getApplicationTabRows = (
    applications: LecturerApplicationDemoFixture[],
    tab: ApplicationTab,
) => {
    switch (tab) {
        case 'aktif':
            return applications.filter(
                (application) => application.status === 'accepted',
            );
        case 'perhatian':
            return applications.filter(
                (application) => application.status === 'rejected',
            );
        case 'pengajuan':
            return applications.filter(
                (application) => application.status === 'pending',
            );
        default:
            return applications;
    }
};

const getStatusIcon = (status: LecturerApplicationDemoStatus) => {
    if (status === 'accepted') {
        return <Check aria-hidden="true" className="size-3" />;
    }
    if (status === 'rejected') {
        return <CircleX aria-hidden="true" className="size-3" />;
    }
    return <Clock3 aria-hidden="true" className="size-3" />;
};

const StatusPill = ({ status }: { status: LecturerApplicationDemoStatus }) => (
    <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-4 font-medium ${STATUS_STYLES[status]}`}
    >
        {getStatusIcon(status)}
        {STATUS_LABELS[status]}
    </span>
);

const DemoNotice = () => (
    <p className="text-xs leading-4 font-medium text-[#68788F]">
        Mode demo · keputusan tidak dikirim atau disimpan.
    </p>
);

const ApplicationsList = ({
    applications,
    capacity,
    onOpen,
}: {
    applications: LecturerApplicationDemoFixture[];
    capacity: number;
    onOpen: (applicationId: string) => void;
}) => {
    const [tab, setTab] = useState<ApplicationTab>('semua');
    const [search, setSearch] = useState('');
    const pendingCount = applications.filter(
        (application) => application.status === 'pending',
    ).length;
    const tabs: ApplicationTab[] = ['semua', 'aktif', 'perhatian', 'pengajuan'];
    const counts: Record<ApplicationTab, number> = {
        semua: applications.length,
        aktif: applications.filter(
            (application) => application.status === 'accepted',
        ).length,
        perhatian: applications.filter(
            (application) => application.status === 'rejected',
        ).length,
        pengajuan: pendingCount,
    };
    const rows = useMemo(() => {
        const query = search.trim().toLocaleLowerCase();

        return getApplicationTabRows(applications, tab).filter((application) =>
            [
                application.studentName,
                application.identityNumber,
                application.title,
            ].some((value) => value.toLocaleLowerCase().includes(query)),
        );
    }, [applications, search, tab]);

    return (
        <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
            <header className="flex items-start justify-between gap-6">
                <div>
                    <p className="text-xs leading-4 font-semibold text-navy-700">
                        {lecturerApplicationDemoDateLabel}
                    </p>
                    <h1 className="type-heading-h1 mt-1 text-navy-900">
                        Pengajuan masuk
                    </h1>
                    <p className="mt-1 text-sm leading-5 text-[#46566B]">
                        {capacity} dari{' '}
                        {lecturerApplicationDemoInitialCapacity.total} kuota
                        terisi · {pendingCount} pengajuan menunggu jawaban
                    </p>
                </div>
                <div className="flex items-center gap-4 pt-1">
                    <span
                        aria-label="Notifikasi"
                        className="relative inline-flex size-12 items-center justify-center rounded-full border border-[#DCE3EC] bg-white text-navy-800"
                    >
                        <Bell aria-hidden="true" className="size-5" />
                        <span className="absolute top-0 right-0 flex size-5 items-center justify-center rounded-full bg-gold-500 text-[11px] leading-4 font-semibold text-navy-900">
                            3
                        </span>
                    </span>
                    <span className="flex size-11 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">
                        BS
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
                            aria-label="Cari nama atau NIM"
                            placeholder="Cari nama atau NIM"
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
                            const label =
                                key === 'pengajuan'
                                    ? `${TAB_LABELS[key]} (${counts[key]})`
                                    : TAB_LABELS[key];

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
                                    {label}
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
                            className="w-full min-w-[980px] border-collapse text-left"
                        >
                            <thead>
                                <tr className="border-b border-[#DCE3EC] bg-[#F0F4FA]">
                                    {[
                                        'Mahasiswa',
                                        'Judul sementara',
                                        'Dikirim',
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
                                                    {application.initials}
                                                </span>
                                                <div className="min-w-0">
                                                    <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                        {
                                                            application.studentName
                                                        }
                                                    </p>
                                                    <p className="text-xs leading-4 font-medium text-[#68788F]">
                                                        {application.department}{' '}
                                                        {application.cohort} ·{' '}
                                                        {
                                                            application.identityNumber
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="max-w-[340px] px-6 py-4">
                                            <p className="text-sm leading-5 text-[#101B2D]">
                                                {application.title}
                                            </p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-sm leading-5 text-[#101B2D]">
                                                {application.submittedAt}
                                            </p>
                                            <p className="text-xs leading-4 font-medium text-[#68788F]">
                                                {application.status ===
                                                'pending'
                                                    ? `Jawab sebelum ${application.replyBy}`
                                                    : `Dijawab ${application.replyBy}`}
                                            </p>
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
                                                aria-label={`${application.status === 'pending' ? 'Tinjau' : 'Lihat'} pengajuan ${application.studentName}`}
                                                className="text-xs leading-4 font-semibold text-navy-700 hover:text-navy-900 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                            >
                                                {application.status ===
                                                'pending'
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
                <DemoNotice />
            </div>
        </main>
    );
};

const ApplicationDetail = ({
    application,
    capacity,
    pendingCount,
    onBack,
    onDecision,
}: {
    application: LecturerApplicationDemoFixture;
    capacity: number;
    pendingCount: number;
    onBack: () => void;
    onDecision: (
        decision: Exclude<LecturerApplicationDemoStatus, 'pending'>,
        reason?: string,
        suggestion?: string,
    ) => void;
}) => {
    const [dialog, setDialog] = useState<DecisionDialog>(null);
    const [reason, setReason] = useState<string>(
        lecturerApplicationDemoRejectionReasons[0],
    );
    const [suggestion, setSuggestion] = useState(
        lecturerApplicationDemoDefaultRejectionSuggestion,
    );
    const canDecide = application.status === 'pending';
    const newCapacity = Math.min(
        capacity + 1,
        lecturerApplicationDemoInitialCapacity.total,
    );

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
                                Dikirim {application.submittedAt} ·{' '}
                                {application.submittedAgo}
                            </span>
                        </div>
                    </header>

                    <section className="flex flex-wrap items-center justify-between gap-5">
                        <div className="flex items-center gap-4">
                            <span className="flex size-14 items-center justify-center rounded-full bg-navy-100 text-base font-semibold text-navy-800">
                                {application.initials}
                            </span>
                            <div>
                                <h1 className="type-heading-h1 text-navy-900">
                                    {application.studentName}
                                </h1>
                                <p className="mt-1 text-sm leading-5 text-[#46566B]">
                                    {application.department}{' '}
                                    {application.cohort} · NIM{' '}
                                    {application.identityNumber} · Semester{' '}
                                    {application.semester}
                                </p>
                            </div>
                        </div>
                        <div className="text-left sm:text-right">
                            <p className="text-xs leading-4 font-semibold text-[#68788F]">
                                JAWAB SEBELUM
                            </p>
                            <p className="mt-1 text-base leading-6 font-semibold text-navy-900">
                                {application.replyDeadlineDate}
                            </p>
                            <p className="text-xs leading-4 text-[#68788F]">
                                {application.replyDeadlineDays}
                            </p>
                        </div>
                    </section>

                    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(320px,0.9fr)]">
                        <div className="flex flex-col gap-6">
                            <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5 lg:p-6">
                                <div className="border-b border-[#DCE3EC] pb-4">
                                    <p className="text-xs leading-4 font-semibold text-[#52647D]">
                                        JUDUL SEMENTARA
                                    </p>
                                    <h2 className="mt-3 text-lg leading-6 font-semibold text-navy-900">
                                        {application.title}
                                    </h2>
                                </div>
                                <div className="border-b border-[#DCE3EC] py-4">
                                    <h3 className="text-xs leading-4 font-semibold text-[#52647D]">
                                        GAMBARAN TOPIK
                                    </h3>
                                    <p className="mt-3 text-base leading-6 text-[#18263A]">
                                        {application.topicOverview}
                                    </p>
                                </div>
                                <div className="border-b border-[#DCE3EC] py-4">
                                    <h3 className="text-xs leading-4 font-semibold text-[#52647D]">
                                        ALASAN MEMILIH DOSEN
                                    </h3>
                                    <p className="mt-3 text-base leading-6 text-[#18263A]">
                                        {application.reasonForLecturer}
                                    </p>
                                </div>
                                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F5F7FA] p-3.5">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <FileText
                                            aria-hidden="true"
                                            className="size-5 shrink-0 text-navy-700"
                                        />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm leading-5 font-semibold text-[#18263A]">
                                                {application.proposalName}
                                            </p>
                                            <p className="text-xs leading-4 text-[#68788F]">
                                                PDF · {application.proposalSize}{' '}
                                                · diunggah{' '}
                                                {application.submittedAt}
                                            </p>
                                        </div>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        disabled
                                        aria-label="Unduh proposal (demo)"
                                        className="h-9 text-xs text-navy-700"
                                    >
                                        <ArrowDownToLine aria-hidden="true" />
                                        Unduh
                                    </Button>
                                </div>
                            </section>

                            <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5 lg:p-6">
                                <h2 className="text-base leading-6 font-semibold text-navy-900">
                                    Pesan untuk mahasiswa (opsional)
                                </h2>
                                <p className="mt-2 text-xs leading-4 text-[#68788F]">
                                    Pesan ini hanya contoh dan tidak dikirim.
                                </p>
                                <textarea
                                    aria-label="Pesan untuk mahasiswa (opsional)"
                                    placeholder={
                                        lecturerApplicationDemoMessagePlaceholder
                                    }
                                    className="mt-3 min-h-[100px] w-full resize-y rounded-xl border border-[#C6D3E5] bg-white px-3 py-3 text-sm leading-5 text-[#18263A] placeholder:text-[#68788F] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                    disabled={!canDecide}
                                />
                            </section>
                        </div>

                        <aside className="flex flex-col gap-6">
                            <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5">
                                <h2 className="text-lg leading-6 font-semibold text-navy-900">
                                    Keputusan
                                </h2>
                                <p className="mt-3 text-xs leading-4 text-[#46566B]">
                                    {canDecide
                                        ? `Dalam demo, menerima akan mengisi ${capacity - lecturerApplicationDemoInitialCapacity.occupied + 1} dari ${lecturerApplicationDemoInitialCapacity.total} slot yang tersisa.`
                                        : `Status demo saat ini: ${STATUS_LABELS[application.status]}.`}
                                </p>
                                <Button
                                    type="button"
                                    disabled={!canDecide}
                                    onClick={() => setDialog('accept')}
                                    className="mt-3 h-12 w-full rounded-full bg-navy-800 text-sm font-semibold text-white hover:bg-navy-700"
                                >
                                    Terima pengajuan
                                </Button>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    disabled={!canDecide}
                                    onClick={() => setDialog('reject')}
                                    className="mt-2 h-10 w-full rounded-full text-sm font-semibold text-[#C52216] hover:bg-red-50 hover:text-[#A61B12]"
                                >
                                    Tolak pengajuan
                                </Button>
                                <div className="mt-3 border-t border-[#DCE3EC] pt-3">
                                    <p className="text-xs leading-4 text-[#5A6A80]">
                                        Contoh alur: setelah diterima, mahasiswa
                                        dapat mengajukan jadwal bimbingan.
                                    </p>
                                    <p className="mt-2 text-xs leading-4 font-medium text-[#68788F]">
                                        Demo saja · tidak ada keputusan yang
                                        dikirim atau disimpan.
                                    </p>
                                </div>
                            </section>

                            <section className="rounded-2xl border border-[#DCE3EC] bg-white p-5">
                                <h2 className="text-lg leading-6 font-semibold text-navy-900">
                                    Kuota bimbingan
                                </h2>
                                <div className="mt-4 flex items-center justify-between gap-3 text-xs leading-4 text-[#46566B]">
                                    <span>Mahasiswa bimbingan</span>
                                    <span className="text-sm font-semibold text-[#101B2D]">
                                        {capacity} /{' '}
                                        {
                                            lecturerApplicationDemoInitialCapacity.total
                                        }
                                    </span>
                                </div>
                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy-100">
                                    <div
                                        className="h-full rounded-full bg-[#D0B33D]"
                                        style={{
                                            width: `${(capacity / lecturerApplicationDemoInitialCapacity.total) * 100}%`,
                                        }}
                                    />
                                </div>
                                <dl className="mt-3 flex flex-col gap-2.5 text-xs leading-4">
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#68788F]">
                                            Slot tersisa
                                        </dt>
                                        <dd className="font-semibold text-[#18263A]">
                                            {lecturerApplicationDemoInitialCapacity.total -
                                                capacity}{' '}
                                            mahasiswa
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#68788F]">
                                            Jika diterima
                                        </dt>
                                        <dd className="font-semibold text-[#18263A]">
                                            {newCapacity} /{' '}
                                            {
                                                lecturerApplicationDemoInitialCapacity.total
                                            }
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <dt className="text-[#68788F]">
                                            Pengajuan lain
                                        </dt>
                                        <dd className="font-semibold text-[#18263A]">
                                            {Math.max(pendingCount - 1, 0)}{' '}
                                            menunggu
                                        </dd>
                                    </div>
                                </dl>
                                <button
                                    type="button"
                                    onClick={onBack}
                                    className="mt-3 text-xs leading-4 font-semibold text-navy-700 hover:text-navy-900"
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
                                Terima {application.studentName.split(' ')[0]}{' '}
                                sebagai mahasiswa bimbingan?
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-5 text-[#52647D]">
                                Dalam demo, kuota tampilan menjadi {newCapacity}{' '}
                                dari{' '}
                                {lecturerApplicationDemoInitialCapacity.total}.
                                Tidak ada notifikasi yang dikirim dan perubahan
                                tidak disimpan.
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
                                Tolak pengajuan{' '}
                                {application.studentName.split(' ')[0]}?
                            </DialogTitle>
                            <DialogDescription className="text-sm leading-5 text-[#52647D]">
                                Alasan akan terlihat oleh mahasiswa supaya ia
                                tahu langkah berikutnya.
                            </DialogDescription>
                        </DialogHeader>
                        <fieldset className="mt-1">
                            <legend className="mb-3 text-xs leading-4 font-semibold text-[#46566B]">
                                Pilih alasan
                            </legend>
                            <div className="flex flex-col gap-2">
                                {lecturerApplicationDemoRejectionReasons.map(
                                    (option) => (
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
                                                onChange={() =>
                                                    setReason(option)
                                                }
                                                className="size-4 accent-navy-700"
                                            />
                                            {option}
                                        </label>
                                    ),
                                )}
                            </div>
                        </fieldset>
                        <label className="mt-1 block">
                            <span className="mb-3 block text-xs leading-4 font-semibold text-[#46566B]">
                                Saran untuk mahasiswa
                            </span>
                            <textarea
                                value={suggestion}
                                onChange={(event) =>
                                    setSuggestion(event.target.value)
                                }
                                className="min-h-[88px] w-full resize-y rounded-xl border border-[#C6D3E5] px-3 py-3 text-sm leading-5 text-[#18263A] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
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
                                variant="ghost"
                                onClick={() =>
                                    onDecision('rejected', reason, suggestion)
                                }
                                className="h-12 rounded-full text-sm font-semibold text-[#C52216] hover:bg-red-50"
                            >
                                Tolak pengajuan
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
    capacity,
    onShowApplications,
    pendingCount,
    teamSlug,
}: {
    application: LecturerApplicationDemoFixture;
    capacity: number;
    onShowApplications: () => void;
    pendingCount: number;
    teamSlug: string;
}) => {
    const accepted = application.status === 'accepted';
    const label = accepted ? 'DITERIMA' : 'DITOLAK';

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
                        {capacity} dari{' '}
                        {lecturerApplicationDemoInitialCapacity.total} kuota
                        terisi · {pendingCount} pengajuan menunggu jawaban
                    </p>
                </div>
                <span className="flex size-11 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">
                    BS
                </span>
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
                    Pengajuan {accepted ? 'diterima' : 'ditolak'}
                </h2>
                <p className="mt-4 text-base leading-6 text-[#52647D]">
                    {accepted
                        ? `${application.studentName} menjadi mahasiswa bimbingan pada tampilan demo ini. Keputusan belum disimpan.`
                        : `${application.studentName} menerima alasan dan saran di tampilan demo ini. Keputusan belum disimpan.`}
                </p>

                <dl className="mt-4 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] px-4 py-3">
                    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                        <dt className="text-xs leading-4 text-[#68788F]">
                            Mahasiswa
                        </dt>
                        <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                            {application.studentName}
                        </dd>
                    </div>
                    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                        <dt className="text-xs leading-4 text-[#68788F]">
                            Judul sementara
                        </dt>
                        <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                            {application.title}
                        </dd>
                    </div>
                    {accepted ? null : (
                        <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                            <dt className="text-xs leading-4 text-[#68788F]">
                                Alasan
                            </dt>
                            <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                                {application.rejectionReason}
                            </dd>
                        </div>
                    )}
                    {accepted || !application.suggestion ? null : (
                        <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                            <dt className="text-xs leading-4 text-[#68788F]">
                                Saran
                            </dt>
                            <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                                {application.suggestion}
                            </dd>
                        </div>
                    )}
                    <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 py-1.5">
                        <dt className="text-xs leading-4 text-[#68788F]">
                            Kuota demo
                        </dt>
                        <dd className="text-sm leading-5 font-semibold text-[#18263A]">
                            {capacity} dari{' '}
                            {lecturerApplicationDemoInitialCapacity.total}{' '}
                            terisi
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
                <p className="mt-5 text-center text-xs leading-4 font-medium text-[#68788F]">
                    Mode demo · perubahan hanya tersimpan di tampilan ini, tidak
                    ada data yang dikirim.
                </p>
            </section>
        </main>
    );
};

export const LecturerApplicationsPage = ({
    userName,
    department = null,
    teamSlug,
}: Props) => {
    const [applications, setApplications] = useState(() =>
        lecturerApplicationDemoFixtures.map((application) => ({
            ...application,
        })),
    );
    const [screen, setScreen] = useState<ApplicationScreen>('list');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [capacity, setCapacity] = useState(
        lecturerApplicationDemoInitialCapacity.occupied,
    );

    const selectedApplication =
        applications.find((application) => application.id === selectedId) ??
        applications[0];
    const pendingCount = applications.filter(
        (application) => application.status === 'pending',
    ).length;

    const openApplication = (applicationId: string) => {
        setSelectedId(applicationId);
        setScreen('detail');
    };

    const decide = (
        status: Exclude<LecturerApplicationDemoStatus, 'pending'>,
        reason?: string,
        suggestion?: string,
    ) => {
        setApplications((current) =>
            current.map((application) =>
                application.id === selectedId
                    ? {
                          ...application,
                          status,
                          ...(status === 'rejected'
                              ? {
                                    rejectionReason:
                                        reason ??
                                        lecturerApplicationDemoRejectionReasons[0],
                                    suggestion:
                                        suggestion ??
                                        application.suggestion ??
                                        '',
                                }
                              : {}),
                      }
                    : application,
            ),
        );
        if (status === 'accepted') {
            setCapacity((current) =>
                Math.min(
                    current + 1,
                    lecturerApplicationDemoInitialCapacity.total,
                ),
            );
        }
        setScreen('result');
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
            {screen === 'list' ? (
                <ApplicationsList
                    applications={applications}
                    capacity={capacity}
                    onOpen={openApplication}
                />
            ) : null}
            {screen === 'detail' ? (
                <ApplicationDetail
                    application={selectedApplication}
                    capacity={capacity}
                    pendingCount={pendingCount}
                    onBack={() => setScreen('list')}
                    onDecision={decide}
                />
            ) : null}
            {screen === 'result' ? (
                <ApplicationResult
                    application={selectedApplication}
                    capacity={capacity}
                    pendingCount={pendingCount}
                    onShowApplications={() => setScreen('list')}
                    teamSlug={teamSlug}
                />
            ) : null}
        </LecturerShell>
    );
};
