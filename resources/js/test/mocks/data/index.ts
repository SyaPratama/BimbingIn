/**
 * Mock Data
 * Sample data untuk MSW handlers dan testing
 */

export const mockUsers = [
    {
        id: 'user-1',
        identity_number: '123456789',
        name: 'John Doe',
        email: 'john@example.com',
        portal_role: 'mahasiswa',
        department: 'Teknik Informatika',
        avatar_path: null,
        is_active: true,
        email_verified_at: '2026-01-01T00:00:00Z',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
    },
    {
        id: 'user-2',
        identity_number: '987654321',
        name: 'Jane Smith',
        email: 'jane@example.com',
        portal_role: 'dosen',
        department: 'Teknik Informatika',
        avatar_path: null,
        is_active: true,
        email_verified_at: '2026-01-01T00:00:00Z',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
    },
];

export const mockSessions = [
    {
        id: 'session-1',
        lecturer_id: 'user-2',
        student_id: 'user-1',
        status: 'approved',
        decision: null,
        mode: 'virtual',
        scheduled_at: '2026-12-26T10:00:00Z',
        duration: 60,
        notes: null,
        created_at: '2026-12-25T00:00:00Z',
        updated_at: '2026-12-25T00:00:00Z',
    },
    {
        id: 'session-2',
        lecturer_id: 'user-2',
        student_id: 'user-1',
        status: 'pending',
        decision: null,
        mode: 'in_person',
        scheduled_at: '2026-12-27T14:00:00Z',
        duration: 45,
        notes: null,
        created_at: '2026-12-25T00:00:00Z',
        updated_at: '2026-12-25T00:00:00Z',
    },
];

export const mockAvailabilities = [
    {
        id: 'avail-1',
        lecturer_id: 'user-2',
        day_of_week: 1,
        start_time: '09:00',
        end_time: '12:00',
        quota: 5,
        occupancy: 2,
        created_at: '2026-12-25T00:00:00Z',
        updated_at: '2026-12-25T00:00:00Z',
    },
    {
        id: 'avail-2',
        lecturer_id: 'user-2',
        day_of_week: 3,
        start_time: '14:00',
        end_time: '17:00',
        quota: 4,
        occupancy: 1,
        created_at: '2026-12-25T00:00:00Z',
        updated_at: '2026-12-25T00:00:00Z',
    },
];

export const mockDocuments = [
    {
        id: 'doc-1',
        student_id: 'user-1',
        title: 'Proposal Skripsi',
        description: 'Proposal untuk penelitian tentang AI',
        stage: 'submitted',
        created_at: '2026-12-20T00:00:00Z',
        updated_at: '2026-12-25T00:00:00Z',
    },
    {
        id: 'doc-2',
        student_id: 'user-1',
        title: 'BAB I - Pendahuluan',
        description: 'Bab pertama dari skripsi',
        stage: 'in_review',
        created_at: '2026-12-15T00:00:00Z',
        updated_at: '2026-12-25T00:00:00Z',
    },
];

export const mockNotes = [
    {
        id: 'note-1',
        session_id: 'session-1',
        student_id: 'user-1',
        lecturer_id: 'user-2',
        content: 'Diskusi tentang timeline penelitian dan metodologi',
        created_at: '2026-12-25T00:00:00Z',
        updated_at: '2026-12-25T00:00:00Z',
    },
];

export const mockSupervisions = [
    {
        id: 'super-1',
        student_id: 'user-1',
        lecturer_id: 'user-2',
        role: 'primary',
        status: 'active',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-12-25T00:00:00Z',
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
            id: 'session-1',
            lecturer_name: 'Jane Smith',
            scheduled_at: '2026-12-26T10:00:00Z',
            mode: 'virtual',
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
