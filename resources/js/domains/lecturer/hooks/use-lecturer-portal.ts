import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { VerificationDecision } from '@/shared/constants/enums';
import { createIdempotencyKey } from '@/shared/utils/idempotency';
import {
    fetchLecturerStudentsPage,
    fetchLecturerVerification,
    fetchLecturerApplications,
    decideLecturerApplication,
    endLecturerSupervision,
    updateLecturerProfile,
    updateSupervisionMinimumSessions,
    unlockGuidanceNote,
    verifyGuidanceNote,
    verifyGuidanceNotesBatch,
    type LecturerStudentsPageData,
    type LecturerVerificationData,
} from '../services/lecturer-portal-service';
import type {
    BatchVerifyRequest,
    LecturerSupervisionApplication,
} from '@/shared/types/api';
import {
    cancelLecturerSession,
    createAvailabilityException,
    decideLecturerSession,
    deleteAvailabilityException,
    fetchAvailabilityExceptions,
    fetchLecturerSchedule,
    updateLecturerAvailabilities,
} from '../services/lecturer-schedule-service';
import {
    fetchLecturerDocumentsPage,
    reviewLecturerDocument,
    type LecturerDocumentPageData,
} from '../services/lecturer-document-service';

export const useLecturerApplications = () =>
    useQuery({
        queryKey: ['lecturer-applications'],
        queryFn: fetchLecturerApplications,
    });

export const useDecideLecturerApplication = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: decideLecturerApplication,
        onSuccess: (updatedApplication) => {
            queryClient.setQueryData<LecturerSupervisionApplication[]>(
                ['lecturer-applications'],
                (current) => {
                    if (!current) {
                        return current;
                    }

                    return updatedApplication.status === 'accepted'
                        ? current.map((application) =>
                              application.id === updatedApplication.id
                                  ? updatedApplication
                                  : application,
                          )
                        : current.filter(
                              (application) =>
                                  application.id !== updatedApplication.id,
                          );
                },
            );
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-dashboard'],
            });
            if (updatedApplication.status === 'accepted') {
                void queryClient.invalidateQueries({
                    queryKey: ['lecturer-students-page'],
                });
                void queryClient.invalidateQueries({
                    queryKey: ['lecturer-documents-page'],
                });
            }
        },
    });
};

export const useEndLecturerSupervision = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: endLecturerSupervision,
        onSuccess: (updatedApplication) => {
            queryClient.setQueryData<LecturerSupervisionApplication[]>(
                ['lecturer-applications'],
                (current) =>
                    current?.filter(
                        (application) =>
                            application.id !== updatedApplication.id,
                    ),
            );
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-dashboard'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-students-page'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-documents-page'],
            });
        },
    });
};

export const useLecturerStudentsPage = () =>
    useQuery({
        queryKey: ['lecturer-students-page'],
        queryFn: fetchLecturerStudentsPage,
    });

const invalidateVerificationData = (
    queryClient: ReturnType<typeof useQueryClient>,
) => {
    void queryClient.invalidateQueries({
        queryKey: ['lecturer-students-page'],
    });
    void queryClient.invalidateQueries({
        queryKey: ['lecturer-verification'],
    });
    void queryClient.invalidateQueries({
        queryKey: ['lecturer-dashboard'],
    });
};

const updateCachedLogbookNotes = (
    queryClient: ReturnType<typeof useQueryClient>,
    updates: ReadonlyMap<
        string,
        {
            verification_status: 'verified' | 'revision_needed';
            lecturer_feedback: string | null;
            verified_at: string | null;
        }
    >,
) => {
    queryClient.setQueryData<LecturerStudentsPageData>(
        ['lecturer-students-page'],
        (current) =>
            current
                ? {
                      ...current,
                      logbook:
                          current.logbook?.map((entry) => {
                              const update = entry.note
                                  ? updates.get(entry.note.id)
                                  : undefined;

                              return update && entry.note
                                  ? {
                                        ...entry,
                                        note: { ...entry.note, ...update },
                                    }
                                  : entry;
                          }) ?? null,
                  }
                : current,
    );

    queryClient.setQueriesData<LecturerVerificationData>(
        { queryKey: ['lecturer-verification'] },
        (current) => {
            if (!current) {
                return current;
            }

            const noteId = current.entry.note?.id;
            const update = noteId ? updates.get(noteId) : undefined;

            if (!update || !current.entry.note) {
                return current;
            }
            const pendingReduction = current.logbook.filter(
                (entry) =>
                    entry.note?.verification_status === 'submitted' &&
                    updates.has(entry.note.id),
            ).length;

            return {
                ...current,
                entry: {
                    ...current.entry,
                    note: { ...current.entry.note, ...update },
                },
                logbook: current.logbook.map((entry) => {
                    if (!entry.note || entry.note.id !== noteId) {
                        return entry;
                    }

                    return {
                        ...entry,
                        note: { ...entry.note, ...update },
                    };
                }),
                pendingNotesCount: Math.max(
                    0,
                    current.pendingNotesCount - pendingReduction,
                ),
            };
        },
    );
};

export const useLecturerVerification = (noteId: string) =>
    useQuery({
        queryKey: ['lecturer-verification', noteId],
        queryFn: () => fetchLecturerVerification(noteId),
    });

export const useLecturerSchedule = () =>
    useQuery({
        queryKey: ['lecturer-schedule'],
        queryFn: fetchLecturerSchedule,
    });

export const useLecturerDocumentsPage = () =>
    useQuery({
        queryKey: ['lecturer-documents-page'],
        queryFn: fetchLecturerDocumentsPage,
    });

export const useReviewLecturerDocument = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: reviewLecturerDocument,
        onSuccess: (updatedDocument) => {
            queryClient.setQueryData<LecturerDocumentPageData>(
                ['lecturer-documents-page'],
                (current) =>
                    current
                        ? {
                              ...current,
                              documents: current.documents.map((document) =>
                                  document.id === updatedDocument.id
                                      ? updatedDocument
                                      : document,
                              ),
                          }
                        : current,
            );
        },
    });
};

export const useDecideLecturerSession = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: decideLecturerSession,
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-schedule'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-dashboard'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-students-page'],
            });
        },
    });
};

export const useCancelLecturerSession = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: cancelLecturerSession,
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-schedule'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-dashboard'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-students-page'],
            });
        },
    });
};

export const useUnlockGuidanceNote = (noteId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (reason: string) =>
            unlockGuidanceNote({
                noteId,
                reason,
                idempotencyKey: createIdempotencyKey(),
            }),
        onSuccess: (note) => {
            updateCachedLogbookNotes(
                queryClient,
                new Map([
                    [
                        noteId,
                        {
                            verification_status: 'revision_needed',
                            lecturer_feedback: note.lecturer_feedback ?? null,
                            verified_at: null,
                        },
                    ],
                ]),
            );
            invalidateVerificationData(queryClient);
        },
    });
};

export const useUpdateLecturerProfile = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateLecturerProfile,
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-dashboard'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-students-page'],
            });
        },
    });
};

export const useUpdateSupervisionMinimumSessions = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateSupervisionMinimumSessions,
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-students-page'],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-dashboard'],
            });
        },
    });
};

export const useAvailabilityExceptions = (enabled = true) =>
    useQuery({
        queryKey: ['lecturer-availability-exceptions'],
        queryFn: fetchAvailabilityExceptions,
        enabled,
    });

export const useUpdateLecturerAvailabilities = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateLecturerAvailabilities,
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-schedule'],
            });
        },
    });
};

export const useCreateAvailabilityException = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createAvailabilityException,
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-availability-exceptions'],
            });
        },
    });
};

export const useDeleteAvailabilityException = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteAvailabilityException,
        onSuccess: () => {
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-availability-exceptions'],
            });
        },
    });
};

export const useVerifyGuidanceNote = (noteId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            decision,
            feedback,
        }: {
            decision: VerificationDecision;
            feedback?: string | null;
        }) =>
            verifyGuidanceNote({
                noteId,
                decision,
                feedback,
                idempotencyKey: createIdempotencyKey(),
            }),
        onSuccess: (note) => {
            if (
                note.verification_status !== 'verified' &&
                note.verification_status !== 'revision_needed'
            ) {
                invalidateVerificationData(queryClient);
                return;
            }

            const noteUpdate = {
                verification_status: note.verification_status,
                lecturer_feedback: note.lecturer_feedback ?? null,
                verified_at: note.verified_at ?? null,
            };
            updateCachedLogbookNotes(
                queryClient,
                new Map([[noteId, noteUpdate]]),
            );
            invalidateVerificationData(queryClient);
        },
    });
};

export const useBatchVerifyGuidanceNotes = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({
            note_ids,
            decision,
            lecturer_feedback,
        }: BatchVerifyRequest) =>
            verifyGuidanceNotesBatch({
                note_ids,
                decision,
                lecturer_feedback,
                idempotencyKey: createIdempotencyKey(),
            }),
        onSuccess: (_result, request) => {
            const updates = new Map<
                string,
                {
                    verification_status: 'verified' | 'revision_needed';
                    lecturer_feedback: string | null;
                    verified_at: string | null;
                }
            >(
                request.note_ids.map((noteId) => [
                    noteId,
                    {
                        verification_status: request.decision,
                        lecturer_feedback:
                            request.decision === 'revision_needed'
                                ? (request.lecturer_feedback ?? null)
                                : null,
                        verified_at:
                            request.decision === 'verified'
                                ? new Date().toISOString()
                                : null,
                    },
                ]),
            );
            updateCachedLogbookNotes(queryClient, updates);
            invalidateVerificationData(queryClient);
        },
    });
};
