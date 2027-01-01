import { CANCELLATION_CUTOFF_HOURS } from '@/shared/constants/api';
import type {
    GuidanceSessionStatus,
    NoteStatus,
} from '@/shared/constants/enums';
import type { StudentSession, StudentAvailability } from '../types';

/**
 * Determine if a session can be cancelled by the student.
 * Rules:
 * - Pending sessions: always cancellable
 * - Approved sessions: cancellable only if scheduled_at >= now + 2 hours
 * - Other statuses: not cancellable
 */
export const canCancelSession = (
    session: StudentSession,
    now = new Date(),
): boolean => {
    if (session.status === 'pending') {
        return true;
    }

    if (session.status === 'approved') {
        const scheduledAt = new Date(session.scheduled_at);
        const cutoffTime = new Date(
            now.getTime() + CANCELLATION_CUTOFF_HOURS * 60 * 60 * 1000,
        );
        return scheduledAt >= cutoffTime;
    }

    return false;
};

/**
 * Get cancellation deadline for an approved session.
 * Returns the minimum time before which the session must be cancelled.
 */
export const getCancellationDeadline = (
    session: StudentSession,
): Date | null => {
    if (session.status !== 'approved') {
        return null;
    }

    const scheduledAt = new Date(session.scheduled_at);
    return new Date(
        scheduledAt.getTime() - CANCELLATION_CUTOFF_HOURS * 60 * 60 * 1000,
    );
};

/**
 * Determine if a note can be edited.
 * Rules:
 * - Session must be approved and scheduled_at <= now
 * - Draft and revision_needed notes: editable
 * - Submitted and verified notes: read-only
 */
export const canEditNote = (
    session: StudentSession,
    noteStatus: NoteStatus | null,
    now = new Date(),
): boolean => {
    // Session must be approved and past scheduled time
    if (session.status !== 'approved') {
        return false;
    }

    const scheduledAt = new Date(session.scheduled_at);
    if (scheduledAt > now) {
        return false;
    }

    // No note yet, can create
    if (!noteStatus) {
        return true;
    }

    // draft and revision_needed are editable
    if (noteStatus === 'draft' || noteStatus === 'revision_needed') {
        return true;
    }

    // submitted and verified are read-only
    return false;
};

/**
 * Determine if a note is locked for editing (verified status).
 */
export const isNoteLocked = (noteStatus: NoteStatus | null): boolean => {
    return noteStatus === 'verified';
};

/**
 * Check if session duration fits within availability window.
 * Session: startTime + durationMinutes must not exceed endTime.
 */
export const isWithinAvailabilityWindow = (
    availabilityWindow: StudentAvailability,
    startTimeStr: string, // HH:MM format
    durationMinutes: number,
): boolean => {
    const parseTime = (timeStr: string): number => {
        const [hours, minutes] = timeStr.split(':').map(Number);
        return hours * 60 + minutes;
    };

    const startMinutes = parseTime(startTimeStr);
    const endMinutes = parseTime(availabilityWindow.end_time);
    const sessionEndMinutes = startMinutes + durationMinutes;

    return (
        startMinutes >= parseTime(availabilityWindow.start_time) &&
        sessionEndMinutes <= endMinutes
    );
};

/**
 * Convert date and time in Jakarta timezone to ISO string with +07:00.
 */
export const toJakartaISOString = (
    date: Date,
    timeStr?: string, // HH:MM format, optional
): string => {
    const jakartaTz = 'Asia/Jakarta';

    // Format date in Jakarta timezone
    const dateFormatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: jakartaTz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });

    const dateParts = dateFormatter.formatToParts(date);
    const year = dateParts.find((p) => p.type === 'year')?.value;
    const month = dateParts.find((p) => p.type === 'month')?.value;
    const day = dateParts.find((p) => p.type === 'day')?.value;

    const time = timeStr || '00:00:00';
    return `${year}-${month}-${day}T${time}+07:00`;
};

/**
 * Format scheduled_at to readable label: "Hari, DD Bulan YYYY · HH:MM WIB"
 */
export const formatSessionDateTime = (scheduledAt: string): string => {
    const date = new Date(scheduledAt);
    const jakartaTz = 'Asia/Jakarta';

    const dayLabel = new Intl.DateTimeFormat('id-ID', {
        timeZone: jakartaTz,
        weekday: 'long',
    }).format(date);

    const dateLabel = new Intl.DateTimeFormat('id-ID', {
        timeZone: jakartaTz,
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date);

    const timeLabel = new Intl.DateTimeFormat('id-ID', {
        timeZone: jakartaTz,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(date);

    return `${dayLabel}, ${dateLabel} · ${timeLabel} WIB`;
};

/**
 * Get status label for session status.
 */
export const getSessionStatusLabel = (
    status: GuidanceSessionStatus,
): string => {
    const labels: Record<GuidanceSessionStatus, string> = {
        pending: 'Menunggu',
        approved: 'Dijadwalkan',
        rejected: 'Ditolak',
        rescheduled: 'Dijadwalkan ulang',
        completed: 'Selesai',
        cancelled: 'Dibatalkan',
        expired: 'Kedaluwarsa',
        no_show: 'Tidak hadir',
    };
    return labels[status] || status;
};

/**
 * Get status label for note verification status.
 */
export const getNoteStatusLabel = (status: NoteStatus): string => {
    const labels: Record<NoteStatus, string> = {
        draft: 'Draf',
        submitted: 'Menunggu verifikasi',
        revision_needed: 'Perlu revisi',
        verified: 'Terverifikasi',
    };
    return labels[status] || status;
};

/**
 * Get minutes until cancellation deadline.
 * Returns null if session not cancellable or already past deadline.
 */
export const getMinutesUntilCancellationDeadline = (
    session: StudentSession,
    now = new Date(),
): number | null => {
    if (session.status !== 'approved') {
        return null;
    }

    const scheduledAt = new Date(session.scheduled_at);
    const deadline = new Date(
        scheduledAt.getTime() - CANCELLATION_CUTOFF_HOURS * 60 * 60 * 1000,
    );

    const minutesLeft = Math.floor(
        (deadline.getTime() - now.getTime()) / 1000 / 60,
    );
    return minutesLeft > 0 ? minutesLeft : 0;
};

/**
 * Format logbook created_at date to readable label: "DD Bulan YYYY"
 */
export const formatLogbookDate = (createdAt: string): string => {
    const date = new Date(createdAt);
    const jakartaTz = 'Asia/Jakarta';

    return new Intl.DateTimeFormat('id-ID', {
        timeZone: jakartaTz,
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date);
};
