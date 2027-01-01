import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GuidanceMode } from '@/shared/constants/enums';
import {
    cancelStudentSession,
    createStudentSession,
    fetchStudentAvailabilities,
    fetchStudentLogbook,
    fetchStudentSession,
    fetchStudentSessions,
    fetchStudentSupervisions,
    saveStudentNote,
    type CreateSessionPayload,
    type SaveNotePayload,
} from '../services/student-portal-service';

const QUERY_KEYS = {
    SUPERVISIONS: ['student-supervisions'] as const,
    SESSIONS: ['student-sessions'] as const,
    SESSION: (id: string) => ['student-session', id] as const,
    AVAILABILITIES: (supervisionId: string, date: string) =>
        ['student-availabilities', supervisionId, date] as const,
    LOGBOOK: ['student-logbook'] as const,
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

export const useStudentAvailabilities = (
    supervisionId: string,
    date: string,
) =>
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
