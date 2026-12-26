/**
 * Shared Enums & Constants
 * Mirror dari backend PHP enums
 */

// Portal Roles
export const PORTAL_ROLES = {
    MAHASISWA: 'mahasiswa',
    DOSEN: 'dosen',
    ADMIN: 'admin',
} as const;

export type PortalRole = (typeof PORTAL_ROLES)[keyof typeof PORTAL_ROLES];

// Guidance Session Status
export const GUIDANCE_SESSION_STATUSES = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
} as const;

export type GuidanceSessionStatus =
    (typeof GUIDANCE_SESSION_STATUSES)[keyof typeof GUIDANCE_SESSION_STATUSES];

// Guidance Session Decision
export const GUIDANCE_SESSION_DECISIONS = {
    APPROVED: 'approved',
    REJECTED: 'rejected',
    RESCHEDULED: 'rescheduled',
} as const;

export type GuidanceSessionDecision =
    (typeof GUIDANCE_SESSION_DECISIONS)[keyof typeof GUIDANCE_SESSION_DECISIONS];

// Guidance Mode
export const GUIDANCE_MODES = {
    IN_PERSON: 'in_person',
    VIRTUAL: 'virtual',
    HYBRID: 'hybrid',
} as const;

export type GuidanceMode = (typeof GUIDANCE_MODES)[keyof typeof GUIDANCE_MODES];

// Document Stage
export const DOCUMENT_STAGES = {
    DRAFT: 'draft',
    SUBMITTED: 'submitted',
    IN_REVIEW: 'in_review',
    APPROVED: 'approved',
    REJECTED: 'rejected',
} as const;

export type DocumentStage =
    (typeof DOCUMENT_STAGES)[keyof typeof DOCUMENT_STAGES];

// Document Review Status
export const DOCUMENT_REVIEW_STATUSES = {
    PENDING: 'pending',
    APPROVED: 'approved',
    NEEDS_REVISION: 'needs_revision',
    REJECTED: 'rejected',
} as const;

export type DocumentReviewStatus =
    (typeof DOCUMENT_REVIEW_STATUSES)[keyof typeof DOCUMENT_REVIEW_STATUSES];

// Supervision Status
export const SUPERVISION_STATUSES = {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    COMPLETED: 'completed',
} as const;

export type SupervisionStatus =
    (typeof SUPERVISION_STATUSES)[keyof typeof SUPERVISION_STATUSES];

// Supervision Role
export const SUPERVISION_ROLES = {
    PRIMARY: 'primary',
    SECONDARY: 'secondary',
    CO_ADVISOR: 'co_advisor',
} as const;

export type SupervisionRole =
    (typeof SUPERVISION_ROLES)[keyof typeof SUPERVISION_ROLES];

// Team Role
export const TEAM_ROLES = {
    OWNER: 'owner',
    ADMIN: 'admin',
    MEMBER: 'member',
} as const;

export type TeamRole = (typeof TEAM_ROLES)[keyof typeof TEAM_ROLES];

// Verification Status
export const VERIFICATION_STATUSES = {
    PENDING: 'pending',
    VERIFIED: 'verified',
    REJECTED: 'rejected',
} as const;

export type VerificationStatus =
    (typeof VERIFICATION_STATUSES)[keyof typeof VERIFICATION_STATUSES];
