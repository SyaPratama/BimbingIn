export const PORTAL_ROLES = {
    MAHASISWA: 'mahasiswa',
    DOSEN: 'dosen',
    ADMIN: 'admin',
} as const;

export type PortalRole = (typeof PORTAL_ROLES)[keyof typeof PORTAL_ROLES];

export const AUTH_MODES = {
    MOBILE_BEARER: 'mobile_bearer',
    SPA_COOKIE: 'spa_cookie',
} as const;

export type AuthMode = (typeof AUTH_MODES)[keyof typeof AUTH_MODES];

export const GUIDANCE_SESSION_STATUSES = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    RESCHEDULED: 'rescheduled',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    EXPIRED: 'expired',
    NO_SHOW: 'no_show',
} as const;

export type GuidanceSessionStatus =
    (typeof GUIDANCE_SESSION_STATUSES)[keyof typeof GUIDANCE_SESSION_STATUSES];

export const GUIDANCE_SESSION_DECISIONS = {
    APPROVED: 'approved',
    REJECTED: 'rejected',
    RESCHEDULED: 'rescheduled',
    NO_SHOW: 'no_show',
} as const;

export type GuidanceSessionDecision =
    (typeof GUIDANCE_SESSION_DECISIONS)[keyof typeof GUIDANCE_SESSION_DECISIONS];

export const GUIDANCE_MODES = {
    ONLINE: 'online',
    OFFLINE: 'offline',
} as const;

export type GuidanceMode = (typeof GUIDANCE_MODES)[keyof typeof GUIDANCE_MODES];

export const DOCUMENT_STAGES = {
    PROPOSAL: 'proposal',
    BAB_1: 'bab_1',
    BAB_2: 'bab_2',
    BAB_3: 'bab_3',
    BAB_4: 'bab_4',
    BAB_5: 'bab_5',
    FULL_DRAFT: 'full_draft',
    REVISI_SIDANG: 'revisi_sidang',
} as const;

export type DocumentStage =
    (typeof DOCUMENT_STAGES)[keyof typeof DOCUMENT_STAGES];

export const DOCUMENT_REVIEW_STATUSES = {
    SUBMITTED: 'submitted',
    UNDER_REVIEW: 'under_review',
    REVISION_NEEDED: 'revision_needed',
    APPROVED: 'approved',
} as const;

export type DocumentReviewStatus =
    (typeof DOCUMENT_REVIEW_STATUSES)[keyof typeof DOCUMENT_REVIEW_STATUSES];

export const DOCUMENT_REVIEW_DECISIONS = {
    UNDER_REVIEW: 'under_review',
    REVISION_NEEDED: 'revision_needed',
    APPROVED: 'approved',
} as const;

export type DocumentReviewDecision =
    (typeof DOCUMENT_REVIEW_DECISIONS)[keyof typeof DOCUMENT_REVIEW_DECISIONS];

export const SUPERVISION_STATUSES = {
    ACTIVE: 'active',
    COMPLETED: 'completed',
    TERMINATED: 'terminated',
} as const;

export type SupervisionStatus =
    (typeof SUPERVISION_STATUSES)[keyof typeof SUPERVISION_STATUSES];

export const SUPERVISION_ROLES = {
    PEMBIMBING_1: 'pembimbing_1',
    PEMBIMBING_2: 'pembimbing_2',
} as const;

export type SupervisionRole =
    (typeof SUPERVISION_ROLES)[keyof typeof SUPERVISION_ROLES];

export const NOTE_STATUSES = {
    DRAFT: 'draft',
    SUBMITTED: 'submitted',
    VERIFIED: 'verified',
    REVISION_NEEDED: 'revision_needed',
} as const;

export type NoteStatus = (typeof NOTE_STATUSES)[keyof typeof NOTE_STATUSES];

export const NOTE_ACTIONS = {
    DRAFT: 'draft',
    SUBMIT: 'submit',
} as const;

export type NoteAction = (typeof NOTE_ACTIONS)[keyof typeof NOTE_ACTIONS];

export const VERIFICATION_DECISIONS = {
    VERIFIED: 'verified',
    REVISION_NEEDED: 'revision_needed',
} as const;

export type VerificationDecision =
    (typeof VERIFICATION_DECISIONS)[keyof typeof VERIFICATION_DECISIONS];

export const VERIFICATION_STATUSES = NOTE_STATUSES;

export type VerificationStatus = NoteStatus;

export const BADGE_VARIANTS = {
    NEUTRAL: 'neutral',
    INFO: 'info',
    WARNING: 'warning',
    SUCCESS: 'success',
    DANGER: 'danger',
} as const;

export type BadgeVariant = (typeof BADGE_VARIANTS)[keyof typeof BADGE_VARIANTS];

export const EXPORT_FORMATS = {
    PDF: 'pdf',
    XLSX: 'xlsx',
} as const;

export type ExportFormat = (typeof EXPORT_FORMATS)[keyof typeof EXPORT_FORMATS];

export const DOWNLOAD_VARIANTS = {
    ORIGINAL: 'original',
    ANNOTATED: 'annotated',
} as const;

export type DownloadVariant =
    (typeof DOWNLOAD_VARIANTS)[keyof typeof DOWNLOAD_VARIANTS];

export const TEAM_ROLES = {
    OWNER: 'owner',
    ADMIN: 'admin',
    MEMBER: 'member',
} as const;

export type TeamRole = (typeof TEAM_ROLES)[keyof typeof TEAM_ROLES];
