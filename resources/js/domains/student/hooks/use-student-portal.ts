import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    cancelStudentSession,
    cancelStudentSupervisionApplication,
    createStudentSession,
    createStudentSupervisionApplication,
    endStudentSupervisionApplication,
    fetchStudentAvailabilities,
    fetchStudentDocument,
    fetchStudentDocuments,
    fetchStudentLecturers,
    fetchStudentLogbook,
    fetchStudentSession,
    fetchStudentSessions,
    fetchStudentSupervisionApplications,
    fetchStudentSupervisions,
    saveStudentNote,
    uploadStudentDocument,
    type CreateSessionPayload,
    type CreateSupervisionApplicationPayload,
    type SaveNotePayload,
    type UploadStudentDocumentPayload,
} from '../services/student-portal-service';

const QUERY_KEYS = {
    LECTURERS: (search?: string) =>
        ['student-lecturers', search ?? ''] as const,
    SUPERVISION_APPLICATIONS: ['student-supervision-applications'] as const,
    SUPERVISIONS: ['student-supervisions'] as const,
    SESSIONS: ['student-sessions'] as const,
    SESSION: (id: string) => ['student-session', id] as const,
    AVAILABILITIES: (supervisionId: string, date: string) =>
        ['student-availabilities', supervisionId, date] as const,
    LOGBOOK: ['student-logbook'] as const,
    DOCUMENTS: ['student-documents'] as const,
    DOCUMENT: (id: string) => ['student-document', id] as const,
};

export const useStudentLecturers = (search?: string) =>
    useQuery({
        queryKey: QUERY_KEYS.LECTURERS(search),
        queryFn: () => fetchStudentLecturers(search),
    });

export const useStudentSupervisionApplications = () =>
    useQuery({
        queryKey: QUERY_KEYS.SUPERVISION_APPLICATIONS,
        queryFn: fetchStudentSupervisionApplications,
    });

export const useCreateSupervisionApplication = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateSupervisionApplicationPayload) =>
            createStudentSupervisionApplication(payload),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SUPERVISION_APPLICATIONS,
            });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SUPERVISIONS,
            });
            void queryClient.invalidateQueries({
                queryKey: ['student-dashboard'],
            });
        },
    });
};

export const useCancelSupervisionApplication = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (applicationId: string) =>
            cancelStudentSupervisionApplication(applicationId),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SUPERVISION_APPLICATIONS,
            });
            void queryClient.invalidateQueries({
                queryKey: ['student-dashboard'],
            });
        },
    });
};

export const useEndSupervisionApplication = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            applicationId,
            reason,
        }: {
            applicationId: string;
            reason: string;
        }) => endStudentSupervisionApplication({ applicationId, reason }),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SUPERVISION_APPLICATIONS,
            });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SUPERVISIONS,
            });
            void queryClient.invalidateQueries({
                queryKey: ['student-dashboard'],
            });
        },
    });
};

export const useStudentSupervisions = () =>
    useQuery({
        queryKey: QUERY_KEYS.SUPERVISIONS,
        queryFn: fetchStudentSupervisions,
    });

export const useStudentSessions = () =>
    useQuery({
        queryKey: QUERY_KEYS.SESSIONS,
        queryFn: fetchStudentSessions,
    });

export const useStudentSession = (sessionId: string) =>
    useQuery({
        queryKey: QUERY_KEYS.SESSION(sessionId),
        queryFn: () => fetchStudentSession(sessionId),
        enabled: !!sessionId,
    });

export const useStudentAvailabilities = (supervisionId: string, date: string) =>
    useQuery({
        queryKey: QUERY_KEYS.AVAILABILITIES(supervisionId, date),
        queryFn: () =>
            fetchStudentAvailabilities({
                supervision_id: supervisionId,
                date,
            }),
        enabled: !!supervisionId && !!date,
    });

export const useStudentLogbook = () =>
    useQuery({
        queryKey: QUERY_KEYS.LOGBOOK,
        queryFn: fetchStudentLogbook,
    });

export const useCreateSession = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateSessionPayload) =>
            createStudentSession(payload),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SESSIONS,
            });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.LOGBOOK,
            });
        },
    });
};

export const useCancelSession = (sessionId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ reason }: { reason?: string | null }) =>
            cancelStudentSession({ sessionId, reason }),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SESSION(sessionId),
            });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SESSIONS,
            });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.LOGBOOK,
            });
        },
    });
};

export const useStudentDocuments = () =>
    useQuery({
        queryKey: QUERY_KEYS.DOCUMENTS,
        queryFn: fetchStudentDocuments,
    });

export const useStudentDocument = (documentId: string) =>
    useQuery({
        queryKey: QUERY_KEYS.DOCUMENT(documentId),
        queryFn: () => fetchStudentDocument(documentId),
        enabled: !!documentId,
    });

export const useUploadStudentDocument = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: UploadStudentDocumentPayload) =>
            uploadStudentDocument(payload),
        onSuccess: (document) => {
            queryClient.setQueryData(
                QUERY_KEYS.DOCUMENT(document.id),
                document,
            );
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.DOCUMENTS,
            });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.DOCUMENT(document.id),
            });
        },
    });
};

export const useSaveNote = (sessionId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: SaveNotePayload) =>
            saveStudentNote({ sessionId, payload }),
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.SESSION(sessionId),
            });
            void queryClient.invalidateQueries({
                queryKey: QUERY_KEYS.LOGBOOK,
            });
        },
    });
};
