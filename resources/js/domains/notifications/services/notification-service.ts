import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
    NotificationsQuery,
    NotificationsResponse,
    PortalNotification,
} from '@/shared/types/api';
import { buildApiUrl } from '@/shared/utils/api-url';
import { httpClient } from '@/shared/utils/http-client';

export const fetchNotifications = async (
    params: NotificationsQuery = {},
): Promise<PortalNotification[]> => {
    const response = await httpClient.get<NotificationsResponse>(
        API_ENDPOINTS.NOTIFICATIONS.INDEX,
        {
            params: {
                page: params.page ?? 1,
                per_page: params.per_page ?? 20,
            },
        },
    );

    return response.data.notifications;
};

export const markNotificationAsRead = async (
    notificationId: string,
): Promise<void> => {
    await httpClient.patch(
        buildApiUrl(API_ENDPOINTS.NOTIFICATIONS.MARK_READ, {
            notificationId,
        }),
    );
};

export const markAllNotificationsAsRead = async (): Promise<void> => {
    await httpClient.patch(API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
};
