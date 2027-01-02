import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
    LecturerStudent,
    LecturerStudentsResponse,
    LogbookEntry,
    LogbookResponse,
    SessionCard,
    SessionDecisionRequest,
} from '@/shared/types/api';
import type { ApiResponse } from '@/shared/types/http';
import { httpClient } from '@/shared/utils/http-client';
import { createIdempotencyKey } from '@/shared/utils/idempotency';

export type LecturerScheduleData = {
    students: LecturerStudent[] | null;
    logbook: LogbookEntry[];
};

export const fetchLecturerSchedule =
    async (): Promise<LecturerScheduleData> => {
        const [students, logbook] = await Promise.all([
            httpClient
                .get<LecturerStudentsResponse>(API_ENDPOINTS.LECTURER.STUDENTS)
                .then((response) => response.data.students)
                .catch(() => null),
            httpClient
                .get<LogbookResponse>(API_ENDPOINTS.LECTURER.LOGBOOK)
                .then((response) => response.data),
        ]);

        return { students, logbook };
    };

export const decideLecturerSession = async ({
    sessionId,
    decision,
    statusReason,
}: {
    sessionId: string;
    decision: SessionDecisionRequest['decision'];
    statusReason?: string;
}): Promise<SessionCard> => {
    const response = await httpClient.patch<
        ApiResponse<SessionCard>,
        SessionDecisionRequest
    >(
        API_ENDPOINTS.LECTURER.SESSION_DECIDE.replace(':sessionId', sessionId),
        {
            decision,
            ...(statusReason ? { status_reason: statusReason } : {}),
        },
        { idempotencyKey: createIdempotencyKey() },
    );

    return response.data;
};
