import { useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import type { PortalNotification } from '@/shared/types/api';
import {
    useMarkAllNotificationsAsRead,
    useMarkNotificationAsRead,
    useNotifications,
} from '../hooks/use-notifications';

type FilterTab = 'all' | 'unread';

const formatNotificationDate = (value?: string | null) => {
    if (!value) {
        return '—';
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
};

const NotificationRow = ({
    notification,
    isMarking,
    onMarkRead,
}: {
    notification: PortalNotification;
    isMarking: boolean;
    onMarkRead: (id: string) => void;
}) => {
    const isUnread = notification.read_at === null;
    const title = notification.title?.trim() || 'Notifikasi portal';

    return (
        <li
            className={`flex flex-col gap-2 rounded-xl border p-3.5 transition-colors ${
                isUnread
                    ? 'border-[#C6D3E5] bg-[#F5F8FC]'
                    : 'border-[#DCE3EC] bg-white'
            }`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        {isUnread ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gold-100 px-2 py-0.5 text-[11px] leading-4 font-semibold text-navy-900">
                                <span
                                    aria-hidden="true"
                                    className="size-1.5 rounded-full bg-navy-800"
                                />
                                Belum dibaca
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F0F4FA] px-2 py-0.5 text-[11px] leading-4 font-medium text-[#5A6A80]">
                                <Check aria-hidden="true" className="size-3" />
                                Dibaca
                            </span>
                        )}
                        <span className="text-xs leading-4 text-[#5A6A80]">
                            {formatNotificationDate(notification.created_at)}
                        </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-5 font-semibold text-[#101B2D]">
                        {title}
                    </p>
                    {notification.message ? (
                        <p className="mt-0.5 text-xs leading-4 text-[#46566B]">
                            {notification.message}
                        </p>
                    ) : null}
                </div>
                {isUnread ? (
                    <button
                        type="button"
                        disabled={isMarking}
                        aria-label={`Tandai dibaca: ${title}`}
                        onClick={() => onMarkRead(notification.id)}
                        className="shrink-0 rounded-full border border-[#DCE3EC] bg-white px-3 py-1.5 text-xs leading-4 font-semibold text-navy-800 hover:bg-navy-050 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        Tandai dibaca
                    </button>
                ) : null}
            </div>
        </li>
    );
};

export const NotificationsDialog = ({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) => {
    const [filter, setFilter] = useState<FilterTab>('all');
    const [actionError, setActionError] = useState<string | null>(null);
    const { data, isPending, isError, refetch } = useNotifications({
        enabled: open,
    });
    const markReadMutation = useMarkNotificationAsRead();
    const markAllMutation = useMarkAllNotificationsAsRead();

    const notifications = data ?? [];
    const unreadCount = notifications.filter(
        (item) => item.read_at === null,
    ).length;
    const filtered =
        filter === 'unread'
            ? notifications.filter((item) => item.read_at === null)
            : notifications;

    const handleMarkRead = (id: string) => {
        setActionError(null);
        markReadMutation.mutate(id, {
            onError: () =>
                setActionError(
                    'Gagal menandai notifikasi sebagai dibaca. Coba lagi.',
                ),
        });
    };

    const handleMarkAll = () => {
        setActionError(null);
        markAllMutation.mutate(undefined, {
            onError: () =>
                setActionError(
                    'Gagal menandai semua notifikasi sebagai dibaca. Coba lagi.',
                ),
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[540px]">
                <DialogHeader>
                    <DialogTitle>Notifikasi</DialogTitle>
                    <DialogDescription>
                        {unreadCount > 0
                            ? `${unreadCount} notifikasi belum dibaca.`
                            : 'Semua notifikasi sudah dibaca.'}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                        role="tablist"
                        aria-label="Filter notifikasi"
                        className="flex items-center gap-1.5"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={filter === 'all'}
                            onClick={() => setFilter('all')}
                            className={`rounded-full border px-3 py-1.5 text-xs leading-4 font-semibold ${
                                filter === 'all'
                                    ? 'border-navy-800 bg-navy-800 text-white'
                                    : 'border-[#DCE3EC] bg-white text-[#46566B] hover:border-navy-700'
                            }`}
                        >
                            Semua ({notifications.length})
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={filter === 'unread'}
                            onClick={() => setFilter('unread')}
                            className={`rounded-full border px-3 py-1.5 text-xs leading-4 font-semibold ${
                                filter === 'unread'
                                    ? 'border-navy-800 bg-navy-800 text-white'
                                    : 'border-[#DCE3EC] bg-white text-[#46566B] hover:border-navy-700'
                            }`}
                        >
                            Belum dibaca ({unreadCount})
                        </button>
                    </div>
                    <button
                        type="button"
                        disabled={
                            unreadCount === 0 || markAllMutation.isPending
                        }
                        onClick={handleMarkAll}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE3EC] bg-white px-3 py-1.5 text-xs leading-4 font-semibold text-navy-800 hover:bg-navy-050 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <CheckCheck aria-hidden="true" className="size-3.5" />
                        Tandai semua dibaca
                    </button>
                </div>

                {actionError ? (
                    <p
                        role="alert"
                        className="rounded-xl border border-[#F3C4C0] bg-[#FDF3F2] px-3.5 py-2.5 text-xs leading-4 font-medium text-[#B42318]"
                    >
                        {actionError}
                    </p>
                ) : null}

                {isPending ? (
                    <div
                        aria-busy="true"
                        aria-label="Memuat notifikasi"
                        className="flex flex-col gap-2.5"
                    >
                        <Skeleton className="h-20 w-full rounded-xl bg-navy-050" />
                        <Skeleton className="h-20 w-full rounded-xl bg-navy-050" />
                    </div>
                ) : isError ? (
                    <div
                        role="alert"
                        className="flex flex-col items-center gap-2 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] px-4 py-6 text-center"
                    >
                        <p className="text-sm font-semibold text-navy-900">
                            Gagal memuat notifikasi
                        </p>
                        <p className="text-xs text-[#5A6A80]">
                            Periksa koneksi lalu coba lagi.
                        </p>
                        <button
                            type="button"
                            onClick={() => void refetch()}
                            className="mt-1 inline-flex h-9 items-center justify-center rounded-full bg-navy-800 px-4 text-xs font-semibold text-white"
                        >
                            Coba lagi
                        </button>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] px-4 py-8 text-center">
                        <p className="text-sm font-medium text-[#5A6A80]">
                            {filter === 'unread'
                                ? 'Tidak ada notifikasi belum dibaca.'
                                : 'Belum ada notifikasi.'}
                        </p>
                    </div>
                ) : (
                    <ul
                        aria-label="Daftar notifikasi"
                        className="flex flex-col gap-2.5"
                    >
                        {filtered.map((notification) => (
                            <NotificationRow
                                key={notification.id}
                                notification={notification}
                                isMarking={
                                    markAllMutation.isPending ||
                                    (markReadMutation.isPending &&
                                        markReadMutation.variables ===
                                            notification.id)
                                }
                                onMarkRead={handleMarkRead}
                            />
                        ))}
                    </ul>
                )}
            </DialogContent>
        </Dialog>
    );
};

export const NotificationsButton = ({
    unreadCount = 0,
    label,
    variant = 'icon',
    iconSrc,
    className,
}: {
    unreadCount?: number;
    label?: string;
    variant?: 'icon' | 'button';
    iconSrc?: string;
    className?: string;
}) => {
    const [open, setOpen] = useState(false);
    const ariaLabel =
        label ??
        (unreadCount > 0
            ? `${unreadCount} notifikasi belum dibaca`
            : 'Notifikasi');

    return (
        <>
            {variant === 'button' ? (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className={
                        className ??
                        'inline-flex h-12 w-full max-w-[300px] items-center justify-center gap-2 rounded-full bg-navy-800 px-6 text-sm font-semibold text-white hover:bg-navy-700'
                    }
                >
                    <Bell aria-hidden="true" className="size-4" />
                    {label ?? 'Buka notifikasi'}
                </button>
            ) : (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label={ariaLabel}
                    className={
                        className ??
                        'relative inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-[#DCE3EC] bg-white text-navy-800 hover:bg-navy-050 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500'
                    }
                >
                    {iconSrc ? (
                        <img
                            src={iconSrc}
                            alt=""
                            className="size-5"
                            draggable={false}
                        />
                    ) : (
                        <Bell aria-hidden="true" className="size-5" />
                    )}
                    {unreadCount > 0 ? (
                        <span
                            aria-hidden="true"
                            className="absolute -top-1 -right-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-gold-500 px-[7px] py-[2px] text-xs leading-4 font-semibold tracking-[0.002em] text-navy-900"
                        >
                            {unreadCount}
                        </span>
                    ) : null}
                </button>
            )}
            <NotificationsDialog open={open} onOpenChange={setOpen} />
        </>
    );
};
