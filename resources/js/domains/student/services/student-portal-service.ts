import { API_ENDPOINTS } from '@/shared/constants/api';
import type { LogbookResponse } from '@/shared/types/api';
import { buildApiUrl } from '@/shared/utils/api-url';
import { httpClient } from '@/shared/utils/http-client';
import { createIdempotencyKey } from '@/shared/utils/idempotency';
import type {
    CreateSessionPayload,
    CreateSupervisionApplicationPayload,
    SaveNotePayload,
    StudentAvailability,
    StudentDocument,
    StudentGuidanceNote,
    StudentLecturerOption,
    StudentLogbookEntry,
    StudentSession,
    StudentSupervision,
    StudentSupervisionApplication,
    UploadStudentDocumentPayload,
} from '../types';

// Re-export types for convenience
export type {
    CreateSessionPayload,
    CreateSupervisionApplicationPayload,
    SaveNotePayload,
    UploadStudentDocumentPayload,
};

export const fetchStudentLecturers = async (
    search?: string,
): Promise<StudentLecturerOption[]> => {
    const response = await httpClient.get<{
        data: { lecturers: StudentLecturerOption[] };
    }>(API_ENDPOINTS.STUDENT.LECTURERS, {
        params: search?.trim() ? { search: search.trim() } : undefined,
    });
    return response.data.lecturers;
};

export const fetchStudentSupervisionApplications = async (): Promise<
    StudentSupervisionApplication[]
> => {
    const response = await httpClient.get<{
        data: StudentSupervisionApplication[];
    }>(API_ENDPOINTS.STUDENT.SUPERVISION_APPLICATIONS);
    return response.data;
};

export const createStudentSupervisionApplication = async (
    payload: CreateSupervisionApplicationPayload,
): Promise<StudentSupervisionApplication> => {
    const response = await httpClient.post<
        { data: StudentSupervisionApplication },
        CreateSupervisionApplicationPayload
    >(API_ENDPOINTS.STUDENT.SUPERVISION_APPLICATIONS, payload);
    return response.data;
};

export const cancelStudentSupervisionApplication = async (
    applicationId: string,
): Promise<StudentSupervisionApplication> => {
    const response = await httpClient.patch<
        { data: StudentSupervisionApplication },
        Record<string, never>
    >(
        buildApiUrl(API_ENDPOINTS.STUDENT.SUPERVISION_APPLICATION_CANCEL, {
            applicationId,
        }),
        {},
    );
    return response.data;
};

export const endStudentSupervisionApplication = async ({
    applicationId,
    reason,
}: {
    applicationId: string;
    reason: string;
}): Promise<StudentSupervisionApplication> => {
    const response = await httpClient.patch<
        { data: StudentSupervisionApplication },
        { reason: string }
    >(
        buildApiUrl(API_ENDPOINTS.STUDENT.SUPERVISION_APPLICATION_END, {
            applicationId,
        }),
        { reason },
    );
    return response.data;
};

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
    >(API_ENDPOINTS.STUDENT.SESSIONS, payload, { idempotencyKey });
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

export const fetchStudentLogbook = async (): Promise<StudentLogbookEntry[]> => {
    const response = await httpClient.get<LogbookResponse>(
        API_ENDPOINTS.STUDENT.LOGBOOK,
    );
    return response.data;
};

export const fetchStudentDocuments = async (): Promise<StudentDocument[]> => {
    const response = await httpClient.get<{ data: StudentDocument[] }>(
        API_ENDPOINTS.STUDENT.DOCUMENTS,
    );
    return response.data;
};

export const fetchStudentDocument = async (
    documentId: string,
): Promise<StudentDocument> => {
    const response = await httpClient.get<{ data: StudentDocument }>(
        buildApiUrl(API_ENDPOINTS.DOCUMENTS.DETAIL, { documentId }),
    );
    return response.data;
};

export const uploadStudentDocument = async (
    payload: UploadStudentDocumentPayload,
): Promise<StudentDocument> => {
    const formData = new FormData();
    formData.append('supervision_id', payload.supervision_id);
    formData.append('stage', payload.stage);
    formData.append('title', payload.title.trim());
    formData.append('file', payload.file);

    const note = payload.uploader_note?.trim();
    if (note) {
        formData.append('uploader_note', note);
    }

    const response = await httpClient.post<{ data: StudentDocument }, FormData>(
        API_ENDPOINTS.STUDENT.DOCUMENTS,
        formData,
    );
    return response.data;
};

export const exportStudentLogbookPdf = async (): Promise<Blob> =>
    httpClient.get<Blob>(API_ENDPOINTS.STUDENT.LOGBOOK_EXPORT, {
        params: { format: 'pdf' },
        responseType: 'blob',
    });

export const fetchDocumentVersionBlob = async (
    versionId: string,
    variant: 'original' | 'annotated' = 'original',
): Promise<Blob> =>
    httpClient.get<Blob>(
        buildApiUrl(API_ENDPOINTS.DOCUMENTS.VERSION_DOWNLOAD, { versionId }),
        {
            params:
                variant === 'annotated' ? { variant: 'annotated' } : undefined,
            responseType: 'blob',
        },
    );
