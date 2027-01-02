import type { GuidanceSessionStatus } from '@/shared/constants/enums';
import type {
    LecturerDashboard,
    LecturerStudent,
    LecturerSupervisionApplication,
    LogbookEntry,
} from '@/shared/types/api';

export type LecturerAgendaItem = {
    id: string;
    timeLabel: string;
    studentName: string;
    topic: string;
    chipLabel: string;
    chipTone: 'scheduled' | 'warning';
};

export type LecturerQueueItem = {
    sessionId: string;
    noteId: string;
    studentName: string;
    initials: string;
    metaLabel: string;
    waitLabel: string;
};

export type LecturerScheduleRequestItem = {
    sessionId: string;
    studentName: string;
    topic: string;
    dateLabel: string;
};

export type LecturerApplicationItem = {
    id: string;
    studentName: string;
    title: string;
    detailLabel: string;
};

export type LecturerAttentionItem = {
    supervisionId: string;
    studentName: string;
    detailLabel: string;
};

export type LecturerVerifiedItem = {
    sessionId: string;
    studentName: string;
    detailLabel: string;
};

export type LecturerDashboardView = {
    dateLabel: string;
    greeting: string;
    initials: string;
    roleLabel: string;
    summary: string;
    unreadNotifications: number;
    verificationBadge: number | null;
    banner: {
        title: string;
        detail: string;
    } | null;
    agenda: LecturerAgendaItem[];
    pendingSessionsLabel: string;
    scheduleRequests: {
        loaded: boolean;
        items: LecturerScheduleRequestItem[];
    };
    applications: {
        loaded: boolean;
        count: number;
        items: LecturerApplicationItem[];
    };
    queue: {
        loaded: boolean;
        items: LecturerQueueItem[];
    };
    attention: {
        loaded: boolean;
        items: LecturerAttentionItem[];
    };
    verified: {
        loaded: boolean;
        items: LecturerVerifiedItem[];
    };
};

type BuildLecturerDashboardViewOptions = {
    dashboard: LecturerDashboard;
    logbook: LogbookEntry[] | null;
    students: LecturerStudent[] | null;
    applications?: LecturerSupervisionApplication[] | null;
    userName: string;
    department?: string | null;
    now?: Date;
};

// shortcut: campus-wide WIB timezone, revisit when users can select another timezone
const JAKARTA_TIME_ZONE = 'Asia/Jakarta';
const TITLE_PATTERN = /^(dr|prof|ir|drs|dra|h|hj)\.?$/i;

const SESSION_STATUS_LABELS: Record<GuidanceSessionStatus, string> = {
    pending: 'Menunggu',
    approved: 'Dijadwalkan',
    rejected: 'Ditolak',
    rescheduled: 'Dijadwalkan',
    completed: 'Selesai',
    cancelled: 'Dibatalkan',
    expired: 'Kedaluwarsa',
    no_show: 'Tidak hadir',
};

const formatDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TIME_ZONE,
        ...options,
    }).format(date);

const formatTime = (date: Date) =>
    new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(date);

const formatShortDate = (date: Date) =>
    formatDate(date, { day: 'numeric', month: 'short' });

const formatLongDate = (date: Date) =>
    formatDate(date, { day: 'numeric', month: 'long', year: 'numeric' });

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

const daysBetween = (earlier: Date, later: Date) =>
    Math.max(
        0,
        Math.round((calendarDay(later) - calendarDay(earlier)) / 86_400_000),
    );

const waitLabel = (submittedAt: Date, now: Date) => {
    const days = daysBetween(submittedAt, now);

    return days === 0 ? 'kurang dari 1 hari' : `${days} hari`;
};

const lastGuidanceLabel = (lastGuidanceAt: string | null, now: Date) => {
    if (!lastGuidanceAt) {
        return 'belum ada sesi';
    }

    const days = daysBetween(new Date(lastGuidanceAt), now);

    if (days === 0) {
        return 'hari ini';
    }

    if (days === 1) {
        return 'kemarin';
    }

    if (days < 30) {
        return `${days} hari lalu`;
    }

    return `${Math.floor(days / 30)} bulan lalu`;
};

const splitName = (userName: string) => {
    const parts = userName.trim().split(/\s+/).filter(Boolean);
    const firstPlainIndex = parts.findIndex(
        (part) => !TITLE_PATTERN.test(part),
    );
    const plainIndex = firstPlainIndex === -1 ? 0 : firstPlainIndex;

    return {
        titles: parts.slice(0, plainIndex),
        plain: parts.slice(plainIndex),
    };
};

export const getLecturerInitials = (name: string) => {
    const { plain } = splitName(name);
    const initials = plain
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    return initials || 'D';
};

export const getLecturerRoleLabel = (department?: string | null) =>
    department?.trim() ? `Dosen · ${department.trim()}` : 'Dosen';

const greetingCopy = (now: Date) => {
    const hour = Number(
        new Intl.DateTimeFormat('en-GB', {
            timeZone: JAKARTA_TIME_ZONE,
            hour: '2-digit',
            hourCycle: 'h23',
        }).format(now),
    );

    if (hour >= 4 && hour < 11) {
        return 'Selamat pagi';
    }

    if (hour >= 11 && hour < 15) {
        return 'Selamat siang';
    }

    if (hour >= 15 && hour < 18) {
        return 'Selamat sore';
    }

    return 'Selamat malam';
};

const findStudentName = (students: LecturerStudent[], supervisionId: string) =>
    students.find((student) => student.supervision_id === supervisionId)
        ?.student.name ?? 'Mahasiswa';

export const buildLecturerDashboardView = ({
    dashboard,
    logbook,
    students,
    applications = null,
    userName,
    department = null,
    now = new Date(),
}: BuildLecturerDashboardViewOptions): LecturerDashboardView => {
    const { titles, plain } = splitName(userName);
    const greetingName = [...titles, plain[0] ?? 'Dosen'].join(' ');
    const loadedStudents = students ?? [];
    const loadedLogbook = logbook ?? [];
    const pendingScheduleEntries = loadedLogbook
        .filter((entry) => entry.session_status === 'pending')
        .sort(
            (left, right) =>
                new Date(left.scheduled_at).getTime() -
                new Date(right.scheduled_at).getTime(),
        );
    const pendingApplications = (applications ?? [])
        .filter((application) => application.status === 'submitted')
        .sort(
            (left, right) =>
                new Date(left.submitted_at ?? 0).getTime() -
                new Date(right.submitted_at ?? 0).getTime(),
        );

    const queueEntries = loadedLogbook
        .filter(
            (entry) =>
                entry.note?.verification_status === 'submitted' &&
                Boolean(entry.note.submitted_at),
        )
        .sort(
            (left, right) =>
                new Date(left.note!.submitted_at!).getTime() -
                new Date(right.note!.submitted_at!).getTime(),
        );

    const verifiedEntries = loadedLogbook
        .filter(
            (entry) =>
                entry.note?.verification_status === 'verified' &&
                Boolean(entry.note.verified_at),
        )
        .sort(
            (left, right) =>
                new Date(right.note!.verified_at!).getTime() -
                new Date(left.note!.verified_at!).getTime(),
        );

    const queueLoaded = logbook !== null && students !== null;
    const queueItems = queueLoaded
        ? queueEntries.slice(0, 3).map((entry): LecturerQueueItem => {
              const submittedAt = new Date(entry.note!.submitted_at!);
              const studentName = findStudentName(
                  loadedStudents,
                  entry.supervision_id,
              );

              return {
                  sessionId: entry.session_id,
                  noteId: entry.note!.id,
                  studentName,
                  initials: getLecturerInitials(studentName),
                  metaLabel: `Sesi ${formatShortDate(new Date(entry.scheduled_at))} · catatan dikirim ${formatShortDate(submittedAt)}`,
                  waitLabel: waitLabel(submittedAt, now),
              };
          })
        : [];

    const verifiedItems =
        logbook !== null && students !== null
            ? verifiedEntries
                  .slice(0, 2)
                  .map((entry): LecturerVerifiedItem => ({
                      sessionId: entry.session_id,
                      studentName: findStudentName(
                          loadedStudents,
                          entry.supervision_id,
                      ),
                      detailLabel: `Sesi ${formatShortDate(new Date(entry.scheduled_at))} · diverifikasi ${formatShortDate(new Date(entry.note!.verified_at!))}`,
                  }))
            : [];

    const attentionItems =
        students !== null
            ? students
                  .filter((student) => student.is_passive)
                  .slice(0, 2)
                  .map((student): LecturerAttentionItem => ({
                      supervisionId: student.supervision_id,
                      studentName: student.student.name,
                      detailLabel: `${student.verified_sessions} bimbingan terverifikasi · ${student.last_guidance_at ? `sesi terakhir ${lastGuidanceLabel(student.last_guidance_at, now)}` : 'belum ada sesi'}`,
                  }))
            : [];

    const oldestQueue = queueLoaded ? queueEntries[0] : undefined;
    const submittedNotes = dashboard.submitted_notes;

    return {
        dateLabel: formatDate(now, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).toUpperCase(),
        greeting: `${greetingCopy(now)}, ${greetingName}`,
        initials: getLecturerInitials(userName),
        roleLabel: getLecturerRoleLabel(department),
        summary: `${dashboard.active_students} mahasiswa bimbingan · ${submittedNotes} catatan menunggu verifikasi`,
        unreadNotifications: dashboard.badges.unread_notifications,
        verificationBadge: submittedNotes > 0 ? submittedNotes : null,
        banner:
            submittedNotes > 0
                ? {
                      title: `${submittedNotes} catatan menunggu verifikasi`,
                      detail: oldestQueue
                          ? `Terlama menunggu ${waitLabel(new Date(oldestQueue.note!.submitted_at!), now)} — ${findStudentName(loadedStudents, oldestQueue.supervision_id)}, sesi ${formatLongDate(new Date(oldestQueue.scheduled_at))}`
                          : 'Buka Logbook untuk meninjau catatan yang dikirim mahasiswa.',
                  }
                : null,
        agenda: dashboard.today_agenda.map((entry): LecturerAgendaItem => {
            const scheduled =
                entry.status === 'approved' || entry.status === 'rescheduled';

            return {
                id: entry.id,
                timeLabel: formatTime(new Date(entry.scheduled_at)),
                studentName: entry.student_name,
                topic: entry.topic,
                chipLabel: SESSION_STATUS_LABELS[entry.status],
                chipTone: scheduled ? 'scheduled' : 'warning',
            };
        }),
        pendingSessionsLabel: `${dashboard.pending_sessions} menunggu`,
        scheduleRequests: {
            loaded: logbook !== null && students !== null,
            items:
                logbook !== null && students !== null
                    ? pendingScheduleEntries.slice(0, 3).map((entry) => ({
                          sessionId: entry.session_id,
                          studentName: findStudentName(
                              loadedStudents,
                              entry.supervision_id,
                          ),
                          topic: entry.topic,
                          dateLabel: `${formatDate(new Date(entry.scheduled_at), { day: 'numeric', month: 'short' })} · ${formatTime(new Date(entry.scheduled_at))}`,
                      }))
                    : [],
        },
        applications: {
            loaded: applications !== null,
            count: pendingApplications.length,
            items: pendingApplications.slice(0, 3).map((application) => ({
                id: application.id,
                studentName: application.student.name,
                title:
                    application.thesis_title ??
                    application.reason ??
                    'Judul belum diisi',
                detailLabel: `${application.guidance_type} · ${application.role_type === 'pembimbing_1' ? 'Pembimbing 1' : 'Pembimbing 2'}`,
            })),
        },
        queue: {
            loaded: queueLoaded,
            items: queueItems,
        },
        attention: {
            loaded: students !== null,
            items: attentionItems,
        },
        verified: {
            loaded: logbook !== null && students !== null,
            items: verifiedItems,
        },
    };
};
