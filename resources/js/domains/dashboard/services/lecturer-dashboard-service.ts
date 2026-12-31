import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
    LecturerDashboard,
    LecturerDashboardResponse,
    LecturerStudent,
    LecturerStudentsResponse,
    LogbookEntry,
    LogbookResponse,
} from '@/shared/types/api';
import { httpClient } from '@/shared/utils/http-client';

export type LecturerDashboardData = {
    dashboard: LecturerDashboard;
    logbook: LogbookEntry[] | null;
    students: LecturerStudent[] | null;
};

export const fetchLecturerDashboard =
    async (): Promise<LecturerDashboardData> => {
        const [dashboardResponse, logbook, students] = await Promise.all([
            httpClient.get<LecturerDashboardResponse>(
                API_ENDPOINTS.LECTURER.DASHBOARD,
            ),
            httpClient
                .get<LogbookResponse>(API_ENDPOINTS.LECTURER.LOGBOOK)
                .then((response) => response.data)
                .catch(() => null),
            httpClient
                .get<LecturerStudentsResponse>(API_ENDPOINTS.LECTURER.STUDENTS)
                .then((response) => response.data.students)
                .catch(() => null),
        ]);

        return {
            dashboard: dashboardResponse.data,
            logbook,
            students,
        };
    };
