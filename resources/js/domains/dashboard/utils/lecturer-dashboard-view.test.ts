import { describe, expect, it } from 'vitest';
import type {
    LecturerDashboard,
    LecturerStudent,
    LecturerSupervisionApplication,
    LogbookEntry,
} from '@/shared/types/api';
import { buildLecturerDashboardView } from './lecturer-dashboard-view';

const now = new Date('2026-12-14T08:00:00+07:00');

const buildDashboard = (
    overrides: Partial<LecturerDashboard> = {},
): LecturerDashboard => ({
    active_students: 12,
    pending_sessions: 2,
    submitted_notes: 3,
    pending_documents: 1,
    today_agenda: [
        {
            id: 'session-1',
            student_name: 'Ahmad Fauzi',
            topic: 'Revisi Bab 3 · metode penelitian',
            scheduled_at: '2026-12-14T09:00:00+07:00',
            status: 'approved',
        },
        {
            id: 'session-2',
            student_name: 'Siti Rahmawati',
            topic: 'Seminar proposal',
            scheduled_at: '2026-12-14T13:30:00+07:00',
            status: 'rescheduled',
        },
    ],
    badges: {
        unread_notifications: 3,
        pending_schedules: 2,
        unverified_notes: 3,
        pending_documents: 1,
    },
    ...overrides,
});

const noteEntry = (
    sessionId: string,
    supervisionId: string,
    status: 'submitted' | 'verified',
    submittedAt: string | null,
    verifiedAt: string | null,
    scheduledAt = '2026-12-11T10:00:00+07:00',
): LogbookEntry => ({
    session_id: sessionId,
    supervision_id: supervisionId,
    topic: 'Topik',
    scheduled_at: scheduledAt,
    session_status: 'completed',
    note: {
        id: `note-${sessionId}`,
        verification_status: status,
        discussion_summary: 'Ringkasan',
        next_action_plan: 'Rencana',
        lecturer_feedback: null,
        submitted_at: submittedAt,
        verified_at: verifiedAt,
    },
});

const buildLogbook = (): LogbookEntry[] => [
    {
        session_id: 'session-request',
        supervision_id: 'sup-2',
        topic: 'Diskusi proposal',
        scheduled_at: '2026-12-14T15:00:00+07:00',
        session_status: 'pending',
        note: null,
    },
    {
        session_id: 'session-request-2',
        supervision_id: 'sup-1',
        topic: 'Revisi Bab 2',
        scheduled_at: '2026-12-15T09:00:00+07:00',
        session_status: 'pending',
        note: null,
    },
    noteEntry(
        'session-b',
        'sup-2',
        'submitted',
        '2026-12-13T09:00:00+07:00',
        null,
        '2026-12-12T10:00:00+07:00',
    ),
    noteEntry(
        'session-a',
        'sup-1',
        'submitted',
        '2026-12-12T09:00:00+07:00',
        null,
        '2026-12-11T10:00:00+07:00',
    ),
    noteEntry(
        'session-c',
        'sup-3',
        'verified',
        '2026-12-08T09:00:00+07:00',
        '2026-12-09T09:00:00+07:00',
        '2026-12-08T10:00:00+07:00',
    ),
    noteEntry(
        'session-d',
        'sup-4',
        'verified',
        '2026-12-05T09:00:00+07:00',
        '2026-12-06T09:00:00+07:00',
        '2026-12-05T10:00:00+07:00',
    ),
    noteEntry(
        'session-e',
        'sup-5',
        'verified',
        '2026-12-01T09:00:00+07:00',
        '2026-12-02T09:00:00+07:00',
        '2026-12-01T10:00:00+07:00',
    ),
];

const buildApplications = (): LecturerSupervisionApplication[] => [
    {
        id: 'application-1',
        student: {
            id: 'student-6',
            name: 'Fajar Pratama',
        },
        guidance_type: 'skripsi',
        role_type: 'pembimbing_1',
        thesis_title: 'Sistem Informasi Bimbingan',
        reason: null,
        status: 'submitted',
        submitted_at: '2026-12-13T09:00:00+07:00',
    },
];

const buildStudents = (): LecturerStudent[] => [
    {
        supervision_id: 'sup-1',
        student: {
            id: 'student-1',
            name: 'Ahmad Fauzi',
            identity_number: '5210419022',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Judul',
        verified_sessions: 3,
        last_guidance_at: '2026-11-14T09:00:00+07:00',
        is_passive: true,
    },
    {
        supervision_id: 'sup-2',
        student: {
            id: 'student-2',
            name: 'Siti Rahmawati',
            identity_number: '5210419008',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Judul',
        verified_sessions: 5,
        last_guidance_at: '2026-12-10T09:00:00+07:00',
        is_passive: false,
    },
    {
        supervision_id: 'sup-3',
        student: {
            id: 'student-3',
            name: 'Rina Prasetya',
            identity_number: '5210419011',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Judul',
        verified_sessions: 2,
        last_guidance_at: '2026-12-08T09:00:00+07:00',
        is_passive: false,
    },
    {
        supervision_id: 'sup-4',
        student: {
            id: 'student-4',
            name: 'Dimas Prakoso',
            identity_number: '5210419012',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Judul',
        verified_sessions: 1,
        last_guidance_at: '2026-12-05T09:00:00+07:00',
        is_passive: false,
    },
    {
        supervision_id: 'sup-5',
        student: {
            id: 'student-5',
            name: 'Bagas Pratama',
            identity_number: '5210419013',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Judul',
        verified_sessions: 0,
        last_guidance_at: null,
        is_passive: true,
    },
];

const buildView = (
    dashboard: LecturerDashboard = buildDashboard(),
    logbook: LogbookEntry[] | null = buildLogbook(),
    students: LecturerStudent[] | null = buildStudents(),
    applications: LecturerSupervisionApplication[] | null = buildApplications(),
) =>
    buildLecturerDashboardView({
        dashboard,
        logbook,
        students,
        applications,
        userName: 'Dr. Budi Santoso',
        department: 'Informatika',
        now,
    });

describe('buildLecturerDashboardView', () => {
    it('builds the lecturer header, greeting, initials, and sidebar identity', () => {
        const view = buildView();

        expect(view.dateLabel).toBe('SENIN, 14 DESEMBER 2026');
        expect(view.greeting).toBe('Selamat pagi, Dr. Budi');
        expect(view.initials).toBe('BS');
        expect(view.roleLabel).toBe('Dosen · Informatika');
        expect(view.summary).toBe(
            '12 mahasiswa bimbingan · 3 catatan menunggu verifikasi',
        );
        expect(view.unreadNotifications).toBe(3);
        expect(view.verificationBadge).toBe(3);
    });

    it('skips multiple academic titles when building initials and greeting', () => {
        const view = buildLecturerDashboardView({
            dashboard: buildDashboard(),
            logbook: null,
            students: null,
            userName: 'Prof. Dr. Budi Santoso',
            now,
        });

        expect(view.greeting).toBe('Selamat pagi, Prof. Dr. Budi');
        expect(view.initials).toBe('BS');
        expect(view.roleLabel).toBe('Dosen');
    });

    it.each([
        ['2026-12-14T04:00:00+07:00', 'Selamat pagi'],
        ['2026-12-14T11:00:00+07:00', 'Selamat siang'],
        ['2026-12-14T15:00:00+07:00', 'Selamat sore'],
        ['2026-12-14T18:00:00+07:00', 'Selamat malam'],
        ['2026-12-14T01:00:00+07:00', 'Selamat malam'],
    ])('greets at %s with %s', (time, expected) => {
        const view = buildLecturerDashboardView({
            dashboard: buildDashboard(),
            logbook: null,
            students: null,
            userName: 'Budi Santoso',
            now: new Date(time),
        });

        expect(view.greeting).toBe(`${expected}, Budi`);
    });

    it('maps today agenda in WIB and labels scheduled chips', () => {
        const view = buildView();

        expect(view.agenda).toEqual([
            {
                id: 'session-1',
                timeLabel: '09.00',
                studentName: 'Ahmad Fauzi',
                topic: 'Revisi Bab 3 · metode penelitian',
                chipLabel: 'Dijadwalkan',
                chipTone: 'scheduled',
            },
            {
                id: 'session-2',
                timeLabel: '13.30',
                studentName: 'Siti Rahmawati',
                topic: 'Seminar proposal',
                chipLabel: 'Dijadwalkan',
                chipTone: 'scheduled',
            },
        ]);
    });

    it('maps pending sessions and incoming applications for dashboard sections', () => {
        const view = buildView();

        expect(view.scheduleRequests).toEqual({
            loaded: true,
            items: [
                {
                    sessionId: 'session-request',
                    studentName: 'Siti Rahmawati',
                    topic: 'Diskusi proposal',
                    dateLabel: '14 Des · 15.00',
                },
                {
                    sessionId: 'session-request-2',
                    studentName: 'Ahmad Fauzi',
                    topic: 'Revisi Bab 2',
                    dateLabel: '15 Des · 09.00',
                },
            ],
        });
        expect(view.applications).toEqual({
            loaded: true,
            count: 1,
            items: [
                {
                    id: 'application-1',
                    studentName: 'Fajar Pratama',
                    title: 'Sistem Informasi Bimbingan',
                    detailLabel: 'skripsi · Pembimbing 1',
                },
            ],
        });
    });

    it.each([
        ['pending', 'Menunggu'],
        ['rejected', 'Ditolak'],
        ['completed', 'Selesai'],
        ['cancelled', 'Dibatalkan'],
        ['expired', 'Kedaluwarsa'],
        ['no_show', 'Tidak hadir'],
    ] as const)(
        'uses a warning chip for %s agenda entries',
        (status, chipLabel) => {
            const view = buildView(
                buildDashboard({
                    today_agenda: [
                        {
                            id: 'session-status',
                            student_name: 'Ahmad Fauzi',
                            topic: 'Topik',
                            scheduled_at: '2026-12-14T09:00:00+07:00',
                            status,
                        },
                    ],
                }),
            );

            expect(view.agenda).toEqual([
                {
                    id: 'session-status',
                    timeLabel: '09.00',
                    studentName: 'Ahmad Fauzi',
                    topic: 'Topik',
                    chipLabel,
                    chipTone: 'warning',
                },
            ]);
        },
    );

    it('sorts the verification queue oldest first and builds the banner from its head', () => {
        const view = buildView();

        expect(view.banner).toEqual({
            title: '3 catatan menunggu verifikasi',
            detail: 'Terlama menunggu 2 hari — Ahmad Fauzi, sesi 11 Desember 2026',
        });
        expect(view.queue).toEqual({
            loaded: true,
            items: [
                {
                    sessionId: 'session-a',
                    noteId: 'note-session-a',
                    studentName: 'Ahmad Fauzi',
                    initials: 'AF',
                    metaLabel: 'Sesi 11 Des · catatan dikirim 12 Des',
                    waitLabel: '2 hari',
                },
                {
                    sessionId: 'session-b',
                    noteId: 'note-session-b',
                    studentName: 'Siti Rahmawati',
                    initials: 'SR',
                    metaLabel: 'Sesi 12 Des · catatan dikirim 13 Des',
                    waitLabel: '1 hari',
                },
            ],
        });
    });

    it('limits the verification queue to the three oldest submitted notes', () => {
        const view = buildView(buildDashboard({ submitted_notes: 4 }), [
            noteEntry(
                'session-d',
                'sup-4',
                'submitted',
                '2026-12-14T01:00:00+07:00',
                null,
                '2026-12-13T09:00:00+07:00',
            ),
            noteEntry(
                'session-a',
                'sup-1',
                'submitted',
                '2026-12-10T09:00:00+07:00',
                null,
                '2026-12-09T09:00:00+07:00',
            ),
            noteEntry(
                'session-c',
                'sup-3',
                'submitted',
                '2026-12-12T09:00:00+07:00',
                null,
                '2026-12-11T09:00:00+07:00',
            ),
            noteEntry(
                'session-b',
                'sup-2',
                'submitted',
                '2026-12-11T09:00:00+07:00',
                null,
                '2026-12-10T09:00:00+07:00',
            ),
        ]);

        expect(view.queue.items.map(({ sessionId }) => sessionId)).toEqual([
            'session-a',
            'session-b',
            'session-c',
        ]);
    });

    it('labels a note submitted today as waiting less than one day', () => {
        const view = buildView(buildDashboard({ submitted_notes: 1 }), [
            noteEntry(
                'session-today',
                'sup-1',
                'submitted',
                '2026-12-14T01:00:00+07:00',
                null,
                '2026-12-14T09:00:00+07:00',
            ),
        ]);

        expect(view.queue.items).toEqual([
            expect.objectContaining({ waitLabel: 'kurang dari 1 hari' }),
        ]);
        expect(view.banner?.detail).toBe(
            'Terlama menunggu kurang dari 1 hari — Ahmad Fauzi, sesi 14 Desember 2026',
        );
    });

    it('limits recently verified notes to the two newest entries', () => {
        const view = buildView();

        expect(view.verified).toEqual({
            loaded: true,
            items: [
                {
                    sessionId: 'session-c',
                    studentName: 'Rina Prasetya',
                    detailLabel: 'Sesi 8 Des · diverifikasi 9 Des',
                },
                {
                    sessionId: 'session-d',
                    studentName: 'Dimas Prakoso',
                    detailLabel: 'Sesi 5 Des · diverifikasi 6 Des',
                },
            ],
        });
    });

    it('lists passive students with their verified count and last guidance age', () => {
        const view = buildView();

        expect(view.attention).toEqual({
            loaded: true,
            items: [
                {
                    supervisionId: 'sup-1',
                    studentName: 'Ahmad Fauzi',
                    detailLabel:
                        '3 bimbingan terverifikasi · sesi terakhir 1 bulan lalu',
                },
                {
                    supervisionId: 'sup-5',
                    studentName: 'Bagas Pratama',
                    detailLabel: '0 bimbingan terverifikasi · belum ada sesi',
                },
            ],
        });
    });

    it('limits the attention list to two passive students', () => {
        const extraPassive = buildStudents()[0]!;
        const view = buildView(buildDashboard(), buildLogbook(), [
            ...buildStudents(),
            {
                ...extraPassive,
                supervision_id: 'sup-6',
                student: {
                    ...extraPassive.student,
                    id: 'student-6',
                    name: 'Citra Lestari',
                    identity_number: '5210419014',
                },
            },
        ]);

        expect(
            view.attention.items.map(({ supervisionId }) => supervisionId),
        ).toEqual(['sup-1', 'sup-5']);
    });

    it.each([
        ['2026-12-14T01:00:00+07:00', 'hari ini'],
        ['2026-12-13T23:00:00+07:00', 'kemarin'],
        ['2026-12-12T09:00:00+07:00', '2 hari lalu'],
    ] as const)(
        'labels last guidance from %s as %s',
        (lastGuidanceAt, expected) => {
            const [student] = buildStudents();
            const view = buildView(buildDashboard(), buildLogbook(), [
                { ...student!, last_guidance_at: lastGuidanceAt },
            ]);

            expect(view.attention.items).toEqual([
                expect.objectContaining({
                    detailLabel: `3 bimbingan terverifikasi · sesi terakhir ${expected}`,
                }),
            ]);
        },
    );

    it('reports pending schedule count from the dashboard payload', () => {
        const view = buildView();

        expect(view.pendingSessionsLabel).toBe('2 menunggu');
    });

    it('hides the banner and badges when there is nothing pending', () => {
        const view = buildView(
            buildDashboard({
                submitted_notes: 0,
                pending_sessions: 0,
                badges: {
                    unread_notifications: 0,
                    pending_schedules: 0,
                    unverified_notes: 0,
                    pending_documents: 0,
                },
            }),
            [],
            [],
        );

        expect(view.banner).toBeNull();
        expect(view.verificationBadge).toBeNull();
        expect(view.unreadNotifications).toBe(0);
        expect(view.pendingSessionsLabel).toBe('0 menunggu');
        expect(view.queue).toEqual({ loaded: true, items: [] });
        expect(view.verified).toEqual({ loaded: true, items: [] });
        expect(view.attention).toEqual({ loaded: true, items: [] });
    });

    it('marks optional sections as unavailable when the extra requests fail', () => {
        const view = buildView(buildDashboard(), null, null);

        expect(view.banner).toEqual({
            title: '3 catatan menunggu verifikasi',
            detail: 'Buka Logbook untuk meninjau catatan yang dikirim mahasiswa.',
        });
        expect(view.queue).toEqual({ loaded: false, items: [] });
        expect(view.verified).toEqual({ loaded: false, items: [] });
        expect(view.attention).toEqual({ loaded: false, items: [] });
    });

    it('skips submitted notes without a submitted timestamp', () => {
        const view = buildView(buildDashboard({ submitted_notes: 1 }), [
            noteEntry('session-x', 'sup-1', 'submitted', null, null),
        ]);

        expect(view.queue.items).toEqual([]);
        expect(view.banner?.detail).toBe(
            'Buka Logbook untuk meninjau catatan yang dikirim mahasiswa.',
        );
    });
});
