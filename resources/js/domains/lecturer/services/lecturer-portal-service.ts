import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
    GuidanceNote,
    LecturerStudent,
    LecturerStudentsResponse,
    LogbookEntry,
    LogbookResponse,
    NoteResponse,
    NoteVerifyRequest,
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
