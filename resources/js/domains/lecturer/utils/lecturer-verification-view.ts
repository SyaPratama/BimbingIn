import type { LecturerStudent, LogbookEntry } from '@/shared/types/api';
import { formatLongDate, formatShortDate, formatTime } from './lecturer-format';

const ELIGIBLE_SESSION_STATUSES = new Set([
    'approved',
    'rescheduled',
    'completed',
]);

const NOTE_STATUS_LABELS = {
    draft: 'Draf',
    submitted: 'Menunggu Verifikasi',
    verified: 'Terverifikasi',
    revision_needed: 'Perlu Revisi',
} as const;

const NOTE_STATUS_TONES = {
    draft: 'neutral',
    submitted: 'warning',
    verified: 'success',
    revision_needed: 'info',
} as const;

const ROLE_LABELS = {
    pembimbing_1: 'Pembimbing 1',
    pembimbing_2: 'Pembimbing 2',
} as const;

export type LecturerVerificationStatusTone =
    | 'neutral'
    | 'warning'
    | 'success'
    | 'info';

export type LecturerVerificationView = {
    studentName: string;
    studentInitials: string;
    studentMetaLabel: string;
    statusLabel: string;
    statusTone: LecturerVerificationStatusTone;
    submittedLabel: string;
    sessionWhenLabel: string;
    sessionTopic: string;
    summary: string;
    nextActionPlan: string;
    lecturerFeedback: string | null;
    isActionable: boolean;
    statusHeading: string | null;
    statusMessage: string | null;
    context: {
        thesisTitle: string;
        verifiedSessions: number;
        totalSessions: number;
        lastGuidanceLabel: string;
        studentStatusLabel: string;
    };
};

const initialsFor = (name: string) => {
    const initials = name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    return initials || 'M';
};

const statusCopy = (
    status: keyof typeof NOTE_STATUS_LABELS,
): { heading: string | null; message: string | null } => {
    if (status === 'verified') {
        return {
            heading: 'Catatan telah diverifikasi.',
            message: 'Catatan ini sudah final dan tidak dapat diubah kembali.',
        };
    }

    if (status === 'revision_needed') {
        return {
            heading: 'Permintaan revisi telah dikirim ke mahasiswa.',
            message:
                'Mahasiswa perlu memperbarui catatan sesuai umpan balik dosen.',
        };
    }

    if (status === 'draft') {
        return {
            heading: 'Catatan masih berupa draf dan belum dapat diverifikasi.',
            message: 'Mahasiswa perlu mengirim catatan terlebih dahulu.',
        };
    }

    return { heading: null, message: null };
};

export const buildLecturerVerificationView = ({
    entry,
    student,
    logbook,
}: {
    entry: LogbookEntry;
    student: LecturerStudent | null;
    logbook: LogbookEntry[];
}): LecturerVerificationView => {
    const note = entry.note;
    const status = note?.verification_status ?? 'draft';
    const studentName = student?.student.name ?? 'Mahasiswa';
    const verifiedFromLogbook = logbook.filter(
        (item) =>
            item.supervision_id === entry.supervision_id &&
            item.note?.verification_status === 'verified',
    ).length;
    const verifiedSessions = student?.verified_sessions ?? verifiedFromLogbook;
    const countedSessions = logbook.filter(
        (item) =>
            item.supervision_id === entry.supervision_id &&
            ELIGIBLE_SESSION_STATUSES.has(item.session_status),
    ).length;
    const totalSessions = Math.max(verifiedSessions, countedSessions);
    const copy = statusCopy(status);

    return {
        studentName,
        studentInitials: initialsFor(studentName),
        studentMetaLabel: student
            ? `${student.student.identity_number ?? 'NIM belum tersedia'} · ${ROLE_LABELS[student.role_type]}`
            : 'Mahasiswa bimbingan',
        statusLabel: NOTE_STATUS_LABELS[status],
        statusTone: NOTE_STATUS_TONES[status],
        submittedLabel: note?.submitted_at
            ? `Dikirim ${formatLongDate(note.submitted_at)} · ${formatTime(note.submitted_at)}`
            : 'Belum dikirim',
        sessionWhenLabel: `${formatLongDate(entry.scheduled_at)} · ${formatTime(entry.scheduled_at)} WIB`,
        sessionTopic: entry.topic,
        summary:
            note?.discussion_summary?.trim() ||
            'Belum ada ringkasan diskusi yang ditulis mahasiswa.',
        nextActionPlan:
            note?.next_action_plan?.trim() ||
            'Belum ada rencana tindak lanjut yang ditulis mahasiswa.',
        lecturerFeedback: note?.lecturer_feedback?.trim() || null,
        isActionable: status === 'submitted',
        statusHeading: copy.heading,
        statusMessage: copy.message,
        context: {
            thesisTitle: student?.thesis_title || 'Belum ada judul skripsi',
            verifiedSessions,
            totalSessions,
            lastGuidanceLabel: student?.last_guidance_at
                ? formatShortDate(student.last_guidance_at)
                : 'Belum ada sesi',
            studentStatusLabel: student
                ? student.is_passive
                    ? 'Perlu perhatian'
                    : 'Aktif'
                : 'Tidak diketahui',
        },
    };
};
