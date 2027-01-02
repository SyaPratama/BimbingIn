import { API_ENDPOINTS } from '@/shared/constants/api';
import type { ExportFormat } from '@/shared/constants/enums';
import type {
    BatchVerifyRequest,
    BatchVerifyResponse,
    EndLecturerSupervisionRequest,
    GuidanceNote,
    LecturerApplicationDecisionRequest,
    LecturerProfileData,
    LecturerProfileResponse,
    LecturerStudent,
    LecturerStudentsResponse,
    LecturerSupervisionApplication,
    LecturerSupervisionApplicationResponse,
    LecturerSupervisionApplicationsResponse,
    LogbookEntry,
    LogbookResponse,
    NoteResponse,
    NoteVerifyRequest,
    SupervisionResponse,
    SupervisionSummary,
    UpdateLecturerProfileRequest,
} from '@/shared/types/api';
import { AppError, ERROR_CODES } from '@/shared/types/errors';
import { httpClient } from '@/shared/utils/http-client';

export type LecturerStudentsPageData = {
    students: LecturerStudent[];
    logbook: LogbookEntry[] | null;
};

export type LecturerVerificationData = {
    entry: LogbookEntry;
    student: LecturerStudent | null;
    logbook: LogbookEntry[];
    pendingNotesCount: number;
};

export const fetchLecturerApplications = async (): Promise<
    LecturerSupervisionApplication[]
> => {
    const response =
        await httpClient.get<LecturerSupervisionApplicationsResponse>(
            API_ENDPOINTS.LECTURER.SUPERVISION_APPLICATIONS,
        );

    return response.data;
};

export const decideLecturerApplication = async ({
    applicationId,
    ...payload
}: {
    applicationId: string;
} & LecturerApplicationDecisionRequest): Promise<LecturerSupervisionApplication> => {
    const response = await httpClient.patch<
        LecturerSupervisionApplicationResponse,
        LecturerApplicationDecisionRequest
    >(
        API_ENDPOINTS.LECTURER.SUPERVISION_APPLICATION_DECISION.replace(
            ':applicationId',
            applicationId,
        ),
        payload,
    );

    return response.data;
};

export const endLecturerSupervision = async ({
    applicationId,
    ...payload
}: {
    applicationId: string;
} & EndLecturerSupervisionRequest): Promise<LecturerSupervisionApplication> => {
    const response = await httpClient.patch<
        LecturerSupervisionApplicationResponse,
        EndLecturerSupervisionRequest
    >(
        API_ENDPOINTS.LECTURER.SUPERVISION_APPLICATION_END.replace(
            ':applicationId',
            applicationId,
        ),
        payload,
    );

    return response.data;
};

export const fetchLecturerStudentsPage =
    async (): Promise<LecturerStudentsPageData> => {
        const [studentsResponse, logbook] = await Promise.all([
            httpClient.get<LecturerStudentsResponse>(
                API_ENDPOINTS.LECTURER.STUDENTS,
            ),
            httpClient
                .get<LogbookResponse>(API_ENDPOINTS.LECTURER.LOGBOOK)
                .then((response) => response.data)
                .catch(() => null),
        ]);

        return {
            students: studentsResponse.data.students,
            logbook,
        };
    };

export const fetchLecturerVerification = async (
    noteId: string,
): Promise<LecturerVerificationData> => {
    const [logbookResponse, students] = await Promise.all([
        httpClient.get<LogbookResponse>(API_ENDPOINTS.LECTURER.LOGBOOK),
        httpClient
            .get<LecturerStudentsResponse>(API_ENDPOINTS.LECTURER.STUDENTS)
            .then((response) => response.data.students)
            .catch(() => null),
    ]);
    const logbook = logbookResponse.data;
    const entry = logbook.find((item) => item.note?.id === noteId);

    if (!entry || !entry.note) {
        throw new AppError(ERROR_CODES.RESOURCE_NOT_FOUND, 404, {
            message: 'Catatan tidak ditemukan',
        });
    }

    return {
        entry,
        student:
            students?.find(
                (item) => item.supervision_id === entry.supervision_id,
            ) ?? null,
        logbook,
        pendingNotesCount: logbook.filter(
            (item) => item.note?.verification_status === 'submitted',
        ).length,
    };
};

export const verifyGuidanceNote = async ({
    noteId,
    decision,
    feedback,
    idempotencyKey,
}: {
    noteId: string;
    decision: NoteVerifyRequest['decision'];
    feedback?: string | null;
    idempotencyKey: string;
}): Promise<GuidanceNote> => {
    const response = await httpClient.patch<NoteResponse, NoteVerifyRequest>(
        API_ENDPOINTS.LECTURER.NOTE_VERIFY.replace(':noteId', noteId),
        {
            decision,
            lecturer_feedback: feedback ?? null,
        },
        { idempotencyKey },
    );

    return response.data;
};

export const unlockGuidanceNote = async ({
    noteId,
    reason,
    idempotencyKey,
}: {
    noteId: string;
    reason: string;
    idempotencyKey: string;
}): Promise<GuidanceNote> => {
    const response = await httpClient.patch<NoteResponse, { reason: string }>(
        API_ENDPOINTS.LECTURER.NOTE_UNLOCK.replace(':noteId', noteId),
        { reason },
        { idempotencyKey },
    );

    return response.data;
};

export const verifyGuidanceNotesBatch = async ({
    note_ids,
    decision,
    lecturer_feedback,
    idempotencyKey,
}: BatchVerifyRequest & { idempotencyKey: string }) => {
    const response = await httpClient.post<
        BatchVerifyResponse,
        BatchVerifyRequest
    >(
        API_ENDPOINTS.LECTURER.LOGBOOK_BATCH_VERIFY,
        { note_ids, decision, lecturer_feedback },
        { idempotencyKey },
    );

    return response.data;
};

export const updateLecturerProfile = async (
    payload: UpdateLecturerProfileRequest,
): Promise<LecturerProfileData> => {
    const response = await httpClient.patch<
        LecturerProfileResponse,
        UpdateLecturerProfileRequest
    >(API_ENDPOINTS.LECTURER.PROFILE, payload);

    return response.data;
};

export const updateSupervisionMinimumSessions = async ({
    supervisionId,
    minimumSessions,
}: {
    supervisionId: string;
    minimumSessions: number;
}): Promise<SupervisionSummary> => {
    const response = await httpClient.patch<
        SupervisionResponse,
        { minimum_sessions: number }
    >(
        API_ENDPOINTS.LECTURER.SUPERVISION_MINIMUM_SESSIONS.replace(
            ':supervisionId',
            supervisionId,
        ),
        { minimum_sessions: minimumSessions },
    );

    return response.data;
};

export const exportLecturerLogbook = async (
    format: ExportFormat,
): Promise<Blob> =>
    httpClient.get<Blob>(API_ENDPOINTS.LECTURER.LOGBOOK_EXPORT, {
        params: { format },
        responseType: 'blob',
    });
