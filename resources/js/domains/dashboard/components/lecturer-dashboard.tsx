import { Link } from '@inertiajs/react';
import { Skeleton } from '@/components/ui/skeleton';
import { LecturerShell } from '@/domains/lecturer/components/lecturer-shell';
import { NotificationsButton } from '@/domains/notifications/components/notifications-dialog';
import attentionAlertIcon from '@/assets/dashboard/lecturer/attention-alert.svg';
import bannerAlertIcon from '@/assets/dashboard/lecturer/banner-alert.svg';
import bellIcon from '@/assets/dashboard/lecturer/bell.svg';
import chevronRightIcon from '@/assets/dashboard/lecturer/chevron-right.svg';
import chipScheduledIcon from '@/assets/dashboard/lecturer/chip-scheduled.svg';
import chipWarningIcon from '@/assets/dashboard/lecturer/chip-warning.svg';
import verifiedCheckIcon from '@/assets/dashboard/lecturer/verified-check.svg';
import type { LogbookEntry } from '@/shared/types/api';
import { useLecturerDashboard } from '../hooks/use-lecturer-dashboard';
import {
    buildLecturerDashboardView,
    getLecturerInitials,
    getLecturerRoleLabel,
    type LecturerDashboardView,
} from '../utils/lecturer-dashboard-view';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

type QueueItem = LecturerDashboardView['queue']['items'][number];

const ACTIONS_UNAVAILABLE = 'Halaman ini belum tersedia';

const LecturerHeader = ({ view }: { view: LecturerDashboardView }) => {
    const bellLabel =
        view.unreadNotifications > 0
            ? `${view.unreadNotifications} notifikasi belum dibaca`
            : 'Tidak ada notifikasi belum dibaca';

    return (
        <header className="flex items-center gap-3 lg:gap-4">
            <div className="min-w-0 flex-1">
                <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                    {view.dateLabel}
                </p>
                <h1 className="type-heading-h1 truncate text-navy-900">
                    {view.greeting}
                </h1>
                <p className="text-sm leading-5 text-[#46566B]">
                    {view.summary}
                </p>
            </div>
            <NotificationsButton
                unreadCount={view.unreadNotifications}
                label={bellLabel}
                iconSrc={bellIcon}
            />
            <span
                aria-hidden="true"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-800"
            >
                {view.initials}
            </span>
        </header>
    );
};

const SectionHeading = ({
    title,
    children,
}: {
    title: string;
    children?: React.ReactNode;
}) => (
    <div className="flex items-center justify-between gap-3">
        <h2 className="type-heading-h3 min-w-0 flex-1 text-navy-900">
            {title}
        </h2>
        {children}
    </div>
);

const TextAction = ({ label, href }: { label: string; href?: string }) =>
    href ? (
        <Link
            href={href}
            className="shrink-0 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
        >
            {label}
        </Link>
    ) : (
        <button
            type="button"
            disabled
            title={ACTIONS_UNAVAILABLE}
            className="shrink-0 cursor-not-allowed text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700"
        >
            {label}
        </button>
    );

const CardMessage = ({ children }: { children: React.ReactNode }) => (
    <p className="px-4 py-5 text-sm leading-5 font-medium text-[#5A6A80]">
        {children}
    </p>
);

const StatusChip = ({
    tone,
    label,
}: {
    tone: 'scheduled' | 'warning';
    label: string;
}) => {
    const scheduled = tone === 'scheduled';

    return (
        <span
            className={`inline-flex shrink-0 items-center gap-[5px] rounded-full px-[9px] py-[5px] text-xs leading-4 font-semibold tracking-[0.002em] ${
                scheduled
                    ? 'bg-navy-100 text-navy-800'
                    : 'bg-[#FFF3D6] text-warning'
            }`}
        >
            <img
                src={scheduled ? chipScheduledIcon : chipWarningIcon}
                alt=""
                className="size-[13px]"
                draggable={false}
            />
            {label}
        </span>
    );
};

const VerificationBanner = ({
    banner,
    teamSlug,
}: {
    banner: NonNullable<LecturerDashboardView['banner']>;
    teamSlug: string;
}) => (
    // shortcut: Figma gold-200 token is missing; keep the hex until it is added
    <section
        aria-label="Catatan menunggu verifikasi"
        className="flex flex-col gap-3 rounded-2xl border border-[#EADDA8] bg-gold-100 px-[18px] py-4 lg:flex-row lg:items-center lg:gap-3.5"
    >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white">
            <img
                src={bannerAlertIcon}
                alt=""
                className="size-[22px]"
                draggable={false}
            />
        </span>
        <div className="min-w-0 flex-1">
            <h2 className="type-heading-h3 text-navy-900">{banner.title}</h2>
            <p className="text-xs leading-4 font-medium tracking-[0.002em] text-navy-700">
                {banner.detail}
            </p>
        </div>
        <Link
            href={`/${teamSlug}/lecturer/verification`}
            className="inline-flex shrink-0 items-center justify-center rounded-full bg-gold-500 px-[22px] py-3.5 text-[15px] leading-5 font-semibold text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
        >
            Tinjau antrean
        </Link>
    </section>
);

const AgendaSection = ({
    agenda,
    logbook,
    teamSlug,
}: {
    agenda: LecturerDashboardView['agenda'];
    logbook: LogbookEntry[] | null;
    teamSlug: string;
}) => (
    <section aria-label="Jadwal hari ini" className="flex flex-col gap-6">
        <SectionHeading title="Jadwal hari ini">
            <TextAction
                label="Buka kalender"
                href={`/${teamSlug}/lecturer/schedule`}
            />
        </SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {agenda.length === 0 ? (
                <CardMessage>Belum ada jadwal bimbingan hari ini.</CardMessage>
            ) : (
                agenda.map((item, index) => {
                    const awaitingNote =
                        logbook?.some(
                            (entry) =>
                                entry.session_id === item.id &&
                                entry.session_status === 'completed' &&
                                entry.note === null,
                        ) ?? false;

                    return (
                        <div key={item.id}>
                            {index > 0 ? (
                                <div className="h-px w-full bg-[#DCE3EC]" />
                            ) : null}
                            <div className="flex flex-col gap-3 p-[18px] md:flex-row md:items-center md:gap-4">
                                <div className="flex w-[52px] shrink-0 flex-col">
                                    <p className="type-heading-h3 text-navy-900">
                                        {item.timeLabel}
                                    </p>
                                    <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                        WIB
                                    </p>
                                </div>
                                <div className="hidden h-10 w-px shrink-0 bg-[#DCE3EC] md:block" />
                                <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                                    <p className="text-base leading-6 font-semibold text-[#101B2D]">
                                        {item.studentName}
                                    </p>
                                    <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#46566B]">
                                        {item.topic}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-3 md:justify-end">
                                    <StatusChip
                                        tone={
                                            awaitingNote
                                                ? 'warning'
                                                : item.chipTone
                                        }
                                        label={
                                            awaitingNote
                                                ? 'Menunggu catatan'
                                                : item.chipLabel
                                        }
                                    />
                                    {awaitingNote ? (
                                        <Link
                                            href={`/${teamSlug}/lecturer/session-notes/${item.id}`}
                                            aria-label={`Isi catatan untuk ${item.studentName}`}
                                            className="inline-flex shrink-0 items-center justify-center rounded-full bg-navy-800 px-4 py-3.5 text-xs leading-4 font-semibold tracking-[0.002em] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                        >
                                            Isi catatan
                                        </Link>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled
                                            title="Halaman detail sesi belum tersedia"
                                            className="inline-flex shrink-0 cursor-not-allowed items-center justify-center rounded-full px-3.5 py-4 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700"
                                        >
                                            Lihat detail
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    </section>
);

const ScheduleRequests = ({
    pendingSessions,
    requests,
    teamSlug,
}: {
    pendingSessions: number;
    requests: LecturerDashboardView['scheduleRequests'];
    teamSlug: string;
}) => (
    <section
        aria-label="Permintaan jadwal baru"
        className="flex flex-col gap-6"
    >
        <SectionHeading title="Permintaan jadwal baru">
            <span className="shrink-0 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                {pendingSessions} menunggu
            </span>
        </SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {pendingSessions === 0 ? (
                <CardMessage>Tidak ada permintaan jadwal baru.</CardMessage>
            ) : !requests.loaded ? (
                <CardMessage>
                    Data permintaan jadwal belum dapat dimuat.
                </CardMessage>
            ) : requests.items.length === 0 ? (
                <CardMessage>Detail permintaan belum tersedia.</CardMessage>
            ) : (
                requests.items.map((item, index) => (
                    <div key={item.sessionId}>
                        {index > 0 ? (
                            <div className="h-px w-full bg-[#DCE3EC]" />
                        ) : null}
                        <div className="flex items-center gap-3 p-3.5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">
                                {getLecturerInitials(item.studentName)}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                    {item.studentName}
                                </p>
                                <p className="truncate text-xs leading-4 text-[#5A6A80]">
                                    {item.topic} · {item.dateLabel}
                                </p>
                            </div>
                        </div>
                    </div>
                ))
            )}
            {requests.loaded && requests.items.length > 0 ? (
                <div className="border-t border-[#DCE3EC] px-3.5 py-3">
                    <Link
                        href={`/${teamSlug}/lecturer/schedule`}
                        className="text-xs leading-4 font-semibold text-navy-700 underline-offset-2 hover:underline"
                    >
                        Buka kalender
                    </Link>
                </div>
            ) : null}
        </div>
    </section>
);

const ApplicationsSection = ({
    applications,
    teamSlug,
}: {
    applications: LecturerDashboardView['applications'];
    teamSlug: string;
}) => (
    <section
        aria-label="Pengajuan pembimbing masuk"
        className="flex flex-col gap-6"
    >
        <SectionHeading title="Pengajuan pembimbing">
            <div className="flex items-center gap-3">
                <span className="text-xs leading-4 font-semibold text-navy-700">
                    {applications.loaded
                        ? `${applications.count} masuk`
                        : 'Memuat...'}
                </span>
                <TextAction
                    label="Lihat semua"
                    href={`/${teamSlug}/lecturer/applications`}
                />
            </div>
        </SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {!applications.loaded ? (
                <CardMessage>Pengajuan belum dapat dimuat.</CardMessage>
            ) : applications.items.length === 0 ? (
                <CardMessage>Tidak ada pengajuan baru.</CardMessage>
            ) : (
                applications.items.map((item, index) => (
                    <div key={item.id}>
                        {index > 0 ? (
                            <div className="h-px w-full bg-[#DCE3EC]" />
                        ) : null}
                        <div className="flex items-center gap-3 p-3.5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm font-semibold text-navy-800">
                                {getLecturerInitials(item.studentName)}
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                    {item.studentName}
                                </p>
                                <p className="truncate text-xs leading-4 text-[#5A6A80]">
                                    {item.title} · {item.detailLabel}
                                </p>
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
    </section>
);

const QueueRow = ({
    item,
    divider,
    teamSlug,
}: {
    item: QueueItem;
    divider: boolean;
    teamSlug: string;
}) => (
    <div>
        {divider ? <div className="h-px w-full bg-[#DCE3EC]" /> : null}
        <Link
            href={`/${teamSlug}/lecturer/verification/${item.noteId}`}
            aria-label={`Tinjau catatan ${item.studentName}`}
            className="flex w-full items-center gap-3 p-3.5 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold-500"
        >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-800">
                {item.initials}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm leading-5 font-semibold text-[#101B2D]">
                    {item.studentName}
                </span>
                <span className="block text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                    {item.metaLabel}
                </span>
            </span>
            <span className="shrink-0 text-right text-xs leading-4 tracking-[0.002em]">
                <span className="block font-semibold text-warning">
                    {item.waitLabel}
                </span>
                <span className="block font-medium text-[#5A6A80]">
                    menunggu
                </span>
            </span>
            <img
                src={chevronRightIcon}
                alt=""
                className="size-4 shrink-0"
                draggable={false}
            />
        </Link>
    </div>
);

const QueueSection = ({
    queue,
    teamSlug,
}: {
    queue: LecturerDashboardView['queue'];
    teamSlug: string;
}) => (
    <section aria-label="Antrean verifikasi" className="flex flex-col gap-6">
        <SectionHeading title="Antrean verifikasi">
            <TextAction
                label="Lihat semua"
                href={`/${teamSlug}/lecturer/verification`}
            />
        </SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {!queue.loaded ? (
                <CardMessage>
                    Antrean verifikasi belum dapat dimuat.
                </CardMessage>
            ) : queue.items.length === 0 ? (
                <CardMessage>
                    Tidak ada catatan yang menunggu verifikasi.
                </CardMessage>
            ) : (
                queue.items.map((item, index) => (
                    <QueueRow
                        key={item.sessionId}
                        item={item}
                        divider={index > 0}
                        teamSlug={teamSlug}
                    />
                ))
            )}
        </div>
    </section>
);

const AttentionSection = ({
    attention,
}: {
    attention: LecturerDashboardView['attention'];
}) => (
    <section aria-label="Perlu perhatian" className="flex flex-col gap-6">
        <SectionHeading title="Perlu perhatian" />
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {!attention.loaded ? (
                <CardMessage>Data mahasiswa belum dapat dimuat.</CardMessage>
            ) : attention.items.length === 0 ? (
                <CardMessage>Semua mahasiswa bimbingan aktif.</CardMessage>
            ) : (
                attention.items.map((item, index) => (
                    <div key={item.supervisionId}>
                        {index > 0 ? (
                            <div className="h-px w-full bg-[#DCE3EC]" />
                        ) : null}
                        <div className="flex flex-wrap items-center gap-3 p-3.5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#FFF3D6]">
                                <img
                                    src={attentionAlertIcon}
                                    alt=""
                                    className="size-[18px]"
                                    draggable={false}
                                />
                            </span>
                            <div className="min-w-[140px] flex-1">
                                <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    {item.studentName}
                                </p>
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#46566B]">
                                    {item.detailLabel}
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled
                                title="Halaman penjadwalan belum tersedia"
                                className="ml-auto shrink-0 cursor-not-allowed px-3.5 py-4 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700"
                            >
                                Jadwalkan sesi
                            </button>
                        </div>
                    </div>
                ))
            )}
        </div>
    </section>
);

const VerifiedSection = ({
    verified,
    teamSlug,
}: {
    verified: LecturerDashboardView['verified'];
    teamSlug: string;
}) => (
    <section aria-label="Baru diverifikasi" className="flex flex-col gap-6">
        <SectionHeading title="Baru diverifikasi">
            <TextAction
                label="Logbook"
                href={`/${teamSlug}/lecturer/logbook`}
            />
        </SectionHeading>
        <div className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white">
            {!verified.loaded ? (
                <CardMessage>
                    Riwayat verifikasi belum dapat dimuat.
                </CardMessage>
            ) : verified.items.length === 0 ? (
                <CardMessage>
                    Belum ada catatan yang baru diverifikasi.
                </CardMessage>
            ) : (
                verified.items.map((item, index) => (
                    <div key={item.sessionId}>
                        {index > 0 ? (
                            <div className="h-px w-full bg-[#DCE3EC]" />
                        ) : null}
                        <div className="flex items-center gap-2.5 p-3.5">
                            <img
                                src={verifiedCheckIcon}
                                alt=""
                                className="size-4 shrink-0"
                                draggable={false}
                            />
                            <div className="min-w-0 flex-1">
                                <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    {item.studentName}
                                </p>
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                    {item.detailLabel}
                                </p>
                            </div>
                        </div>
                    </div>
                ))
            )}
        </div>
    </section>
);

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat beranda"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8 lg:pb-10"
    >
        <div className="flex items-center gap-4">
            <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-40 bg-navy-050" />
                <Skeleton className="h-8 w-72 max-w-full bg-navy-050" />
                <Skeleton className="h-5 w-80 max-w-full bg-navy-050" />
            </div>
            <Skeleton className="size-12 shrink-0 rounded-full bg-navy-050" />
            <Skeleton className="size-11 shrink-0 rounded-full bg-navy-050" />
        </div>
        <Skeleton className="h-[76px] rounded-2xl bg-navy-050" />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_392px]">
            <div className="flex flex-col gap-4">
                <Skeleton className="h-6 w-40 bg-navy-050" />
                <Skeleton className="h-[180px] rounded-2xl bg-navy-050" />
                <Skeleton className="h-6 w-52 bg-navy-050" />
                <Skeleton className="h-[84px] rounded-2xl bg-navy-050" />
            </div>
            <div className="flex flex-col gap-4">
                <Skeleton className="h-6 w-44 bg-navy-050" />
                <Skeleton className="h-[200px] rounded-2xl bg-navy-050" />
                <Skeleton className="h-[180px] rounded-2xl bg-navy-050" />
            </div>
        </div>
    </main>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
        >
            <h2 className="type-heading-h3 text-navy-900">
                Gagal memuat beranda
            </h2>
            <p className="text-sm leading-5 text-[#5A6A80]">
                Periksa koneksi lalu coba lagi.
            </p>
            <button
                type="button"
                onClick={onRetry}
                className="mt-1 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
            >
                Coba lagi
            </button>
        </section>
    </main>
);

export const LecturerDashboard = ({
    userName,
    department = null,
    teamSlug,
}: Props) => {
    const { data, isPending, isError, refetch } = useLecturerDashboard();
    const fallbackInitials = getLecturerInitials(userName);
    const fallbackRoleLabel = getLecturerRoleLabel(department);

    if (isPending) {
        return (
            <LecturerShell
                userName={userName}
                initials={fallbackInitials}
                roleLabel={fallbackRoleLabel}
                teamSlug={teamSlug}
                activeItem="beranda"
                verificationBadge={null}
            >
                <LoadingState />
            </LecturerShell>
        );
    }

    if (isError || !data) {
        return (
            <LecturerShell
                userName={userName}
                initials={fallbackInitials}
                roleLabel={fallbackRoleLabel}
                teamSlug={teamSlug}
                activeItem="beranda"
                verificationBadge={null}
            >
                <ErrorState onRetry={() => void refetch()} />
            </LecturerShell>
        );
    }

    const view = buildLecturerDashboardView({
        dashboard: data.dashboard,
        logbook: data.logbook,
        students: data.students,
        applications: data.applications,
        userName,
        department,
    });

    return (
        <LecturerShell
            userName={userName}
            initials={view.initials}
            roleLabel={view.roleLabel}
            teamSlug={teamSlug}
            activeItem="beranda"
            verificationBadge={view.verificationBadge}
        >
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8 lg:pb-10">
                <LecturerHeader view={view} />
                {view.banner ? (
                    <VerificationBanner
                        banner={view.banner}
                        teamSlug={teamSlug}
                    />
                ) : null}
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_392px]">
                    <div className="flex min-w-0 flex-col gap-6">
                        <AgendaSection
                            agenda={view.agenda}
                            logbook={data.logbook}
                            teamSlug={teamSlug}
                        />
                        <ScheduleRequests
                            pendingSessions={data.dashboard.pending_sessions}
                            requests={view.scheduleRequests}
                            teamSlug={teamSlug}
                        />
                        <ApplicationsSection
                            applications={view.applications}
                            teamSlug={teamSlug}
                        />
                    </div>
                    <div className="flex min-w-0 flex-col gap-6">
                        <QueueSection queue={view.queue} teamSlug={teamSlug} />
                        <AttentionSection attention={view.attention} />
                        <VerifiedSection
                            verified={view.verified}
                            teamSlug={teamSlug}
                        />
                    </div>
                </div>
            </main>
        </LecturerShell>
    );
};
