/**
 * Validation Schemas
 * Zod schemas untuk form validation & data validation
 */

import { z } from 'zod';
import { GUIDANCE_MODES, DOCUMENT_STAGES } from '@/shared/constants/enums';
import { FILE_UPLOAD_CONFIG } from '@/shared/constants/api';

// Reusable base schemas
export const idSchema = z.string().uuid('Invalid ID format');
export const emailSchema = z.string().email('Invalid email format');
export const urlSchema = z.string().url('Invalid URL format');

// Session Booking Schema
export const SessionBookingSchema = z.object({
    availabilityId: idSchema,
    mode: z.enum(Object.values(GUIDANCE_MODES) as [string, ...string[]]),
    notes: z.string().optional().nullable(),
});

export type SessionBookingFormData = z.infer<typeof SessionBookingSchema>;

// Document Upload Schema
export const DocumentUploadSchema = z.object({
    file: z
        .instanceof(File, { message: 'File is required' })
        .refine(
            (file) => file.size <= FILE_UPLOAD_CONFIG.MAX_FILE_SIZE,
            `File must be smaller than ${FILE_UPLOAD_CONFIG.MAX_FILE_SIZE / 1024 / 1024}MB`,
        )
        .refine(
            (file) =>
                (FILE_UPLOAD_CONFIG.ALLOWED_MIME_TYPES as readonly string[]).includes(
                    file.type,
                ),
            'File type not supported',
        ),
    documentStage: z.enum(
        Object.values(DOCUMENT_STAGES) as [string, ...string[]],
    ),
    title: z.string().min(3, 'Title must be at least 3 characters'),
    description: z.string().optional().nullable(),
});

export type DocumentUploadFormData = z.infer<typeof DocumentUploadSchema>;

// Session Cancellation Schema
export const SessionCancellationSchema = z.object({
    sessionId: idSchema,
    reason: z.string().min(10, 'Reason must be at least 10 characters'),
});

export type SessionCancellationFormData = z.infer<
    typeof SessionCancellationSchema
>;

// Availability Update Schema
export const AvailabilityUpdateSchema = z.object({
    dayOfWeek: z.number().min(0).max(6),
    startTime: z.string().time('HH:mm'),
    endTime: z.string().time('HH:mm'),
    quota: z.number().int().positive(),
});

export type AvailabilityUpdateFormData = z.infer<
    typeof AvailabilityUpdateSchema
>;

// Session Decision Schema
export const SessionDecisionSchema = z.object({
    sessionId: idSchema,
    decision: z.enum(['approved', 'rejected', 'rescheduled'] as const),
    reason: z.string().optional().nullable(),
});

export type SessionDecisionFormData = z.infer<typeof SessionDecisionSchema>;

// Note Verification Schema
export const NoteVerificationSchema = z.object({
    noteId: idSchema,
    verified: z.boolean(),
    feedback: z.string().optional().nullable(),
});

export type NoteVerificationFormData = z.infer<typeof NoteVerificationSchema>;

// Document Review Schema
export const DocumentReviewSchema = z.object({
    documentId: idSchema,
    status: z.enum(['approved', 'needs_revision', 'rejected'] as const),
    feedback: z.string().min(10, 'Feedback must be at least 10 characters'),
});

export type DocumentReviewFormData = z.infer<typeof DocumentReviewSchema>;

// Search & Filter Schema
export const SearchFilterSchema = z.object({
    search: z.string().optional().nullable(),
    page: z.number().int().positive().default(1),
    perPage: z.number().int().positive().default(10),
    sortBy: z.string().optional().nullable(),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type SearchFilterData = z.infer<typeof SearchFilterSchema>;
