import type {
    DocumentReviewStatus,
    DocumentStage,
    GuidanceMode,
    GuidanceSessionStatus,
    NoteStatus,
    SupervisionRole,
    SupervisionStatus,
} from '@/shared/constants/enums';

export type StudentSupervision = {
    id: string;
    student: {
        id: string;
        name: string;
    };
    lecturer: {
        id: string;
        name: string;
    };
    role_type: SupervisionRole;
    guidance_type?: 'akademik' | 'skripsi' | 'kerja_praktik' | 'mbkm';
    minimum_sessions?: number;
    thesis_title: string;
    academic_period: string;
    status: SupervisionStatus;
};

export type StudentLecturerOption = {
    id: string;
    name: string;
    department: string | null;
    expertise: string | null;
    supervision_quota: number;
    active_students: number;
    remaining_quota: number;
    can_accept_application: boolean;
};

export type StudentSupervisionApplicationStatus =
    | 'submitted'
    | 'accepted'
    | 'rejected'
    | 'cancelled'
    | 'terminated';

export type StudentSupervisionApplication = {
    id: string;
    student?: {
        id: string;
        name: string;
    };
    lecturer?: {
        id: string;
        name: string;
    };
    guidance_type: 'akademik' | 'skripsi' | 'kerja_praktik' | 'mbkm';
    role_type: SupervisionRole;
    thesis_title: string | null;
    reason: string | null;
    status: StudentSupervisionApplicationStatus;
    decision_reason: string | null;
    submitted_at: string | null;
    decided_at: string | null;
    ended_at: string | null;
    supervision_id: string | null;
};

export type CreateSupervisionApplicationPayload = {
    lecturer_id: string;
    guidance_type: 'akademik' | 'skripsi' | 'kerja_praktik' | 'mbkm';
    role_type: SupervisionRole;
    thesis_title?: string | null;
    reason?: string | null;
};

export type StudentAvailability = {
    id: string;
    supervision_id: string;
    lecturer: {
        id: string;
        name: string;
    };
    day_of_week: number;
    start_time: string;
    end_time: string;
    max_quota: number;
    remaining_quota: number;
    default_mode: GuidanceMode;
    default_location: string | null;
    is_active: boolean;
};

export type StudentSession = {
    id: string;
    supervision_id: string;
    supervision: {
        id: string;
        role_type: SupervisionRole;
        student: {
            id: string;
            name: string;
        };
        lecturer: {
            id: string;
            name: string;
        };
    };
    topic: string;
    agenda_notes: string | null;
    scheduled_at: string;
    duration_minutes: number;
    mode: GuidanceMode;
    location_or_url: string | null;
    status: GuidanceSessionStatus;
    status_reason?: string | null;
    decided_at?: string | null;
    status_badge: {
        label: string;
        variant: string;
    };
};

export type StudentGuidanceNote = {
    id: string;
    verification_status: NoteStatus;
    discussion_summary: string;
    next_action_plan: string;
    lecturer_feedback: string | null;
    submitted_at?: string | null;
    verified_at?: string | null;
};

export type StudentLogbookEntry = {
    session_id: string;
    supervision_id: string;
    topic: string;
    scheduled_at: string;
    session_status: GuidanceSessionStatus;
    note: StudentGuidanceNote | null;
};

export type CreateSessionPayload = {
    supervision_id: string;
    topic: string;
    agenda_notes?: string | null;
    scheduled_at: string;
    duration_minutes: number;
    mode: GuidanceMode;
    location_or_url: string;
};

export type SaveNotePayload = {
    discussion_summary: string;
    next_action_plan: string;
    action: 'draft' | 'submit';
};

export type StudentDocumentVersion = {
    id: string;
    version_number: number;
    original_filename: string;
    file_size_bytes: number;
    sha256_hash: string;
    uploader_note: string | null;
    reviewer_note: string | null;
    annotated: boolean;
    created_at: string | null;
};

export type StudentDocument = {
    id: string;
    supervision_id: string;
    title: string;
    stage: DocumentStage;
    latest_version_number: number;
    review_status: DocumentReviewStatus;
    versions?: StudentDocumentVersion[];
};

export type UploadStudentDocumentPayload = {
    supervision_id: string;
    stage: DocumentStage;
    title: string;
    uploader_note?: string | null;
    file: File;
};
