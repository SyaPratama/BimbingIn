import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { PortalNotification } from '@/shared/types/api';
import {
    fetchNotifications,
    markAllNotificationsAsRead,
    markNotificationAsRead,
} from '../services/notification-service';

export const NOTIFICATIONS_QUERY_KEY = ['notifications'] as const;

export const useNotifications = ({
    enabled = true,
    perPage = 20,
}: {
    enabled?: boolean;
    perPage?: number;
} = {}) =>
    useQuery({
        queryKey: [...NOTIFICATIONS_QUERY_KEY, { perPage }],
        queryFn: () => fetchNotifications({ per_page: perPage }),
        enabled,
    });

const invalidateBadgeDashboards = (
    queryClient: ReturnType<typeof useQueryClient>,
) => {
    void queryClient.invalidateQueries({ queryKey: ['lecturer-dashboard'] });
    void queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
};

export const useMarkNotificationAsRead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: markNotificationAsRead,
        onSuccess: (_data, notificationId) => {
            const readAt = new Date().toISOString();
            queryClient.setQueriesData<PortalNotification[]>(
                { queryKey: NOTIFICATIONS_QUERY_KEY },
                (current) =>
                    current?.map((notification) =>
                        notification.id === notificationId &&
                        notification.read_at === null
                            ? { ...notification, read_at: readAt }
                            : notification,
                    ),
            );
            invalidateBadgeDashboards(queryClient);
        },
    });
};

export const useMarkAllNotificationsAsRead = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: markAllNotificationsAsRead,
        onSuccess: () => {
            const readAt = new Date().toISOString();
            queryClient.setQueriesData<PortalNotification[]>(
                { queryKey: NOTIFICATIONS_QUERY_KEY },
                (current) =>
                    current?.map((notification) =>
                        notification.read_at === null
                            ? { ...notification, read_at: readAt }
                            : notification,
                    ),
            );
            invalidateBadgeDashboards(queryClient);
        },
    });
};
