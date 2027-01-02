import { z } from 'zod';
import {
    ANNOTATED_PDF_UPLOAD_CONFIG,
    AVAILABILITY_LIMITS,
    FILE_UPLOAD_CONFIG,
    NOTE_LIMITS,
    PAGINATION_DEFAULTS,
    SESSION_DURATION_LIMITS,
} from '@/shared/constants/api';
import {
    DOCUMENT_REVIEW_DECISIONS,
    DOCUMENT_REVIEW_STATUSES,
    DOCUMENT_STAGES,
    EXPORT_FORMATS,
    GUIDANCE_MODES,
    GUIDANCE_SESSION_DECISIONS,
    GUIDANCE_SESSION_STATUSES,
    NOTE_ACTIONS,
    NOTE_STATUSES,
    PORTAL_ROLES,
    VERIFICATION_DECISIONS,
} from '@/shared/constants/enums';

export const idSchema = z.string().uuid('Format ID tidak valid');
export const emailSchema = z.string().email('Format email tidak valid');
export const urlSchema = z.string().url('Format URL tidak valid');

const dateSchema = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD');
const timeSchema = z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format waktu harus HH:mm');
const dateTimeSchema = z
    .string()
    .datetime({ offset: true })
    .refine(
        (value) => !Number.isNaN(Date.parse(value)),
        'Format waktu harus ISO 8601 dengan zona waktu',
    );

const isBlank = (value: string | null | undefined): boolean =>
    value === null || value === undefined || value.trim() === '';

export const MobileLoginSchema = z
    .object({
        identity_number: z.string().min(1).max(191),
        password: z.string().min(1),
        device_name: z.string().min(1).max(120),
        fcm_token: z.string().max(2048).nullable().optional(),
    })
    .strict();

export type MobileLoginFormData = z.infer<typeof MobileLoginSchema>;

export const SpaLoginSchema = z
    .object({
        identity_number: z.string().min(1).max(191),
        password: z.string().min(1),
        remember: z.boolean().optional().default(false),
    })
    .strict();

export type SpaLoginFormData = z.infer<typeof SpaLoginSchema>;

export const UserProfileSchema = z
    .object({
        id: idSchema,
        name: z.string().min(1),
        role: z.enum(PORTAL_ROLES),
        avatar_url: urlSchema.nullable().optional(),
        identity_number: z.string().min(1),
        email: emailSchema,
        department: z.string().nullable(),
        is_active: z.boolean(),
        password_changed_at: dateTimeSchema.nullable().optional(),
    })
    .strict();

export const PaginationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.PAGE),
    per_page: z.coerce
        .number()
        .int()
        .min(1)
        .max(PAGINATION_DEFAULTS.MAX_PER_PAGE)
        .default(PAGINATION_DEFAULTS.PER_PAGE),
});

export const StudentAvailabilityQuerySchema = z
    .object({
        supervision_id: idSchema,
        date: dateSchema,
    })
    .strict();

export type StudentAvailabilityQueryFormData = z.infer<
    typeof StudentAvailabilityQuerySchema
>;

export const StudentSessionListQuerySchema = PaginationQuerySchema.extend({
    status: z.array(z.enum(GUIDANCE_SESSION_STATUSES)).optional(),
    supervision_id: idSchema.optional(),
    date_from: dateSchema.optional(),
    date_to: dateSchema.optional(),
}).superRefine((value, context) => {
    if (
        value.date_from !== undefined &&
        value.date_to !== undefined &&
        value.date_from > value.date_to
    ) {
        context.addIssue({
            code: 'custom',
            path: ['date_to'],
            message: 'date_to harus sama atau setelah date_from',
        });
    }
});

export type StudentSessionListQueryFormData = z.infer<
    typeof StudentSessionListQuerySchema
>;

export const SessionCreateSchema = z
    .object({
        supervision_id: idSchema,
        topic: z.string().min(1).max(255),
        agenda_notes: z.string().max(10000).nullable().optional(),
        scheduled_at: dateTimeSchema,
        duration_minutes: z
            .number()
            .int()
            .min(SESSION_DURATION_LIMITS.MIN)
            .max(SESSION_DURATION_LIMITS.MAX),
        mode: z.enum(GUIDANCE_MODES),
        location_or_url: z.string().min(1).max(500),
    })
    .strict();

export type SessionCreateFormData = z.infer<typeof SessionCreateSchema>;

export const SessionCancelSchema = z
    .object({
        reason: z.string().max(1000).nullable().optional(),
    })
    .strict();

export type SessionCancelFormData = z.infer<typeof SessionCancelSchema>;

export const StudentNoteSchema = z
    .object({
        discussion_summary: z
            .string()
            .min(1)
            .max(NOTE_LIMITS.MAX_CONTENT_LENGTH),
        next_action_plan: z.string().min(1).max(NOTE_LIMITS.MAX_CONTENT_LENGTH),
        action: z.enum(NOTE_ACTIONS),
    })
    .strict();

export type StudentNoteFormData = z.infer<typeof StudentNoteSchema>;

export const AvailabilityRuleInputSchema = z
    .object({
        id: idSchema.optional(),
        day_of_week: z
            .number()
            .int()
            .min(AVAILABILITY_LIMITS.MIN_DAY_OF_WEEK)
            .max(AVAILABILITY_LIMITS.MAX_DAY_OF_WEEK),
        start_time: timeSchema,
        end_time: timeSchema,
        max_quota: z.number().int().min(AVAILABILITY_LIMITS.MIN_QUOTA),
        default_mode: z.enum(GUIDANCE_MODES),
        default_location: z.string().max(255).nullable().optional(),
        is_active: z.boolean().optional().default(true),
    })
    .strict()
    .refine((value) => value.end_time > value.start_time, {
        path: ['end_time'],
        message: 'end_time harus setelah start_time',
    });

export const AvailabilityUpdateSchema = z
    .object({
        availabilities: z
            .array(AvailabilityRuleInputSchema)
            .max(AVAILABILITY_LIMITS.MAX_RULES),
    })
    .strict()
    .superRefine((value, context) => {
        const activeRulesByDay = new Map<
            number,
            Array<{ index: number; start_time: string; end_time: string }>
        >();

        value.availabilities.forEach((rule, index) => {
            if (!rule.is_active) {
                return;
            }

            const dayRules = activeRulesByDay.get(rule.day_of_week) ?? [];
            dayRules.push({
                index,
                start_time: rule.start_time,
                end_time: rule.end_time,
            });
            activeRulesByDay.set(rule.day_of_week, dayRules);
        });

        activeRulesByDay.forEach((rules) => {
            const sorted = [...rules].sort((a, b) =>
                a.start_time.localeCompare(b.start_time),
            );

            for (let i = 1; i < sorted.length; i += 1) {
                const previous = sorted[i - 1];
                const current = sorted[i];

                if (!previous || !current) {
                    continue;
                }

                if (current.start_time < previous.end_time) {
                    context.addIssue({
                        code: 'custom',
                        path: ['availabilities', current.index, 'start_time'],
                        message:
                            'Jadwal aktif pada hari yang sama tidak boleh saling tumpang tindih',
                    });
                }
            }
        });
    });

export type AvailabilityUpdateFormData = z.infer<
    typeof AvailabilityUpdateSchema
>;

export const SessionDecisionSchema = z
    .object({
        decision: z.enum(GUIDANCE_SESSION_DECISIONS),
        status_reason: z.string().max(1000).nullable().optional(),
        rescheduled_at: dateTimeSchema.nullable().optional(),
        duration_minutes: z
            .number()
            .int()
            .min(SESSION_DURATION_LIMITS.MIN)
            .max(SESSION_DURATION_LIMITS.MAX)
            .optional(),
        mode: z.enum(GUIDANCE_MODES).optional(),
        location_or_url: z.string().max(500).optional(),
    })
    .strict()
    .superRefine((value, context) => {
        if (value.decision !== 'approved' && isBlank(value.status_reason)) {
            context.addIssue({
                code: 'custom',
                path: ['status_reason'],
                message: 'Alasan wajib diisi untuk keputusan ini',
            });
        }

        if (value.decision === 'rescheduled' && isBlank(value.rescheduled_at)) {
            context.addIssue({
                code: 'custom',
                path: ['rescheduled_at'],
                message: 'Waktu penjadwalan ulang wajib diisi',
            });
        }
    });

export type SessionDecisionFormData = z.infer<typeof SessionDecisionSchema>;

export const NoteVerificationSchema = z
    .object({
        decision: z.enum(VERIFICATION_DECISIONS),
        lecturer_feedback: z
            .string()
            .max(NOTE_LIMITS.MAX_FEEDBACK_LENGTH)
            .nullable()
            .optional(),
    })
    .strict()
    .superRefine((value, context) => {
        if (
            value.decision === 'revision_needed' &&
            isBlank(value.lecturer_feedback)
        ) {
            context.addIssue({
                code: 'custom',
                path: ['lecturer_feedback'],
                message: 'Umpan balik wajib diisi saat meminta revisi',
            });
        }
    });

export type NoteVerificationFormData = z.infer<typeof NoteVerificationSchema>;

export const NoteBatchVerificationSchema = z
    .object({
        note_ids: z
            .array(idSchema)
            .min(1)
            .max(NOTE_LIMITS.MAX_BATCH_SIZE)
            .refine(
                (ids) => new Set(ids).size === ids.length,
                'ID catatan tidak boleh duplikat',
            ),
        decision: z.enum(VERIFICATION_DECISIONS),
        lecturer_feedback: z
            .string()
            .max(NOTE_LIMITS.MAX_FEEDBACK_LENGTH)
            .nullable()
            .optional(),
    })
    .strict()
    .superRefine((value, context) => {
        if (
            value.decision === 'revision_needed' &&
            isBlank(value.lecturer_feedback)
        ) {
            context.addIssue({
                code: 'custom',
                path: ['lecturer_feedback'],
                message: 'Umpan balik wajib diisi saat meminta revisi',
            });
        }
    });

export type NoteBatchVerificationFormData = z.infer<
    typeof NoteBatchVerificationSchema
>;

const DOCUMENT_MIME_BY_EXTENSION: Record<string, readonly string[]> = {
    pdf: ['application/pdf'],
    docx: [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
    ],
};

const uploadFileSchema = z
    .instanceof(File, { message: 'File wajib dipilih' })
    .refine(
        (file) => file.size <= FILE_UPLOAD_CONFIG.MAX_FILE_SIZE,
        `Ukuran file maksimal ${FILE_UPLOAD_CONFIG.MAX_FILE_SIZE_MB}MB`,
    )
    .refine((file) => {
        const extension = file.name.split('.').pop()?.toLowerCase() ?? '';

        if (
            !(
                FILE_UPLOAD_CONFIG.ALLOWED_EXTENSIONS as readonly string[]
            ).includes(extension)
        ) {
            return false;
        }

        return (
            file.type === '' ||
            (DOCUMENT_MIME_BY_EXTENSION[extension] ?? []).includes(file.type)
        );
    }, 'Tipe file harus PDF atau DOCX');

const annotatedPdfSchema = z
    .instanceof(File, { message: 'File wajib dipilih' })
    .refine(
        (file) => file.size <= ANNOTATED_PDF_UPLOAD_CONFIG.MAX_FILE_SIZE,
        `Ukuran file maksimal ${ANNOTATED_PDF_UPLOAD_CONFIG.MAX_FILE_SIZE_MB}MB`,
    )
    .refine(
        (file) =>
            (
                ANNOTATED_PDF_UPLOAD_CONFIG.ALLOWED_MIME_TYPES as readonly string[]
            ).includes(file.type),
        'Tipe file harus PDF',
    );

export const DocumentUploadSchema = z
    .object({
        supervision_id: idSchema,
        stage: z.enum(DOCUMENT_STAGES),
        title: z.string().min(1).max(255),
        uploader_note: z.string().max(5000).nullable().optional(),
        file: uploadFileSchema,
    })
    .strict();

export type DocumentUploadFormData = z.infer<typeof DocumentUploadSchema>;

export const DocumentReviewSchema = z
    .object({
        decision: z.enum(DOCUMENT_REVIEW_DECISIONS),
        reviewer_note: z.string().max(5000).nullable().optional(),
        annotated_file: annotatedPdfSchema.nullable().optional(),
    })
    .strict()
    .superRefine((value, context) => {
        if (
            value.decision === 'revision_needed' &&
            isBlank(value.reviewer_note)
        ) {
            context.addIssue({
                code: 'custom',
                path: ['reviewer_note'],
                message: 'Catatan review wajib diisi saat meminta revisi',
            });
        }
    });

export type DocumentReviewFormData = z.infer<typeof DocumentReviewSchema>;

export const StudentDocumentListQuerySchema = PaginationQuerySchema.extend({
    stage: z.enum(DOCUMENT_STAGES).optional(),
    review_status: z.enum(DOCUMENT_REVIEW_STATUSES).optional(),
    supervision_id: idSchema.optional(),
}).strict();

export type StudentDocumentListQueryFormData = z.infer<
    typeof StudentDocumentListQuerySchema
>;

export const LecturerDocumentListQuerySchema = PaginationQuerySchema.extend({
    review_status: z.enum(DOCUMENT_REVIEW_STATUSES).optional(),
    stage: z.enum(DOCUMENT_STAGES).optional(),
    student_id: idSchema.optional(),
}).strict();

export type LecturerDocumentListQueryFormData = z.infer<
    typeof LecturerDocumentListQuerySchema
>;

export const LecturerLogbookQuerySchema = z
    .object({
        verification_status: z.enum(NOTE_STATUSES).optional(),
    })
    .strict();

export type LecturerLogbookQueryFormData = z.infer<
    typeof LecturerLogbookQuerySchema
>;

export const LogbookExportQuerySchema = z
    .object({
        format: z.enum(EXPORT_FORMATS).optional().default('pdf'),
    })
    .strict();

export type LogbookExportQueryFormData = z.infer<
    typeof LogbookExportQuerySchema
>;
