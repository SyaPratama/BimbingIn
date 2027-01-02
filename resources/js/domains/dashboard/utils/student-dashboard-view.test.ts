import { describe, expect, it } from 'vitest';
import type { StudentDashboard } from '@/shared/types/api';
import { buildStudentDashboardView } from './student-dashboard-view';

const buildDashboard = (
    overrides: Partial<StudentDashboard> = {},
): StudentDashboard => ({
    has_active_supervision: true,
    empty_state: null,
    nearest_session: null,
    verified_sessions_by_lecturer: [],
    latest_document: null,
    badges: {
        unread_notifications: 0,
        pending_schedules: 0,
        unverified_notes: 0,
        pending_documents: 0,
    },
    ...overrides,
});

const now = new Date('2026-12-14T08:00:00+07:00');

describe('buildStudentDashboardView', () => {
    it('builds greeting, date, and initials from the signed-in user', () => {
        const view = buildStudentDashboardView(buildDashboard(), {
            userName: '  Rina   Pratama ',
            now,
        });

        expect(view.greeting).toBe('Halo, Rina');
        expect(view.initials).toBe('RP');
        expect(view.dateLabel).toBe('Senin, 14 Desember 2026');
    });

    it('uses a single initial when the user has a one-word name', () => {
        const view = buildStudentDashboardView(buildDashboard(), {
            userName: 'Rina',
            now,
        });

        expect(view.initials).toBe('R');
    });

    it('maps the nearest session using WIB time and calendar-day countdown', () => {
        const view = buildStudentDashboardView(
            buildDashboard({
                nearest_session: {
                    id: 'session-1',
                    topic: 'Revisi BAB I',
                    scheduled_at: '2026-12-17T10:00:00+07:00',
                    status: 'approved',
                    lecturer_name: 'Dr. Budi Santoso',
                },
                badges: {
                    unread_notifications: 3,
                    pending_schedules: 0,
                    unverified_notes: 0,
                    pending_documents: 0,
                },
            }),
            {
                userName: 'Rina Pratama',
                now: new Date('2026-12-14T23:30:00+07:00'),
                nearestSessionDetail: {
                    mode: 'offline',
                    location_or_url: 'Ruang 3.2',
                },
            },
        );

        expect(view.unreadNotifications).toBe(3);
        expect(view.nearestSession).toEqual({
            id: 'session-1',
            topic: 'Revisi BAB I',
            scheduleLabel: 'Kamis, 17 Desember · 10.00 WIB',
            countdownLabel: '3 hari lagi',
            statusLabel: 'Dijadwalkan',
            metaLabel: 'Dr. Budi Santoso · Ruang 3.2',
        });
    });

    it.each([
        ['2026-12-14T23:00:00+07:00', '2026-12-14T01:00:00+07:00', 'Hari ini'],
        ['2026-12-15T09:00:00+07:00', '2026-12-14T23:59:00+07:00', 'Besok'],
    ])(
        'labels a session at %s relative to %s as %s',
        (scheduledAt, currentTime, expectedCountdown) => {
            const view = buildStudentDashboardView(
                buildDashboard({
                    nearest_session: {
                        id: 'session-2',
                        topic: 'Diskusi metodologi',
                        scheduled_at: scheduledAt,
                        status: 'pending',
                        lecturer_name: 'Jane Smith',
                    },
                }),
                {
                    userName: 'Rina',
                    now: new Date(currentTime),
                    nearestSessionDetail: {
                        mode: 'online',
                        location_or_url: null,
                    },
                },
            );

            expect(view.nearestSession?.countdownLabel).toBe(expectedCountdown);
            expect(view.nearestSession?.statusLabel).toBe('Menunggu');
            expect(view.nearestSession?.metaLabel).toBe('Jane Smith · Online');
        },
    );

    it('omits the countdown for a session whose time has already passed', () => {
        const view = buildStudentDashboardView(
            buildDashboard({
                nearest_session: {
                    id: 'session-3',
                    topic: 'Sesi lampau',
                    scheduled_at: '2026-12-14T07:00:00+07:00',
                    status: 'approved',
                    lecturer_name: 'Jane Smith',
                },
            }),
            { userName: 'Rina', now, nearestSessionDetail: null },
        );

        expect(view.nearestSession?.countdownLabel).toBeNull();
        expect(view.nearestSession?.metaLabel).toBe('Jane Smith');
    });

    it.each([
        ['pending', 'Menunggu'],
        ['approved', 'Dijadwalkan'],
        ['rejected', 'Ditolak'],
        ['rescheduled', 'Dijadwalkan ulang'],
        ['completed', 'Selesai'],
        ['cancelled', 'Dibatalkan'],
        ['expired', 'Kedaluwarsa'],
        ['no_show', 'Tidak hadir'],
    ] as const)('labels %s sessions as %s', (status, expectedLabel) => {
        const view = buildStudentDashboardView(
            buildDashboard({
                nearest_session: {
                    id: 'session-4',
                    topic: 'Topik',
                    scheduled_at: '2026-12-17T10:00:00+07:00',
                    status,
                    lecturer_name: 'Jane Smith',
                },
            }),
            { userName: 'Rina', now, nearestSessionDetail: null },
        );

        expect(view.nearestSession?.statusLabel).toBe(expectedLabel);
    });

    it('has no banner when there is no nearest session', () => {
        const view = buildStudentDashboardView(buildDashboard(), {
            userName: 'Rina',
            now,
        });

        expect(view.nearestSession).toBeNull();
    });

    it('sums verified sessions across lecturers and describes who verified them', () => {
        const view = buildStudentDashboardView(
            buildDashboard({
                verified_sessions_by_lecturer: [
                    {
                        supervision_id: 'supervision-1',
                        lecturer_name: 'Jane Smith',
                        role_type: 'pembimbing_1',
                        verified_count: 2,
                    },
                    {
                        supervision_id: 'supervision-2',
                        lecturer_name: 'Budi Santoso',
                        role_type: 'pembimbing_2',
                        verified_count: 3,
                    },
                ],
            }),
            { userName: 'Rina', now },
        );

        expect(view.progress).toEqual({
            total: 5,
            target: 16,
            defenseEligible: false,
            valueLabel: '5 dari 16',
            caption: '11 lagi untuk syarat sidang',
            byLecturer: [
                {
                    supervisionId: 'supervision-1',
                    lecturerName: 'Jane Smith',
                    verifiedCount: 2,
                    minimumSessions: 8,
                    defenseEligible: false,
                },
                {
                    supervisionId: 'supervision-2',
                    lecturerName: 'Budi Santoso',
                    verifiedCount: 3,
                    minimumSessions: 8,
                    defenseEligible: false,
                },
            ],
        });
        expect(view.quickAccess.lecturers).toBe('Jane Smith, Budi Santoso');
        expect(view.quickAccess.logbook).toBe('5 terverifikasi');
    });

    it('uses zero fallbacks when nothing has been verified or assigned', () => {
        const view = buildStudentDashboardView(buildDashboard(), {
            userName: 'Rina',
            now,
        });

        expect(view.progress).toEqual({
            total: 0,
            target: 8,
            defenseEligible: false,
            valueLabel: '0 dari 8',
            caption: '8 lagi untuk syarat sidang',
            byLecturer: [],
        });
        expect(view.quickAccess.lecturers).toBe('Belum ada pembimbing');
        expect(view.quickAccess.logbook).toBe('0 terverifikasi');
        expect(view.quickAccess.schedules).toBe('Tidak ada antrean');
    });

    it('reports pending schedules in the schedule quick-access meta', () => {
        const view = buildStudentDashboardView(
            buildDashboard({
                badges: {
                    unread_notifications: 0,
                    pending_schedules: 2,
                    unverified_notes: 0,
                    pending_documents: 0,
                },
            }),
            { userName: 'Rina', now },
        );

        expect(view.quickAccess.schedules).toBe('2 menunggu');
    });

    it.each([
        ['submitted', 'Menunggu review'],
        ['under_review', 'Sedang ditinjau'],
        ['revision_needed', 'Perlu revisi'],
        ['approved', 'Disetujui'],
    ] as const)(
        'labels a latest document with %s status as %s',
        (reviewStatus, expectedLabel) => {
            const view = buildStudentDashboardView(
                buildDashboard({
                    latest_document: {
                        id: 'document-1',
                        title: 'BAB I',
                        stage: 'bab_1',
                        review_status: reviewStatus,
                    },
                }),
                { userName: 'Rina', now },
            );

            expect(view.quickAccess.documents).toBe(expectedLabel);
        },
    );

    it('labels missing latest documents', () => {
        const view = buildStudentDashboardView(buildDashboard(), {
            userName: 'Rina',
            now,
        });

        expect(view.quickAccess.documents).toBe('Belum ada dokumen');
    });

    it.each([
        [
            'no active supervision',
            { has_active_supervision: false, empty_state: null },
            true,
        ],
        [
            'the NO_SUPERVISOR_ASSIGNED empty state',
            {
                has_active_supervision: true,
                empty_state: 'NO_SUPERVISOR_ASSIGNED',
            },
            true,
        ],
        ['an active supervision', {}, false],
    ] as const)('flags %s correctly', (_label, overrides, expected) => {
        const view = buildStudentDashboardView(buildDashboard(overrides), {
            userName: 'Rina',
            now,
        });

        expect(view.noSupervisor).toBe(expected);
    });
});
