import { Head, Link, usePage } from '@inertiajs/react';
import { Bell, CheckCheck, ChevronRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    useMarkAllNotificationsAsRead,
    useMarkNotificationAsRead,
    useNotifications,
} from '@/domains/notifications/hooks/use-notifications';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import {
    StudentStatusPill,
    type StatusPillTone,
} from '@/domains/student/components/student-ui-primitives';
import { dashboard as dashboardRoute } from '@/routes';
import {
    documents as documentsRoute,
    logbook as logbookRoute,
    schedule as scheduleRoute,
} from '@/routes/student';
import { index as applicationsIndexRoute } from '@/routes/student/supervision-applications';
import type { PortalNotification } from '@/shared/types/api';

const formatRelativeTime = (iso?: string | null) => {
    if (!iso) {
        return 'Baru';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return 'Baru';
    }
    const diffMs = Date.now() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) {
        return 'Baru';
    }
    if (diffHours < 24) {
        return `${diffHours} jam lalu`;
    }
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays <= 7) {
        return `${diffDays} hari lalu`;
    }
    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
    }).format(date);
};

const resolveNotificationPresentation = (
    notification: PortalNotification,
    teamSlug: string,
): {
    pillLabel: string;
    tone: StatusPillTone;
    icon: 'clock' | 'check' | 'refresh' | 'alert';
    linkLabel: string;
    href: string;
} => {
    const raw =
        `${notification.title ?? ''} ${notification.message ?? ''}`.toLowerCase();

    if (raw.includes('revisi') || raw.includes('perbaikan')) {
        return {
            pillLabel: 'Perlu perbaikan',
            tone: 'warning',
            icon: 'refresh',
            linkLabel: raw.includes('dokumen')
                ? 'Lihat dokumen'
                : 'Buka logbook',
            href: raw.includes('dokumen')
                ? documentsRoute({ current_team: teamSlug }).url
                : logbookRoute({ current_team: teamSlug }).url,
        };
    }

    if (raw.includes('dokumen') || raw.includes('document')) {
        return {
            pillLabel: 'Dokumen',
            tone: 'info',
            icon: 'clock',
            linkLabel: 'Lihat dokumen',
            href: documentsRoute({ current_team: teamSlug }).url,
        };
    }

    if (raw.includes('pengajuan') || raw.includes('application')) {
        return {
            pillLabel: 'Pengajuan',
            tone: 'info',
            icon: 'clock',
            linkLabel: 'Lihat status pengajuan',
            href: applicationsIndexRoute({ current_team: teamSlug }).url,
        };
    }

    if (
        raw.includes('catatan') ||
        raw.includes('note') ||
        raw.includes('logbook')
    ) {
        return {
            pillLabel: 'Catatan',
            tone: 'info',
            icon: 'clock',
            linkLabel: 'Buka logbook',
            href: logbookRoute({ current_team: teamSlug }).url,
        };
    }

    return {
        pillLabel: 'Dijadwalkan',
        tone: 'info',
        icon: 'clock',
        linkLabel: 'Lihat jadwal',
        href: scheduleRoute({ current_team: teamSlug }).url,
    };
};

export default function StudentNotifications() {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const {
        data: notifications = [],
        isPending,
        isError,
        refetch,
    } = useNotifications();
    const markReadMutation = useMarkNotificationAsRead();
    const markAllMutation = useMarkAllNotificationsAsRead();

    const unreadCount = notifications.filter(
        (item) => item.read_at === null,
    ).length;

    const dashboardHref = dashboardRoute({ current_team: teamSlug }).url;

    return (
        <>
            <Head title="Notifikasi" />
            <StudentSubpageFrame>
                <StudentAppBar title="Notifikasi" backHref={dashboardHref} />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-1 pb-8">
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-sm leading-5 text-[#46566B]">
                            Pembaruan jadwal, catatan, dan dokumen bimbinganmu.
                        </p>
                        {unreadCount > 0 ? (
                            <button
                                type="button"
                                disabled={markAllMutation.isPending}
                                onClick={() => markAllMutation.mutate()}
                                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DCE3EC] bg-white px-3 py-1.5 text-xs leading-4 font-semibold text-navy-800 hover:bg-navy-050 disabled:opacity-60"
                            >
                                <CheckCheck
                                    aria-hidden="true"
                                    className="size-3.5"
                                />
                                Tandai semua
                            </button>
                        ) : null}
                    </div>

                    {isPending ? (
                        <div className="flex flex-col gap-3">
                            <Skeleton className="h-[144px] w-full rounded-2xl" />
                            <Skeleton className="h-[144px] w-full rounded-2xl" />
                            <Skeleton className="h-[144px] w-full rounded-2xl" />
                        </div>
                    ) : isError ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat notifikasi
                            </h2>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : notifications.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-10 text-center">
                            <span className="flex size-12 items-center justify-center rounded-full bg-navy-050 text-navy-800">
                                <Bell aria-hidden="true" className="size-5" />
                            </span>
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Belum ada notifikasi
                            </h2>
                            <p className="text-xs leading-4 text-[#5A6A80]">
                                Kabar terbaru dari dosen pembimbing akan muncul
                                di sini.
                            </p>
                        </div>
                    ) : (
                        <ul className="flex flex-col gap-3">
                            {notifications.map((item) => {
                                const presentation =
                                    resolveNotificationPresentation(
                                        item,
                                        teamSlug,
                                    );
                                const isUnread = item.read_at === null;

                                return (
                                    <li
                                        key={item.id}
                                        className={`flex flex-col gap-2 rounded-2xl border p-4 transition-colors ${
                                            isUnread
                                                ? 'border-[#C3CEDD] bg-white'
                                                : 'border-[#DCE3EC] bg-white/80'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <StudentStatusPill
                                                tone={presentation.tone}
                                                icon={presentation.icon}
                                            >
                                                {presentation.pillLabel}
                                            </StudentStatusPill>
                                            <span className="text-xs leading-4 font-medium text-[#5A6A80]">
                                                {isUnread
                                                    ? 'Baru'
                                                    : formatRelativeTime(
                                                          item.created_at,
                                                      )}
                                            </span>
                                        </div>

                                        <h2 className="text-[15px] leading-5 font-semibold text-[#101B2D]">
                                            {item.title || 'Notifikasi portal'}
                                        </h2>
                                        {item.message ? (
                                            <p className="text-sm leading-5 text-[#46566B]">
                                                {item.message}
                                            </p>
                                        ) : null}

                                        <div className="flex items-center justify-between gap-2 pt-0.5">
                                            <Link
                                                href={presentation.href}
                                                onClick={() => {
                                                    if (isUnread) {
                                                        markReadMutation.mutate(
                                                            item.id,
                                                        );
                                                    }
                                                }}
                                                className="inline-flex items-center gap-0.5 text-xs leading-4 font-semibold text-navy-700 hover:underline"
                                            >
                                                {presentation.linkLabel}
                                                <ChevronRight
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                            </Link>
                                            {isUnread ? (
                                                <button
                                                    type="button"
                                                    disabled={
                                                        markReadMutation.isPending
                                                    }
                                                    onClick={() =>
                                                        markReadMutation.mutate(
                                                            item.id,
                                                        )
                                                    }
                                                    className="text-xs leading-4 font-medium text-[#5A6A80] hover:text-navy-800"
                                                >
                                                    Tandai dibaca
                                                </button>
                                            ) : null}
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </main>
            </StudentSubpageFrame>
        </>
    );
}
