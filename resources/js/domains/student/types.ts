import type {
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
    thesis_title: string;
    academic_period: string;
    status: SupervisionStatus;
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
