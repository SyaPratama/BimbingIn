import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
    LogbookResponse,
} from '@/shared/types/api';
import { AppError, ERROR_CODES } from '@/shared/types/errors';
import { httpClient } from '@/shared/utils/http-client';
import { createIdempotencyKey } from '@/shared/utils/idempotency';
import type {
    CreateSessionPayload,
    SaveNotePayload,
    StudentAvailability,
    StudentGuidanceNote,
    StudentLogbookEntry,
    StudentSession,
    StudentSupervision,
} from '../types';

// Re-export types for convenience
export type { CreateSessionPayload, SaveNotePayload };

export const fetchStudentSupervisions = async (): Promise<
    StudentSupervision[]
> => {
    const response = await httpClient.get<{ data: StudentSupervision[] }>(
        API_ENDPOINTS.STUDENT.SUPERVISIONS,
    );
    return response.data;
};

export const fetchStudentAvailabilities = async (params: {
    supervision_id: string;
    date: string;
}): Promise<StudentAvailability[]> => {
    const response = await httpClient.get<{ data: StudentAvailability[] }>(
        API_ENDPOINTS.STUDENT.AVAILABILITIES,
        { params },
    );
    return response.data;
};

export const fetchStudentSessions = async (): Promise<StudentSession[]> => {
    const response = await httpClient.get<{ data: StudentSession[] }>(
        API_ENDPOINTS.STUDENT.SESSIONS,
    );
    return response.data;
};

export const fetchStudentSession = async (
    sessionId: string,
): Promise<StudentSession> => {
    const response = await httpClient.get<{ data: StudentSession }>(
        API_ENDPOINTS.STUDENT.SESSION_DETAILS.replace(':sessionId', sessionId),
    );
    return response.data;
};

export const createStudentSession = async (
    payload: CreateSessionPayload,
): Promise<StudentSession> => {
    const idempotencyKey = createIdempotencyKey();
    const response = await httpClient.post<
        { data: StudentSession },
        CreateSessionPayload
    >(
        API_ENDPOINTS.STUDENT.SESSIONS,
        payload,
        { idempotencyKey },
    );
    return response.data;
};

export const cancelStudentSession = async ({
    sessionId,
    reason,
}: {
    sessionId: string;
    reason?: string | null;
}): Promise<StudentSession> => {
    const idempotencyKey = createIdempotencyKey();
    const response = await httpClient.patch<
        { data: StudentSession },
        { reason?: string | null }
    >(
        API_ENDPOINTS.STUDENT.SESSION_CANCEL.replace(':sessionId', sessionId),
        { reason: reason ?? null },
        { idempotencyKey },
    );
    return response.data;
};

export const saveStudentNote = async ({
    sessionId,
    payload,
}: {
    sessionId: string;
    payload: SaveNotePayload;
}): Promise<StudentGuidanceNote> => {
    const response = await httpClient.post<
        { data: StudentGuidanceNote },
        SaveNotePayload
    >(
        API_ENDPOINTS.STUDENT.SESSION_NOTES.replace(':sessionId', sessionId),
        payload,
    );
    return response.data;
};

export const fetchStudentLogbook = async (): Promise<
    StudentLogbookEntry[]
> => {
    const response = await httpClient.get<LogbookResponse>(
        API_ENDPOINTS.STUDENT.LOGBOOK,
    );
    return response.data;
};
