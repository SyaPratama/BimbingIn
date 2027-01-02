import type {
    AvailabilityRule,
    AvailabilitySlot,
    DocumentSummary,
    ExportData,
    GuidanceNote,
    LecturerDashboard,
    LecturerStudentsData,
    LogbookEntry,
    PortalNotification,
    SessionCard,
    SessionDetail,
    StudentDashboard,
    SupervisionSummary,
    UserProfile,
    UserSummary,
} from '@/shared/types/api';

export const mockIds = {
    student: '11111111-1111-4111-8111-111111111111',
    lecturer: '22222222-2222-4222-8222-222222222222',
    secondLecturer: '33333333-3333-4333-8333-333333333333',
    supervision: '44444444-4444-4444-8444-444444444444',
    session: '55555555-5555-4555-8555-555555555555',
    pendingSession: '66666666-6666-4666-8666-666666666666',
    note: '77777777-7777-4777-8777-777777777777',
    document: '88888888-8888-4888-8888-888888888888',
    version: '99999999-9999-4999-8999-999999999999',
    otherDocument: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    otherVersion: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    slot: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    rule: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
} as const;

export const mockStudentUser: UserSummary = {
    id: mockIds.student,
    name: 'John Doe',
    role: 'mahasiswa',
    avatar_url: null,
};

export const mockLecturerUser: UserSummary = {
    id: mockIds.lecturer,
    name: 'Jane Smith',
    role: 'dosen',
    avatar_url: null,
};

export const mockSecondLecturerUser: UserSummary = {
    id: mockIds.secondLecturer,
    name: 'Budi Santoso',
    role: 'dosen',
    avatar_url: null,
};

export const mockStudentProfile: UserProfile = {
    ...mockStudentUser,
    identity_number: '123456789',
    email: 'john@example.com',
    department: 'Teknik Informatika',
    is_active: true,
    password_changed_at: '2026-01-01T00:00:00+07:00',
};

export const mockLecturerProfile: UserProfile = {
    ...mockLecturerUser,
    identity_number: '987654321',
    email: 'jane@example.com',
    department: 'Teknik Informatika',
    is_active: true,
    password_changed_at: '2026-01-01T00:00:00+07:00',
};

export const mockUsers: UserSummary[] = [
    mockStudentUser,
    mockLecturerUser,
    mockSecondLecturerUser,
];

export const mockSupervisions: SupervisionSummary[] = [
    {
        id: mockIds.supervision,
        student: mockStudentUser,
        lecturer: mockLecturerUser,
        role_type: 'pembimbing_1',
        thesis_title: 'Penerapan Kecerdasan Buatan untuk Analisis Data',
        academic_period: '2026/2027',
        status: 'active',
    },
];

export const mockNote: GuidanceNote = {
    id: mockIds.note,
    session_id: mockIds.session,
    supervision_id: mockIds.supervision,
    discussion_summary: 'Diskusi tentang timeline penelitian dan metodologi',
    next_action_plan: 'Menyusun revisi BAB I dan mengumpulkan data awal',
    lecturer_feedback: null,
    verification_status: 'submitted',
    submitted_at: '2026-12-25T11:00:00+07:00',
    verified_at: null,
};

export const mockSessionCard: SessionCard = {
    id: mockIds.session,
    supervision_id: mockIds.supervision,
    topic: 'Bimbingan BAB I',
    scheduled_at: '2026-12-28T10:00:00+07:00',
    duration_minutes: 60,
    mode: 'online',
    location_or_url: 'https://meet.example.com/bimbingan-1',
    status: 'approved',
    status_reason: null,
    status_badge: { label: 'Disetujui', variant: 'success' },
};

export const mockPendingSessionCard: SessionCard = {
    id: mockIds.pendingSession,
    supervision_id: mockIds.supervision,
    topic: 'Diskusi metodologi',
    scheduled_at: '2026-12-29T14:00:00+07:00',
    duration_minutes: 45,
    mode: 'offline',
    location_or_url: 'Ruang Dosen 101',
    status: 'pending',
    status_reason: null,
    status_badge: { label: 'Menunggu', variant: 'warning' },
};

export const mockSessions: SessionCard[] = [
    mockSessionCard,
    mockPendingSessionCard,
];

export const mockSessionDetail: SessionDetail = {
    ...mockSessionCard,
    agenda_notes: 'Membahas latar belakang, rumusan masalah, dan rencana bab 1',
    supervision: mockSupervisions[0],
    student: mockStudentUser,
    lecturer: mockLecturerUser,
    decided_at: '2026-12-25T08:00:00+07:00',
    can_cancel: true,
    cancellation_deadline: '2026-12-28T08:00:00+07:00',
    note: mockNote,
};

export const mockAvailabilities: AvailabilitySlot[] = [
    {
        id: mockIds.slot,
        supervision_id: mockIds.supervision,
        lecturer_id: mockIds.lecturer,
        date: '2026-12-28',
        starts_at: '2026-12-28T09:00:00+07:00',
        ends_at: '2026-12-28T12:00:00+07:00',
        remaining_quota: 3,
        max_quota: 5,
        mode: 'online',
        default_location: 'https://meet.example.com/jane',
    },
    {
        id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        supervision_id: mockIds.supervision,
        lecturer_id: mockIds.lecturer,
        date: '2026-12-30',
        starts_at: '2026-12-30T14:00:00+07:00',
        ends_at: '2026-12-30T17:00:00+07:00',
        remaining_quota: 4,
        max_quota: 4,
        mode: 'offline',
        default_location: 'Ruang Dosen 101',
    },
];

export const mockAvailabilityRules: AvailabilityRule[] = [
    {
        id: mockIds.rule,
        day_of_week: 1,
        start_time: '09:00',
        end_time: '12:00',
        max_quota: 5,
        default_mode: 'online',
        default_location: 'https://meet.example.com/jane',
        is_active: true,
    },
    {
        id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
        day_of_week: 3,
        start_time: '14:00',
        end_time: '17:00',
        max_quota: 4,
        default_mode: 'offline',
        default_location: 'Ruang Dosen 101',
        is_active: true,
    },
];

export const mockDocuments: DocumentSummary[] = [
    {
        id: mockIds.document,
        supervision_id: mockIds.supervision,
        title: 'Proposal Skripsi',
        stage: 'proposal',
        latest_version_number: 2,
        review_status: 'under_review',
        versions: [
            {
                id: mockIds.version,
                version_number: 2,
                original_filename: 'proposal-skripsi-v2.pdf',
                file_size_bytes: 1048576,
                uploader_note: 'Perbaikan rumusan masalah',
                reviewer_note: null,
                annotated: false,
                created_at: '2026-12-24T10:00:00+07:00',
            },
        ],
    },
    {
        id: mockIds.otherDocument,
        supervision_id: mockIds.supervision,
        title: 'BAB I - Pendahuluan',
        stage: 'bab_1',
        latest_version_number: 1,
        review_status: 'submitted',
        versions: [
            {
                id: mockIds.otherVersion,
                version_number: 1,
                original_filename: 'bab-1-pendahuluan.pdf',
                file_size_bytes: 524288,
                uploader_note: null,
                reviewer_note: null,
                annotated: false,
                created_at: '2026-12-25T09:00:00+07:00',
            },
        ],
    },
];

export const mockNotes: GuidanceNote[] = [mockNote];

export const mockLogbook: LogbookEntry[] = [
    {
        session_id: mockIds.session,
        supervision_id: mockIds.supervision,
        topic: mockSessionCard.topic,
        scheduled_at: mockSessionCard.scheduled_at,
        session_status: mockSessionCard.status,
        note: {
            id: mockNote.id,
            verification_status: mockNote.verification_status,
            discussion_summary: mockNote.discussion_summary,
            next_action_plan: mockNote.next_action_plan,
            lecturer_feedback: mockNote.lecturer_feedback ?? null,
            submitted_at: mockNote.submitted_at ?? null,
            verified_at: mockNote.verified_at ?? null,
        },
    },
];

export const mockBadges = {
    unread_notifications: 2,
    pending_schedules: 1,
    unverified_notes: 1,
    pending_documents: 1,
};

export const mockStudentDashboard: StudentDashboard = {
    has_active_supervision: true,
    empty_state: null,
    nearest_session: {
        id: mockIds.session,
        topic: mockSessionCard.topic,
        scheduled_at: mockSessionCard.scheduled_at,
        status: mockSessionCard.status,
        lecturer_name: mockLecturerUser.name,
    },
    verified_sessions_by_lecturer: [
        {
            supervision_id: mockIds.supervision,
            lecturer_name: mockLecturerUser.name,
            role_type: 'pembimbing_1',
            verified_count: 3,
        },
    ],
    latest_document: {
        id: mockIds.document,
        title: 'Proposal Skripsi',
        stage: 'proposal',
        review_status: 'under_review',
    },
    badges: mockBadges,
};

export const mockLecturerDashboard: LecturerDashboard = {
    active_students: 1,
    pending_sessions: 1,
    submitted_notes: 1,
    pending_documents: 1,
    today_agenda: [
        {
            id: mockIds.session,
            student_name: mockStudentUser.name,
            topic: mockSessionCard.topic,
            scheduled_at: mockSessionCard.scheduled_at,
            status: mockSessionCard.status,
        },
    ],
    badges: mockBadges,
};

export const mockLecturerStudents: LecturerStudentsData = {
    students: [
        {
            supervision_id: mockIds.supervision,
            student: {
                id: mockIds.student,
                name: mockStudentUser.name,
                identity_number: '123456789',
            },
            role_type: 'pembimbing_1',
            thesis_title: mockSupervisions[0].thesis_title,
            verified_sessions: 3,
            last_guidance_at: '2026-12-25T11:00:00+07:00',
            is_passive: false,
        },
    ],
    total: 1,
};

export const mockExportData: ExportData = {
    format: 'pdf',
    filename: 'logbook-bimbingan.pdf',
    download: {
        version_id: '12121212-1212-4121-8121-212121212121',
        variant: 'original',
        url: '/api/v1/lecturer/logbook/export?format=pdf',
        expires_at: '2026-12-26T12:00:00+07:00',
    },
};

export const mockNotifications: PortalNotification[] = [
    {
        id: 'notif-1111-1111-4111-8111-111111111111',
        event: 'guidance_note_submitted',
        title: 'Catatan bimbingan menunggu verifikasi',
        message: 'John Doe mengirim catatan bimbingan untuk diverifikasi.',
        resource_type: 'guidance_note',
        resource_id: mockIds.note,
        read_at: null,
        created_at: '2026-12-26T09:00:00+07:00',
    },
    {
        id: 'notif-2222-2222-4222-8222-222222222222',
        event: 'guidance_document_uploaded',
        title: 'Dokumen bimbingan baru',
        message: 'John Doe mengunggah dokumen Proposal Skripsi.',
        resource_type: 'guidance_document',
        resource_id: mockIds.document,
        read_at: null,
        created_at: '2026-12-25T15:00:00+07:00',
    },
    {
        id: 'notif-3333-3333-4333-8333-333333333333',
        event: 'guidance_session_decided',
        title: 'Status sesi bimbingan diperbarui',
        message: 'Sesi "Bimbingan BAB I" berstatus approved.',
        resource_type: 'guidance_session',
        resource_id: mockIds.session,
        read_at: '2026-12-24T12:00:00+07:00',
        created_at: '2026-12-24T10:00:00+07:00',
    },
];

export const mockDashboardStats = {
    student: {
        total_sessions: 5,
        pending_sessions: 2,
        completed_sessions: 3,
        total_documents: 4,
        documents_in_review: 1,
        next_session: {
            id: mockIds.session,
            lecturer_name: mockLecturerUser.name,
            scheduled_at: mockSessionCard.scheduled_at,
            mode: mockSessionCard.mode,
        },
    },
    lecturer: {
        total_students: 15,
        total_sessions: 20,
        pending_approvals: 3,
        completed_sessions: 17,
        pending_reviews: 5,
    },
};
