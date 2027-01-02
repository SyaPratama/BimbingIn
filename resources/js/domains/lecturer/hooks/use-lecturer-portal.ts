import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { VerificationDecision } from '@/shared/constants/enums';
import { createIdempotencyKey } from '@/shared/utils/idempotency';
import {
    fetchLecturerStudentsPage,
    fetchLecturerVerification,
    verifyGuidanceNote,
    type LecturerVerificationData,
} from '../services/lecturer-portal-service';
import {
    decideLecturerSession,
    fetchLecturerSchedule,
} from '../services/lecturer-schedule-service';
import {
    fetchLecturerDocumentsPage,
    reviewLecturerDocument,
    type LecturerDocumentPageData,
} from '../services/lecturer-document-service';

export const useLecturerStudentsPage = () =>
    useQuery({
        queryKey: ['lecturer-students-page'],
        queryFn: fetchLecturerStudentsPage,
    });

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
        onSuccess: () =>
            queryClient.invalidateQueries({
                queryKey: ['lecturer-schedule'],
            }),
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
            queryClient.setQueryData<LecturerVerificationData>(
                ['lecturer-verification', noteId],
                (current) => {
                    if (!current) {
                        return current;
                    }

                    return {
                        ...current,
                        entry: {
                            ...current.entry,
                            note: {
                                ...current.entry.note!,
                                verification_status: note.verification_status,
                                lecturer_feedback:
                                    note.lecturer_feedback ?? null,
                                submitted_at: note.submitted_at ?? null,
                                verified_at: note.verified_at ?? null,
                            },
                        },
                        pendingNotesCount: Math.max(
                            0,
                            current.pendingNotesCount - 1,
                        ),
                    };
                },
            );
            void queryClient.invalidateQueries({
                queryKey: ['lecturer-students-page'],
            });
        },
    });
};
