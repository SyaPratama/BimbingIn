import { describe, expect, it } from 'vitest';
import {
    AvailabilityUpdateSchema,
    DocumentReviewSchema,
    DocumentUploadSchema,
    NoteBatchVerificationSchema,
    NoteVerificationSchema,
    SessionCancelSchema,
    SessionCreateSchema,
    SessionDecisionSchema,
    StudentAvailabilityQuerySchema,
    StudentSessionListQuerySchema,
} from './validators';

const supervisionId = '44444444-4444-4444-8444-444444444444';
const noteId = '77777777-7777-4777-8777-777777777777';
const otherNoteId = '88888888-8888-4888-8888-888888888888';

const validSession = {
    supervision_id: supervisionId,
    topic: 'Bimbingan BAB I',
    scheduled_at: '2026-12-28T10:00:00+07:00',
    duration_minutes: 60,
    mode: 'online' as const,
    location_or_url: 'https://meet.example.com/bimbingan',
};

describe('SessionCreateSchema', () => {
    it('accepts a valid session payload', () => {
        expect(SessionCreateSchema.safeParse(validSession).success).toBe(true);
    });

    it('rejects duration outside 15-180 minutes', () => {
        expect(
            SessionCreateSchema.safeParse({
                ...validSession,
                duration_minutes: 14,
            }).success,
        ).toBe(false);
        expect(
            SessionCreateSchema.safeParse({
                ...validSession,
                duration_minutes: 181,
            }).success,
        ).toBe(false);
    });

    it('rejects unknown fields and unsupported modes', () => {
        expect(
            SessionCreateSchema.safeParse({
                ...validSession,
                extra_field: true,
            }).success,
        ).toBe(false);
        expect(
            SessionCreateSchema.safeParse({
                ...validSession,
                mode: 'virtual',
            }).success,
        ).toBe(false);
    });

    it('requires a timezone offset in scheduled_at', () => {
        expect(
            SessionCreateSchema.safeParse({
                ...validSession,
                scheduled_at: '2026-12-28 10:00:00',
            }).success,
        ).toBe(false);
    });
});

describe('SessionCancelSchema', () => {
    it('accepts an omitted reason and rejects overly long reasons', () => {
        expect(SessionCancelSchema.safeParse({}).success).toBe(true);
        expect(
            SessionCancelSchema.safeParse({ reason: 'a'.repeat(1001) }).success,
        ).toBe(false);
    });
});

describe('SessionDecisionSchema', () => {
    it('requires status_reason for non-approved decisions', () => {
        expect(
            SessionDecisionSchema.safeParse({ decision: 'rejected' }).success,
        ).toBe(false);
        expect(
            SessionDecisionSchema.safeParse({
                decision: 'rejected',
                status_reason: 'Jadwal bentrok',
            }).success,
        ).toBe(true);
    });

    it('requires rescheduled_at for rescheduled decisions', () => {
        expect(
            SessionDecisionSchema.safeParse({
                decision: 'rescheduled',
                status_reason: 'Dosen berhalangan',
            }).success,
        ).toBe(false);
        expect(
            SessionDecisionSchema.safeParse({
                decision: 'rescheduled',
                status_reason: 'Dosen berhalangan',
                rescheduled_at: '2026-12-30T09:00:00+07:00',
            }).success,
        ).toBe(true);
    });

    it('does not require optional fields for approved decisions', () => {
        expect(
            SessionDecisionSchema.safeParse({ decision: 'approved' }).success,
        ).toBe(true);
    });
});

describe('AvailabilityUpdateSchema', () => {
    const rule = {
        day_of_week: 1,
        start_time: '09:00',
        end_time: '12:00',
        max_quota: 5,
        default_mode: 'online' as const,
        default_location: null,
        is_active: true,
    };

    it('accepts valid availability rules including optional id', () => {
        expect(
            AvailabilityUpdateSchema.safeParse({
                availabilities: [
                    {
                        ...rule,
                        id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
                    },
                ],
            }).success,
        ).toBe(true);
    });

    it('rejects end_time before start_time', () => {
        expect(
            AvailabilityUpdateSchema.safeParse({
                availabilities: [{ ...rule, end_time: '08:00' }],
            }).success,
        ).toBe(false);
    });

    it('rejects overlapping active windows on the same day', () => {
        expect(
            AvailabilityUpdateSchema.safeParse({
                availabilities: [
                    rule,
                    {
                        ...rule,
                        start_time: '11:00',
                        end_time: '14:00',
                    },
                ],
            }).success,
        ).toBe(false);
    });

    it('allows overlapping windows when one is inactive', () => {
        expect(
            AvailabilityUpdateSchema.safeParse({
                availabilities: [
                    rule,
                    {
                        ...rule,
                        start_time: '11:00',
                        end_time: '14:00',
                        is_active: false,
                    },
                ],
            }).success,
        ).toBe(true);
    });

    it('caps the number of rules at 50', () => {
        expect(
            AvailabilityUpdateSchema.safeParse({
                availabilities: Array.from({ length: 51 }, () => ({ ...rule })),
            }).success,
        ).toBe(false);
    });
});

describe('Note verification schemas', () => {
    it('requires feedback for revision_needed in single and batch verification', () => {
        expect(
            NoteVerificationSchema.safeParse({
                decision: 'revision_needed',
            }).success,
        ).toBe(false);
        expect(
            NoteVerificationSchema.safeParse({
                decision: 'revision_needed',
                lecturer_feedback: 'Tambahkan referensi',
            }).success,
        ).toBe(true);

        expect(
            NoteBatchVerificationSchema.safeParse({
                note_ids: [noteId],
                decision: 'revision_needed',
            }).success,
        ).toBe(false);
        expect(
            NoteBatchVerificationSchema.safeParse({
                note_ids: [noteId],
                decision: 'revision_needed',
                lecturer_feedback: 'Tambahkan referensi',
            }).success,
        ).toBe(true);
    });

    it('rejects duplicate note ids in batch verification', () => {
        expect(
            NoteBatchVerificationSchema.safeParse({
                note_ids: [noteId, noteId],
                decision: 'verified',
            }).success,
        ).toBe(false);
        expect(
            NoteBatchVerificationSchema.safeParse({
                note_ids: [noteId, otherNoteId],
                decision: 'verified',
            }).success,
        ).toBe(true);
    });
});

describe('Document schemas', () => {
    const pdf = new File(['%PDF-1.4 mock'], 'proposal.pdf', {
        type: 'application/pdf',
    });

    const docx = new File(['zip'], 'proposal.docx', {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });
    const withSize = (file: File, size: number) => {
        Object.defineProperty(file, 'size', { value: size });
        return file;
    };

    it('accepts a PDF upload and rejects non-PDF files', () => {
        expect(
            DocumentUploadSchema.safeParse({
                supervision_id: supervisionId,
                stage: 'proposal',
                title: 'Proposal Skripsi',
                file: pdf,
            }).success,
        ).toBe(true);
        expect(
            DocumentUploadSchema.safeParse({
                supervision_id: supervisionId,
                stage: 'proposal',
                title: 'Proposal Skripsi',
                file: new File(['text'], 'proposal.txt', {
                    type: 'text/plain',
                }),
            }).success,
        ).toBe(false);
    });

    it('accepts DOCX uploads up to 25 MB', () => {
        expect(
            DocumentUploadSchema.safeParse({
                supervision_id: supervisionId,
                stage: 'proposal',
                title: 'Proposal Skripsi',
                file: docx,
            }).success,
        ).toBe(true);
        expect(
            DocumentUploadSchema.safeParse({
                supervision_id: supervisionId,
                stage: 'proposal',
                title: 'Proposal Skripsi',
                file: withSize(
                    new File(['%PDF'], 'besar.pdf', {
                        type: 'application/pdf',
                    }),
                    25 * 1024 * 1024 + 1,
                ),
            }).success,
        ).toBe(false);
    });

    it('restricts annotated files to PDF up to 15 MB', () => {
        expect(
            DocumentReviewSchema.safeParse({
                decision: 'approved',
                annotated_file: pdf,
            }).success,
        ).toBe(true);
        expect(
            DocumentReviewSchema.safeParse({
                decision: 'approved',
                annotated_file: docx,
            }).success,
        ).toBe(false);
        expect(
            DocumentReviewSchema.safeParse({
                decision: 'approved',
                annotated_file: withSize(
                    new File(['%PDF'], 'revisi.pdf', {
                        type: 'application/pdf',
                    }),
                    15 * 1024 * 1024 + 1,
                ),
            }).success,
        ).toBe(false);
    });

    it('requires reviewer_note for revision_needed', () => {
        expect(
            DocumentReviewSchema.safeParse({
                decision: 'revision_needed',
            }).success,
        ).toBe(false);
        expect(
            DocumentReviewSchema.safeParse({
                decision: 'revision_needed',
                reviewer_note: 'Perbaiki metodologi',
            }).success,
        ).toBe(true);
    });
});

describe('Query schemas', () => {
    it('applies default pagination and validates date ranges', () => {
        const parsed = StudentSessionListQuerySchema.parse({});
        expect(parsed.page).toBe(1);
        expect(parsed.per_page).toBe(20);
        expect(
            StudentSessionListQuerySchema.safeParse({
                date_from: '2026-12-30',
                date_to: '2026-12-20',
            }).success,
        ).toBe(false);
    });

    it('requires supervision_id and valid date for availability query', () => {
        expect(
            StudentAvailabilityQuerySchema.safeParse({
                supervision_id: supervisionId,
                date: '2026-12-28',
            }).success,
        ).toBe(true);
        expect(
            StudentAvailabilityQuerySchema.safeParse({
                supervision_id: 'not-a-uuid',
                date: '28-12-2026',
            }).success,
        ).toBe(false);
    });
});
