import type { SupervisionRole } from '@/shared/constants/enums';
import type { LecturerStudent, LogbookEntry } from '@/shared/types/api';
import { formatShortDate } from './lecturer-format';

export type LecturerStudentTab = 'semua' | 'aktif' | 'perlu-perhatian';

const TAB_DEFS: ReadonlyArray<{ key: LecturerStudentTab; label: string }> = [
    { key: 'semua', label: 'Semua' },
    { key: 'aktif', label: 'Aktif' },
    { key: 'perlu-perhatian', label: 'Perlu perhatian' },
];

const ROLE_LABELS: Record<SupervisionRole, string> = {
    pembimbing_1: 'Pembimbing 1',
    pembimbing_2: 'Pembimbing 2',
};

const ELIGIBLE_SESSION_STATUSES = new Set([
    'approved',
    'rescheduled',
    'completed',
]);

export type LecturerStudentStatusTone = 'success' | 'info' | 'warning';

export type LecturerStudentRow = {
    supervisionId: string;
    studentName: string;
    initials: string;
    metaLabel: string;
    thesisTitle: string;
    verifiedSessions: number;
    minimumSessions: number | null;
    defenseEligible: boolean | null;
    progressPercent: number;
    progressLabel: string;
    lastGuidanceLabel: string;
    isPassive: boolean;
    hasPendingNote: boolean;
    pendingNoteId: string | null;
    missingNoteSession: { sessionId: string; scheduledAt: string } | null;
    statusLabel: string;
    statusTone: LecturerStudentStatusTone;
};

export type LecturerStudentsView = {
    summaryLabel: string;
    pendingNotesCount: number | null;
    tabs: Array<{ key: LecturerStudentTab; label: string; count: number }>;
    rows: LecturerStudentRow[];
};

const studentInitials = (name: string) => {
    const initials = name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    return initials || 'M';
};

const pendingNoteFor = (
    supervisionId: string,
    logbook: LogbookEntry[] | null,
) => {
    if (!logbook) {
        return null;
    }

    return (
        logbook
            .filter(
                (entry) =>
                    entry.supervision_id === supervisionId &&
                    entry.note?.verification_status === 'submitted' &&
                    entry.note,
            )
            .sort((left, right) => {
                const leftTime = new Date(
                    left.note?.submitted_at ?? left.scheduled_at,
                ).getTime();
                const rightTime = new Date(
                    right.note?.submitted_at ?? right.scheduled_at,
                ).getTime();

                return leftTime - rightTime;
            })[0]?.note?.id ?? null
    );
};

const completedSessionWithoutNoteFor = (
    supervisionId: string,
    logbook: LogbookEntry[] | null,
) =>
    logbook
        ?.filter(
            (entry) =>
                entry.supervision_id === supervisionId &&
                entry.session_status === 'completed' &&
                entry.note === null,
        )
        .sort(
            (left, right) =>
                Date.parse(right.scheduled_at) - Date.parse(left.scheduled_at),
        )[0] ?? null;

const totalSessionsFor = (
    student: LecturerStudent,
    logbook: LogbookEntry[] | null,
) => {
    const counted =
        logbook?.filter(
            (entry) =>
                entry.supervision_id === student.supervision_id &&
                ELIGIBLE_SESSION_STATUSES.has(entry.session_status),
        ).length ?? 0;

    return Math.max(student.verified_sessions, counted);
};

const buildRow = (
    student: LecturerStudent,
    logbook: LogbookEntry[] | null,
): LecturerStudentRow => {
    const pendingNoteId = pendingNoteFor(student.supervision_id, logbook);
    const missingNoteSession = completedSessionWithoutNoteFor(
        student.supervision_id,
        logbook,
    );
    const totalSessions = totalSessionsFor(student, logbook);
    const minimumSessions =
        typeof student.minimum_sessions === 'number' &&
        student.minimum_sessions > 0
            ? student.minimum_sessions
            : null;
    const defenseEligible =
        typeof student.defense_eligible === 'boolean'
            ? student.defense_eligible
            : minimumSessions !== null
              ? student.verified_sessions >= minimumSessions
              : null;
    const progressTarget = minimumSessions ?? totalSessions;
    const progressPercent =
        progressTarget > 0
            ? Math.min(
                  100,
                  Math.round(
                      (student.verified_sessions / progressTarget) * 100,
                  ),
              )
            : 0;
    const isPassive = student.is_passive;

    return {
        supervisionId: student.supervision_id,
        studentName: student.student.name,
        initials: studentInitials(student.student.name),
        metaLabel: `${student.student.identity_number ?? 'NIM belum tersedia'} · ${ROLE_LABELS[student.role_type]}`,
        thesisTitle: student.thesis_title,
        verifiedSessions: student.verified_sessions,
        minimumSessions,
        defenseEligible,
        progressPercent,
        progressLabel:
            progressTarget === 0
                ? 'Belum ada sesi'
                : `${progressPercent}% · ${student.verified_sessions} dari ${progressTarget} sesi`,
        lastGuidanceLabel: student.last_guidance_at
            ? `Terakhir ${formatShortDate(student.last_guidance_at)}`
            : 'Belum ada sesi',
        isPassive,
        hasPendingNote: pendingNoteId !== null,
        pendingNoteId,
        missingNoteSession: missingNoteSession
            ? {
                  sessionId: missingNoteSession.session_id,
                  scheduledAt: missingNoteSession.scheduled_at,
              }
            : null,
        statusLabel: isPassive
            ? 'Perlu perhatian'
            : pendingNoteId
              ? 'Menunggu verifikasi'
              : 'Aktif',
        statusTone: isPassive ? 'warning' : pendingNoteId ? 'info' : 'success',
    };
};

export const buildLecturerStudentsView = ({
    students,
    logbook,
    tab = 'semua',
    search = '',
}: {
    students: LecturerStudent[];
    logbook: LogbookEntry[] | null;
    tab?: LecturerStudentTab;
    search?: string;
}): LecturerStudentsView => {
    const allRows = students.map((student) => buildRow(student, logbook));
    const pendingNotesCount = logbook
        ? logbook.filter(
              (entry) => entry.note?.verification_status === 'submitted',
          ).length
        : null;
    const countFor = (key: LecturerStudentTab) => {
        if (key === 'semua') return allRows.length;
        if (key === 'aktif') {
            return allRows.filter((row) => !row.isPassive).length;
        }
        return allRows.filter((row) => row.isPassive || row.hasPendingNote)
            .length;
    };
    const query = search.trim().toLowerCase();
    const rows = allRows.filter((row) => {
        const matchesTab =
            tab === 'semua'
                ? true
                : tab === 'aktif'
                  ? !row.isPassive
                  : row.isPassive || row.hasPendingNote;

        if (!matchesTab) {
            return false;
        }

        if (!query) {
            return true;
        }

        return [row.studentName, row.metaLabel, row.thesisTitle].some((value) =>
            value.toLowerCase().includes(query),
        );
    });

    return {
        summaryLabel:
            logbook === null || allRows.length === 0
                ? `${allRows.length} mahasiswa`
                : `${allRows.length} mahasiswa · ${pendingNotesCount} catatan menunggu verifikasi`,
        pendingNotesCount,
        tabs: TAB_DEFS.map(({ key, label }) => ({
            key,
            label,
            count: countFor(key),
        })),
        rows,
    };
};
