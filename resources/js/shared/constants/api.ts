/**
 * API Endpoints Constants
 * Centralized API route definitions
 */

export const API_ENDPOINTS = {
    // Authentication
    AUTH: {
        SPA_LOGIN: '/api/v1/auth/spa/login',
        MOBILE_LOGIN: '/api/v1/auth/mobile/login',
        LOGOUT: '/api/v1/auth/logout',
    },

    // Student Endpoints
    STUDENT: {
        DASHBOARD: '/api/v1/student/dashboard',
        SUPERVISIONS: '/api/v1/student/supervisions',
        AVAILABILITIES: '/api/v1/student/availabilities',
        SESSIONS: '/api/v1/student/sessions',
        SESSION_DETAILS: '/api/v1/student/sessions/:id',
        SESSION_CANCEL: '/api/v1/student/sessions/:id/cancel',
        SESSION_NOTES: '/api/v1/student/sessions/:id/notes',
        LOGBOOK: '/api/v1/student/logbook',
        DOCUMENTS: '/api/v1/student/documents',
        DOCUMENT_DETAILS: '/api/v1/student/documents/:id',
    },

    // Lecturer Endpoints
    LECTURER: {
        DASHBOARD: '/api/v1/lecturer/dashboard',
        SUPERVISIONS: '/api/v1/lecturer/supervisions',
        STUDENTS: '/api/v1/lecturer/students',
        AVAILABILITIES: '/api/v1/lecturer/availabilities',
        AVAILABILITIES_UPDATE: '/api/v1/lecturer/availabilities',
        SESSIONS_DECIDE: '/api/v1/lecturer/sessions/:id/decide',
        NOTES_VERIFY: '/api/v1/lecturer/notes/:id/verify',
        LOGBOOK: '/api/v1/lecturer/logbook',
        LOGBOOK_BATCH_VERIFY: '/api/v1/lecturer/logbook/batch-verify',
        LOGBOOK_EXPORT: '/api/v1/lecturer/logbook/export',
        DOCUMENTS: '/api/v1/lecturer/documents',
        DOCUMENT_REVIEW: '/api/v1/lecturer/documents/:id/review',
    },

    // Document Endpoints
    DOCUMENTS: {
        GET: '/api/v1/documents/:id',
        VERSION_DOWNLOAD: '/api/v1/documents/versions/:id/download',
        VERSION_URL: '/api/v1/documents/versions/:id/url',
    },

    // Supervision Endpoints
    SUPERVISION: {
        LIST: '/api/v1/supervisions',
        DETAILS: '/api/v1/supervisions/:id',
    },
} as const;

// Pagination Defaults
export const PAGINATION_DEFAULTS = {
    PER_PAGE: 10,
    PAGE: 1,
    MAX_PER_PAGE: 100,
} as const;

// Request Configuration
export const REQUEST_CONFIG = {
    TIMEOUT: 30000, // 30 seconds
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000, // 1 second
} as const;

// File Upload Configuration
export const FILE_UPLOAD_CONFIG = {
    MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
    ALLOWED_EXTENSIONS: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'],
    ALLOWED_MIME_TYPES: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ],
} as const;

// Error Messages
export const ERROR_MESSAGES = {
    VALIDATION_ERROR: 'Data tidak valid, silakan periksa kembali',
    UNAUTHORIZED: 'Anda harus login terlebih dahulu',
    FORBIDDEN: 'Anda tidak memiliki akses ke resource ini',
    NOT_FOUND: 'Data tidak ditemukan',
    CONFLICT: 'Data sudah ada',
    SERVER_ERROR: 'Terjadi kesalahan pada server',
    NETWORK_ERROR: 'Terjadi kesalahan pada koneksi jaringan',
    UNKNOWN_ERROR: 'Terjadi kesalahan, silakan coba lagi',
    FILE_TOO_LARGE: 'File terlalu besar, maksimal 10MB',
    INVALID_FILE_TYPE: 'Tipe file tidak didukung',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
    SESSION_BOOKED: 'Sesi berhasil dijadwalkan',
    SESSION_CANCELLED: 'Sesi berhasil dibatalkan',
    SESSION_DECIDED: 'Keputusan sesi berhasil disimpan',
    DOCUMENT_UPLOADED: 'Dokumen berhasil diunggah',
    DOCUMENT_REVIEWED: 'Review dokumen berhasil disimpan',
    NOTE_VERIFIED: 'Catatan berhasil diverifikasi',
    NOTES_BATCH_VERIFIED: 'Catatan berhasil diverifikasi secara massal',
    LOGBOOK_EXPORTED: 'Logbook berhasil diekspor',
    AVAILABILITY_UPDATED: 'Ketersediaan berhasil diperbarui',
} as const;

// Session Duration Limits (in minutes)
export const SESSION_DURATION_LIMITS = {
    MIN: 15,
    MAX: 240,
    DEFAULT: 60,
} as const;

// Session Booking Limits
export const SESSION_BOOKING_LIMITS = {
    MAX_PER_WEEK: 5,
    MAX_PER_MONTH: 20,
    ADVANCE_BOOKING_DAYS: 30,
} as const;
