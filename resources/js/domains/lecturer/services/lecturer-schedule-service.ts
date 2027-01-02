import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
    AvailabilityException,
    AvailabilityExceptionListResponse,
    AvailabilityExceptionResponse,
    AvailabilityRule,
    AvailabilityUpdateRequest,
    AvailabilityUpdateResponse,
    CreateAvailabilityExceptionRequest,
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
    rescheduledAt,
    durationMinutes,
    mode,
    locationOrUrl,
}: {
    sessionId: string;
    decision: SessionDecisionRequest['decision'];
    statusReason?: string;
    rescheduledAt?: string;
    durationMinutes?: number;
    mode?: SessionDecisionRequest['mode'];
    locationOrUrl?: string;
}): Promise<SessionCard> => {
    const response = await httpClient.patch<
        ApiResponse<SessionCard>,
        SessionDecisionRequest
    >(
        API_ENDPOINTS.LECTURER.SESSION_DECIDE.replace(':sessionId', sessionId),
        {
            decision,
            ...(statusReason ? { status_reason: statusReason } : {}),
            ...(rescheduledAt ? { rescheduled_at: rescheduledAt } : {}),
            ...(durationMinutes !== undefined
                ? { duration_minutes: durationMinutes }
                : {}),
            ...(mode ? { mode } : {}),
            ...(locationOrUrl !== undefined
                ? { location_or_url: locationOrUrl }
                : {}),
        },
        { idempotencyKey: createIdempotencyKey() },
    );

    return response.data;
};

export const cancelLecturerSession = async ({
    sessionId,
    reason,
}: {
    sessionId: string;
    reason: string;
}): Promise<SessionCard> => {
    const response = await httpClient.patch<
        ApiResponse<SessionCard>,
        { reason: string }
    >(
        API_ENDPOINTS.LECTURER.SESSION_CANCEL.replace(':sessionId', sessionId),
        { reason },
        { idempotencyKey: createIdempotencyKey() },
    );

    return response.data;
};

export const updateLecturerAvailabilities = async (
    payload: AvailabilityUpdateRequest,
): Promise<AvailabilityRule[]> => {
    const response = await httpClient.put<
        AvailabilityUpdateResponse,
        AvailabilityUpdateRequest
    >(API_ENDPOINTS.LECTURER.AVAILABILITIES, payload);

    return response.data;
};

export const fetchAvailabilityExceptions = async (): Promise<
    AvailabilityException[]
> => {
    const response = await httpClient.get<AvailabilityExceptionListResponse>(
        API_ENDPOINTS.LECTURER.AVAILABILITY_EXCEPTIONS,
    );

    return response.data.exceptions;
};

export const createAvailabilityException = async (
    payload: CreateAvailabilityExceptionRequest,
): Promise<AvailabilityException> => {
    const response = await httpClient.post<
        AvailabilityExceptionResponse,
        CreateAvailabilityExceptionRequest
    >(API_ENDPOINTS.LECTURER.AVAILABILITY_EXCEPTIONS, payload);

    return response.data;
};

export const deleteAvailabilityException = async (
    exceptionId: string,
): Promise<void> => {
    await httpClient.delete(
        API_ENDPOINTS.LECTURER.AVAILABILITY_EXCEPTION_DELETE.replace(
            ':exceptionId',
            exceptionId,
        ),
    );
};
