import type {
    AuthMode,
    BadgeVariant,
    DocumentReviewDecision,
    DocumentReviewStatus,
    DocumentStage,
    DownloadVariant,
    ExportFormat,
    GuidanceMode,
    GuidanceSessionDecision,
    GuidanceSessionStatus,
    NoteAction,
    NoteStatus,
    PortalRole,
    SupervisionRole,
    SupervisionStatus,
    VerificationDecision,
} from '@/shared/constants/enums';
import type { ApiResponse, BadgeCounts, PaginationParams } from './http';

export type StatusBadge = {
    label: string;
    variant: BadgeVariant;
};

export type UserSummary = {
    id: string;
    name: string;
    role: PortalRole;
    avatar_url?: string | null;
};

export type UserProfile = UserSummary & {
    identity_number: string;
    email: string;
    department: string | null;
    is_active: boolean;
    password_changed_at?: string | null;
};

export type SupervisionSummary = {
    id: string;
    student: UserSummary;
    lecturer: UserSummary;
    role_type: SupervisionRole;
    thesis_title: string;
    academic_period: string;
    status: SupervisionStatus;
};

export type SessionCard = {
    id: string;
    supervision_id: string;
    topic: string;
    scheduled_at: string;
    duration_minutes: number;
    mode: GuidanceMode;
    location_or_url: string | null;
    status: GuidanceSessionStatus;
    status_reason?: string | null;
    status_badge: StatusBadge;
};

export type GuidanceNote = {
    id: string;
    session_id: string;
    supervision_id: string;
    discussion_summary: string;
    next_action_plan: string;
    lecturer_feedback?: string | null;
    verification_status: NoteStatus;
    submitted_at?: string | null;
    verified_at?: string | null;
};

export type SessionDetail = SessionCard & {
    agenda_notes: string | null;
    supervision: SupervisionSummary;
    student: UserSummary;
    lecturer: UserSummary;
    decided_at?: string | null;
    can_cancel: boolean;
    cancellation_deadline?: string | null;
    note: GuidanceNote | null;
};

export type AvailabilitySlot = {
    id: string;
    supervision_id: string;
    lecturer_id: string;
    date: string;
    starts_at: string;
    ends_at: string;
    remaining_quota: number;
    max_quota?: number;
    mode: GuidanceMode;
    default_location?: string | null;
};

export type AvailabilityRule = {
    id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    max_quota: number;
    default_mode: GuidanceMode;
    default_location?: string | null;
    is_active: boolean;
};

export type LogbookEntry = {
    session_id: string;
    supervision_id: string;
    topic: string;
    scheduled_at: string;
    session_status: GuidanceSessionStatus;
    note: {
        id: string;
        verification_status: NoteStatus;
        discussion_summary: string;
        next_action_plan: string;
        lecturer_feedback: string | null;
        submitted_at?: string | null;
        verified_at?: string | null;
    } | null;
};

export type DownloadLink = {
    version_id: string;
    variant: DownloadVariant;
    url: string;
    expires_at: string;
};

export type DocumentVersion = {
    id: string;
    version_number: number;
    original_filename: string;
    file_size_bytes: number;
    uploader_note: string | null;
    reviewer_note: string | null;
    annotated: boolean;
    created_at: string | null;
};

export type DocumentSummary = {
    id: string;
    supervision_id: string;
    title: string;
    stage: DocumentStage;
    latest_version_number: number;
    review_status: DocumentReviewStatus;
    versions?: DocumentVersion[];
};

export type NearestSession = {
    id: string;
    topic: string;
    scheduled_at: string;
    status: GuidanceSessionStatus;
    lecturer_name: string;
};

export type VerifiedSessionsByLecturer = {
    supervision_id: string;
    lecturer_name: string;
    role_type: SupervisionRole;
    verified_count: number;
    minimum_sessions?: number;
    defense_eligible?: boolean;
};

export type LatestDocument = {
    id: string;
    title: string;
    stage: DocumentStage;
    review_status: DocumentReviewStatus;
};

export type StudentDashboard = {
    has_active_supervision: boolean;
    empty_state: 'NO_SUPERVISOR_ASSIGNED' | null;
    nearest_session: NearestSession | null;
    verified_sessions_by_lecturer: VerifiedSessionsByLecturer[];
    latest_document: LatestDocument | null;
    badges: BadgeCounts;
};

export type AgendaEntry = {
    id: string;
    student_name: string;
    topic: string;
    scheduled_at: string;
    status: GuidanceSessionStatus;
};

export type LecturerDashboard = {
    active_students: number;
    pending_sessions: number;
    submitted_notes: number;
    pending_documents: number;
    today_agenda: AgendaEntry[];
    badges: BadgeCounts;
};

export type LecturerSupervisionApplication = {
    id: string;
    student: {
        id: string;
        name: string;
    };
    guidance_type: string;
    role_type: SupervisionRole;
    thesis_title: string | null;
    reason: string | null;
    status: 'submitted' | 'accepted' | 'rejected' | 'cancelled' | 'terminated';
    decision_reason?: string | null;
    submitted_at: string | null;
    decided_at?: string | null;
    ended_at?: string | null;
    supervision_id?: string | null;
};

export type LecturerApplicationDecisionRequest = {
    decision: 'accepted' | 'rejected';
    decision_reason?: string;
};

export type EndLecturerSupervisionRequest = {
    reason: string;
};

export type LecturerStudent = {
    supervision_id: string;
    student: {
        id: string | null;
        name: string;
        identity_number: string | null;
    };
    role_type: SupervisionRole;
    thesis_title: string;
    verified_sessions: number;
    minimum_sessions?: number;
    defense_eligible?: boolean;
    last_guidance_at: string | null;
    is_passive: boolean;
};

export type LecturerProfileData = {
    id: string;
    name: string;
    department: string | null;
    expertise: string | null;
    supervision_quota: number;
    minimum_sessions: number;
};

export type UpdateLecturerProfileRequest = {
    expertise?: string | null;
    supervision_quota?: number;
    minimum_sessions?: number;
};

export type AvailabilityException = {
    id: string;
    exception_date: string;
    reason: string | null;
};

export type AvailabilityExceptionsData = {
    exceptions: AvailabilityException[];
};

export type CreateAvailabilityExceptionRequest = {
    exception_date: string;
    reason?: string | null;
};

export type LecturerStudentsData = {
    students: LecturerStudent[];
    total: number;
};

export type ExportData = {
    format: ExportFormat;
    filename: string;
    download: DownloadLink;
};

export type BatchVerifyResult = {
    requested: number;
    verified: number;
    revision_needed: number;
    skipped: number;
    skipped_note_ids?: string[];
};

export type TemporaryDownloadData = {
    url: string;
    expires_in_minutes: number;
};

export type LoginData = {
    user: UserProfile;
    auth_mode: AuthMode;
    access_token: string | null;
    token_type: 'Bearer' | null;
    expires_at?: string | null;
};

export type LogoutData = {
    revoked_device_count: number;
};

export type MobileLoginRequest = {
    identity_number: string;
    password: string;
    device_name: string;
    fcm_token?: string | null;
};

export type SpaLoginRequest = {
    identity_number: string;
    password: string;
    remember?: boolean;
};

export type AvailabilityRuleInput = {
    id?: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    max_quota: number;
    default_mode: GuidanceMode;
    default_location?: string | null;
    is_active?: boolean;
};

export type AvailabilityUpdateRequest = {
    availabilities: AvailabilityRuleInput[];
};

export type SessionCreateRequest = {
    supervision_id: string;
    topic: string;
    agenda_notes?: string | null;
    scheduled_at: string;
    duration_minutes: number;
    mode: GuidanceMode;
    location_or_url: string;
};

export type SessionCancelRequest = {
    reason?: string | null;
};

export type SessionDecisionRequest = {
    decision: GuidanceSessionDecision;
    status_reason?: string | null;
    rescheduled_at?: string | null;
    duration_minutes?: number;
    mode?: GuidanceMode;
    location_or_url?: string;
};

export type NoteWriteRequest = {
    discussion_summary: string;
    next_action_plan: string;
    action: NoteAction;
};

export type NoteVerifyRequest = {
    decision: VerificationDecision;
    lecturer_feedback?: string | null;
};

export type BatchVerifyRequest = {
    note_ids: string[];
    decision: VerificationDecision;
    lecturer_feedback?: string | null;
};

export type DocumentUploadRequest = {
    supervision_id: string;
    stage: DocumentStage;
    title: string;
    uploader_note?: string | null;
    file: File;
};

export type DocumentReviewRequest = {
    decision: DocumentReviewDecision;
    reviewer_note?: string | null;
    annotated_file?: File | null;
};

export type StudentAvailabilityQuery = {
    supervision_id: string;
    date: string;
};

export type StudentSessionListQuery = PaginationParams & {
    status?: GuidanceSessionStatus[];
    supervision_id?: string;
    date_from?: string;
    date_to?: string;
};

export type StudentDocumentListQuery = PaginationParams & {
    stage?: DocumentStage;
    review_status?: DocumentReviewStatus;
    supervision_id?: string;
};

export type LecturerDocumentListQuery = PaginationParams & {
    review_status?: DocumentReviewStatus;
    stage?: DocumentStage;
    student_id?: string;
};

export type LecturerLogbookQuery = {
    verification_status?: NoteStatus;
};

export type LogbookExportQuery = {
    format?: ExportFormat;
};

export type LoginResponse = ApiResponse<LoginData>;
export type LogoutResponse = ApiResponse<LogoutData>;
export type StudentDashboardResponse = ApiResponse<StudentDashboard>;
export type LecturerDashboardResponse = ApiResponse<LecturerDashboard>;
export type LecturerSupervisionApplicationsResponse = ApiResponse<
    LecturerSupervisionApplication[]
>;
export type LecturerSupervisionApplicationResponse =
    ApiResponse<LecturerSupervisionApplication>;
export type AvailabilityListResponse = ApiResponse<AvailabilitySlot[]>;
export type AvailabilityUpdateResponse = ApiResponse<AvailabilityRule[]>;
export type SessionListResponse = ApiResponse<SessionCard[]>;
export type SessionResponse = ApiResponse<SessionDetail>;
export type NoteResponse = ApiResponse<GuidanceNote>;
export type LogbookResponse = ApiResponse<LogbookEntry[]>;
export type DocumentListResponse = ApiResponse<DocumentSummary[]>;
export type DocumentResponse = ApiResponse<DocumentSummary>;
export type DownloadResponse = ApiResponse<TemporaryDownloadData>;
export type LecturerStudentsResponse = ApiResponse<LecturerStudentsData>;
export type ExportResponse = ApiResponse<ExportData>;
export type LogbookExportFile = Blob;
export type BatchVerifyResponse = ApiResponse<BatchVerifyResult>;
export type SupervisionListResponse = ApiResponse<SupervisionSummary[]>;

export type PortalNotification = {
    id: string;
    event: string | null;
    title: string | null;
    message: string | null;
    resource_type: string | null;
    resource_id: string | null;
    read_at: string | null;
    created_at: string | null;
};

export type NotificationsData = {
    notifications: PortalNotification[];
};

export type NotificationsQuery = {
    page?: number;
    per_page?: number;
};

export type LecturerProfileResponse = ApiResponse<LecturerProfileData>;
export type AvailabilityExceptionListResponse =
    ApiResponse<AvailabilityExceptionsData>;
export type AvailabilityExceptionResponse = ApiResponse<AvailabilityException>;
export type SupervisionResponse = ApiResponse<SupervisionSummary>;
export type NotificationsResponse = ApiResponse<NotificationsData>;
