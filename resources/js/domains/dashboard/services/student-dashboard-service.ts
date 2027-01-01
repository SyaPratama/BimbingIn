import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
    SessionDetail,
    SessionResponse,
    StudentDashboard,
    StudentDashboardResponse,
} from '@/shared/types/api';
import { httpClient } from '@/shared/utils/http-client';

export type StudentDashboardData = {
    dashboard: StudentDashboard;
    nearestSessionDetail: Pick<
        SessionDetail,
        'mode' | 'location_or_url'
    > | null;
};

export const fetchStudentDashboard =
    async (): Promise<StudentDashboardData> => {
        const response = await httpClient.get<StudentDashboardResponse>(
            API_ENDPOINTS.STUDENT.DASHBOARD,
        );
        const dashboard = response.data;
        const nearest = dashboard.nearest_session;

        if (!nearest) {
            return { dashboard, nearestSessionDetail: null };
        }

        try {
            // shortcut: session detail only enriches the banner; add a dedicated
            // dashboard field when the backend exposes mode/location directly
            const detailResponse = await httpClient.get<SessionResponse>(
                API_ENDPOINTS.STUDENT.SESSION_DETAILS.replace(
                    ':sessionId',
                    nearest.id,
                ),
            );

            return {
                dashboard,
                nearestSessionDetail: {
                    mode: detailResponse.data.mode,
                    location_or_url: detailResponse.data.location_or_url,
                },
            };
        } catch {
            return { dashboard, nearestSessionDetail: null };
        }
    };
