import type {
    DocumentReviewStatus,
    GuidanceSessionStatus,
} from '@/shared/constants/enums';
import type { SessionDetail, StudentDashboard } from '@/shared/types/api';

export type StudentDashboardHeader = {
    greeting: string;
    initials: string;
    dateLabel: string;
};

export type StudentDashboardView = StudentDashboardHeader & {
    unreadNotifications: number;
    noSupervisor: boolean;
    nearestSession: {
        id: string;
        topic: string;
        scheduleLabel: string;
        countdownLabel: string | null;
        statusLabel: string;
        metaLabel: string;
    } | null;
    progress: {
        total: number;
        target: number;
        defenseEligible: boolean;
        valueLabel: string;
        caption: string;
        byLecturer: Array<{
            supervisionId: string;
            lecturerName: string;
            verifiedCount: number;
            minimumSessions: number;
            defenseEligible: boolean;
        }>;
    };
    supervisorLabel: string | null;
    quickAccess: {
        lecturers: string;
        schedules: string;
        logbook: string;
        documents: string;
    };
    upcomingTask: {
        id: string;
        title: string;
        subtitle: string;
    } | null;
};

type BuildStudentDashboardViewOptions = {
    userName: string;
    now?: Date;
    nearestSessionDetail?: Pick<
        SessionDetail,
        'mode' | 'location_or_url'
    > | null;
};

// shortcut: campus-wide WIB timezone, revisit when users can select another timezone
const JAKARTA_TIME_ZONE = 'Asia/Jakarta';

const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TIME_ZONE,
        ...options,
    }).format(date);

const formatCalendarDate = (date: Date) =>
    formatDate(date, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

const formatTime = (date: Date) =>
    new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(date);

const calendarDay = (date: Date) => {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: JAKARTA_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);

    const get = (type: Intl.DateTimeFormatPartTypes) =>
        Number(parts.find((part) => part.type === type)?.value ?? 0);

    return Date.UTC(get('year'), get('month') - 1, get('day'));
};

const countdownLabel = (scheduledAt: Date, now: Date) => {
    if (scheduledAt.getTime() <= now.getTime()) {
        return null;
    }

    const days = Math.round(
        (calendarDay(scheduledAt) - calendarDay(now)) / 86_400_000,
    );

    if (days <= 0) {
        return 'Hari ini';
    }

    if (days === 1) {
        return 'Besok';
    }

    return `${days} hari lagi`;
};

const SESSION_STATUS_LABELS: Record<GuidanceSessionStatus, string> = {
    pending: 'Menunggu',
    approved: 'Dijadwalkan',
    rejected: 'Ditolak',
    rescheduled: 'Dijadwalkan ulang',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
    expired: 'Kedaluwarsa',
    no_show: 'Tidak hadir',
};

const DOCUMENT_STATUS_LABELS: Record<DocumentReviewStatus, string> = {
    submitted: 'Menunggu review',
    under_review: 'Sedang ditinjau',
    revision_needed: 'Perlu revisi',
    approved: 'Disetujui',
};

const buildNearestSession = (
    dashboard: StudentDashboard,
    detail: BuildStudentDashboardViewOptions['nearestSessionDetail'],
    now: Date,
): StudentDashboardView['nearestSession'] => {
    const session = dashboard.nearest_session;

    if (!session) {
        return null;
    }

    const scheduledAt = new Date(session.scheduled_at);
    const place =
        detail?.location_or_url?.trim() ||
        (detail ? (detail.mode === 'online' ? 'Online' : 'Tatap muka') : null);

    return {
        id: session.id,
        topic: session.topic,
        scheduleLabel: `${formatCalendarDate(scheduledAt)} · ${formatTime(scheduledAt)} WIB`,
        countdownLabel: countdownLabel(scheduledAt, now),
        statusLabel: SESSION_STATUS_LABELS[session.status],
        metaLabel: place
            ? `${session.lecturer_name} · ${place}`
            : session.lecturer_name,
    };
};

export const buildStudentHeader = (
    userName: string,
    now = new Date(),
): StudentDashboardHeader => {
    const names = userName.trim().split(/\s+/).filter(Boolean);

    return {
        greeting: `Halo, ${names[0] ?? 'Mahasiswa'}`,
        initials:
            names
                .slice(0, 2)
                .map((name) => name[0]?.toUpperCase() ?? '')
                .join('') || 'M',
        dateLabel: formatDate(now, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }),
    };
};

export const buildStudentDashboardView = (
    dashboard: StudentDashboard,
    {
        userName,
        now = new Date(),
        nearestSessionDetail = null,
    }: BuildStudentDashboardViewOptions,
): StudentDashboardView => {
    const verified = dashboard.verified_sessions_by_lecturer;
    const lecturerNames = verified.map((entry) => entry.lecturer_name);
    const verifiedTotal = verified.reduce(
        (total, entry) => total + entry.verified_count,
        0,
    );
    const latestDocument = dashboard.latest_document;

    const verifiedByLecturer = verified.map((entry) => {
        const minSessions = entry.minimum_sessions ?? 8;
        return {
            supervisionId: entry.supervision_id,
            lecturerName: entry.lecturer_name,
            verifiedCount: entry.verified_count,
            minimumSessions: minSessions,
            defenseEligible:
                entry.defense_eligible ?? entry.verified_count >= minSessions,
        };
    });
    const targetTotal =
        verifiedByLecturer.length > 0
            ? verifiedByLecturer.reduce(
                  (sum, entry) => sum + entry.minimumSessions,
                  0,
              )
            : 8;
    const allEligible =
        verifiedByLecturer.length > 0 &&
        verifiedByLecturer.every((entry) => entry.defenseEligible);
    const remainingTotal =
        verifiedByLecturer.length > 0
            ? verifiedByLecturer.reduce(
                  (sum, entry) =>
                      sum +
                      Math.max(0, entry.minimumSessions - entry.verifiedCount),
                  0,
              )
            : Math.max(0, 8 - verifiedTotal);

    return {
        ...buildStudentHeader(userName, now),
        unreadNotifications: dashboard.badges.unread_notifications,
        noSupervisor:
            !dashboard.has_active_supervision ||
            dashboard.empty_state === 'NO_SUPERVISOR_ASSIGNED',
        nearestSession: buildNearestSession(
            dashboard,
            nearestSessionDetail,
            now,
        ),
        progress: {
            total: verifiedTotal,
            target: targetTotal,
            defenseEligible: allEligible,
            valueLabel: `${verifiedTotal} dari ${targetTotal}`,
            caption: allEligible
                ? 'Syarat minimal bimbingan terpenuhi'
                : `${remainingTotal} lagi untuk syarat sidang`,
            byLecturer: verifiedByLecturer,
        },
        supervisorLabel:
            lecturerNames.length > 0 ? lecturerNames.join(', ') : null,
        quickAccess: {
            lecturers:
                lecturerNames.length > 0
                    ? lecturerNames.join(', ')
                    : 'Belum ada pembimbing',
            schedules:
                dashboard.badges.pending_schedules > 0
                    ? `${dashboard.badges.pending_schedules} menunggu`
                    : 'Tidak ada antrean',
            logbook: `${verifiedTotal} terverifikasi`,
            documents: latestDocument
                ? DOCUMENT_STATUS_LABELS[latestDocument.review_status]
                : 'Belum ada dokumen',
        },
        upcomingTask:
            latestDocument && latestDocument.review_status === 'revision_needed'
                ? {
                      id: latestDocument.id,
                      title: `Perbaiki dokumen: ${latestDocument.title}`,
                      subtitle: 'Perlu perbaikan sesuai catatan dosen',
                  }
                : null,
    };
};
