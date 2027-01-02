export const API_ENDPOINTS = {
    CSRF_COOKIE: '/sanctum/csrf-cookie',
    AUTH: {
        SPA_LOGIN: '/api/v1/auth/spa/login',
        MOBILE_LOGIN: '/api/v1/auth/mobile/login',
        LOGOUT: '/api/v1/auth/logout',
    },
    STUDENT: {
        DASHBOARD: '/api/v1/student/dashboard',
        LECTURERS: '/api/v1/student/lecturers',
        SUPERVISION_APPLICATIONS: '/api/v1/student/supervision-applications',
        SUPERVISION_APPLICATION_CANCEL:
            '/api/v1/student/supervision-applications/:applicationId/cancel',
        SUPERVISION_APPLICATION_END:
            '/api/v1/student/supervision-applications/:applicationId/end',
        SUPERVISIONS: '/api/v1/student/supervisions',
        AVAILABILITIES: '/api/v1/student/availabilities',
        SESSIONS: '/api/v1/student/sessions',
        SESSION_DETAILS: '/api/v1/student/sessions/:sessionId',
        SESSION_CANCEL: '/api/v1/student/sessions/:sessionId/cancel',
        SESSION_NOTES: '/api/v1/student/sessions/:sessionId/notes',
        LOGBOOK: '/api/v1/student/logbook',
        LOGBOOK_EXPORT: '/api/v1/student/logbook/export',
        DOCUMENTS: '/api/v1/student/documents',
    },
    LECTURER: {
        DASHBOARD: '/api/v1/lecturer/dashboard',
        PROFILE: '/api/v1/lecturer/profile',
        SUPERVISION_APPLICATIONS: '/api/v1/lecturer/supervision-applications',
        SUPERVISION_APPLICATION_DECISION:
            '/api/v1/lecturer/supervision-applications/:applicationId/decision',
        SUPERVISION_APPLICATION_END:
            '/api/v1/lecturer/supervision-applications/:applicationId/end',
        SUPERVISIONS: '/api/v1/lecturer/supervisions',
        SUPERVISION_MINIMUM_SESSIONS:
            '/api/v1/lecturer/supervisions/:supervisionId/minimum-sessions',
        STUDENTS: '/api/v1/lecturer/students',
        AVAILABILITIES: '/api/v1/lecturer/availabilities',
        AVAILABILITY_EXCEPTIONS: '/api/v1/lecturer/availability-exceptions',
        AVAILABILITY_EXCEPTION_DELETE:
            '/api/v1/lecturer/availability-exceptions/:exceptionId',
        SESSION_DECIDE: '/api/v1/lecturer/sessions/:sessionId/decide',
        SESSION_CANCEL: '/api/v1/lecturer/sessions/:sessionId/cancel',
        NOTE_VERIFY: '/api/v1/lecturer/notes/:noteId/verify',
        NOTE_UNLOCK: '/api/v1/lecturer/notes/:noteId/unlock',
        LOGBOOK: '/api/v1/lecturer/logbook',
        LOGBOOK_BATCH_VERIFY: '/api/v1/lecturer/logbook/batch-verify',
        LOGBOOK_EXPORT: '/api/v1/lecturer/logbook/export',
        DOCUMENTS: '/api/v1/lecturer/documents',
        DOCUMENT_REVIEW: '/api/v1/lecturer/documents/:documentId/review',
    },
    DOCUMENTS: {
        DETAIL: '/api/v1/documents/:documentId',
        VERSION_URL: '/api/v1/documents/versions/:versionId/url',
        VERSION_DOWNLOAD: '/api/v1/documents/versions/:versionId/download',
    },
    NOTIFICATIONS: {
        INDEX: '/api/v1/notifications',
        MARK_READ: '/api/v1/notifications/:notificationId/read',
        MARK_ALL_READ: '/api/v1/notifications/read-all',
    },
} as const;

export const PAGINATION_DEFAULTS = {
    PAGE: 1,
    PER_PAGE: 20,
    MAX_PER_PAGE: 100,
} as const;

export const REQUEST_CONFIG = {
    TIMEOUT: 30000,
    RETRY_ATTEMPTS: 3,
    RETRY_DELAY: 1000,
} as const;

export const IDEMPOTENCY_CONFIG = {
    HEADER: 'Idempotency-Key',
    REQUIRED_ENDPOINTS: [
        { method: 'POST', path: '/api/v1/student/sessions' },
        {
            method: 'PATCH',
            path: '/api/v1/student/sessions/:sessionId/cancel',
        },
        {
            method: 'PATCH',
            path: '/api/v1/lecturer/sessions/:sessionId/decide',
        },
        {
            method: 'PATCH',
            path: '/api/v1/lecturer/sessions/:sessionId/cancel',
        },
        {
            method: 'PATCH',
            path: '/api/v1/lecturer/notes/:noteId/verify',
        },
        {
            method: 'PATCH',
            path: '/api/v1/lecturer/notes/:noteId/unlock',
        },
        {
            method: 'POST',
            path: '/api/v1/lecturer/logbook/batch-verify',
        },
    ],
} as const;

export const FILE_UPLOAD_CONFIG = {
    MAX_FILE_SIZE: 25 * 1024 * 1024,
    MAX_FILE_SIZE_KB: 25600,
    MAX_FILE_SIZE_MB: 25,
    ALLOWED_EXTENSIONS: ['pdf', 'docx'],
    ALLOWED_MIME_TYPES: [
        'application/pdf',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
} as const;

export const ANNOTATED_PDF_UPLOAD_CONFIG = {
    MAX_FILE_SIZE: 15 * 1024 * 1024,
    MAX_FILE_SIZE_MB: 15,
    ALLOWED_MIME_TYPES: ['application/pdf'],
} as const;

export const SESSION_DURATION_LIMITS = {
    MIN: 15,
    MAX: 180,
    DEFAULT: 30,
} as const;

export const CANCELLATION_CUTOFF_HOURS = 24;

export const AVAILABILITY_LIMITS = {
    MIN_DAY_OF_WEEK: 1,
    MAX_DAY_OF_WEEK: 7,
    MAX_RULES: 50,
    MIN_QUOTA: 1,
} as const;

export const NOTE_LIMITS = {
    MAX_CONTENT_LENGTH: 20000,
    MAX_FEEDBACK_LENGTH: 5000,
    MAX_BATCH_SIZE: 50,
} as const;

export const ERROR_MESSAGES = {
    VALIDATION_ERROR: 'Data tidak valid, silakan periksa kembali',
    UNAUTHORIZED: 'Anda harus login terlebih dahulu',
    FORBIDDEN: 'Anda tidak memiliki akses ke resource ini',
    NOT_FOUND: 'Data tidak ditemukan',
    CONFLICT: 'Data sudah ada',
    SERVER_ERROR: 'Terjadi kesalahan pada server',
    NETWORK_ERROR: 'Terjadi kesalahan pada koneksi jaringan',
    UNKNOWN_ERROR: 'Terjadi kesalahan, silakan coba lagi',
    FILE_TOO_LARGE: 'File terlalu besar, maksimal 25MB',
    INVALID_FILE_TYPE: 'Tipe file tidak didukung',
} as const;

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
