import { describe, it, expect, beforeEach } from 'vitest';
import {
    canCancelSession,
    canEditNote,
    getCancellationDeadline,
    getMinutesUntilCancellationDeadline,
    getNoteStatusLabel,
    getSessionStatusLabel,
    isNoteLocked,
    isWithinAvailabilityWindow,
    toJakartaISOString,
} from './student-session-view';
import type { StudentSession, StudentAvailability } from '../types';

const mockSession = (overrides?: Partial<StudentSession>): StudentSession => ({
    id: '123',
    supervision_id: '456',
    supervision: {
        id: '456',
        role_type: 'pembimbing_1',
        student: { id: 'stu1', name: 'Andi' },
        lecturer: { id: 'lec1', name: 'Dr. Ayu' },
    },
    topic: 'Diskusi',
    agenda_notes: null,
    scheduled_at: '2027-01-07T10:00:00+07:00',
    duration_minutes: 60,
    mode: 'online',
    location_or_url: 'https://meet.google.com/abc',
    status: 'pending',
    status_badge: { label: 'Menunggu', variant: 'pending' },
    ...overrides,
});

const mockAvailability = (): StudentAvailability => ({
    id: 'avail1',
    supervision_id: '456',
    lecturer: { id: 'lec1', name: 'Dr. Ayu' },
    day_of_week: 3,
    start_time: '09:00',
    end_time: '12:00',
    max_quota: 5,
    remaining_quota: 3,
    default_mode: 'online',
    default_location: 'https://meet.google.com/abc',
    is_active: true,
});

describe('StudentSessionView', () => {
    describe('canCancelSession', () => {
        it('should allow cancel for pending session', () => {
            const session = mockSession({ status: 'pending' });
            const now = new Date('2027-01-07T08:00:00Z'); // any time

            expect(canCancelSession(session, now)).toBe(true);
        });

        it('should allow cancel for approved session >= now + 2h', () => {
            const session = mockSession({ 
                status: 'approved',
                scheduled_at: '2027-01-07T15:00:00+07:00', // 15:00 Jakarta
            });
            const now = new Date('2027-01-07T08:00:00Z'); // 15:00 UTC = 22:00 Jakarta -1 = need to check

            // Let's use explicit times: scheduled 15:00 Jakarta, cutoff 2h before = 13:00
            // now must be <= 13:00 to allow cancel
            const nowValid = new Date('2027-01-07T06:00:00Z'); // 13:00 Jakarta
            expect(canCancelSession(session, nowValid)).toBe(true);
        });

        it('should deny cancel for approved session inside 2h cutoff', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T15:00:00+07:00', // 15:00 Jakarta
            });
            // Cutoff: 2h before = 13:00 Jakarta = 06:00 UTC
            // now at 14:00 Jakarta (07:00 UTC) is inside cutoff
            const nowInside = new Date('2027-01-07T07:00:00Z');
            expect(canCancelSession(session, nowInside)).toBe(false);
        });

        it('should deny cancel for rejected session', () => {
            const session = mockSession({ status: 'rejected' });
            expect(canCancelSession(session)).toBe(false);
        });

        it('should deny cancel for cancelled session', () => {
            const session = mockSession({ status: 'cancelled' });
            expect(canCancelSession(session)).toBe(false);
        });
    });

    describe('getCancellationDeadline', () => {
        it('should return deadline for approved session', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T15:00:00+07:00',
            });
            const deadline = getCancellationDeadline(session);

            expect(deadline).not.toBeNull();
            // 2 hours before 15:00 = 13:00 Jakarta
            // In UTC: 13:00 - 7 = 06:00 UTC
            expect(deadline?.toISOString()).toContain('06:00');
        });

        it('should return null for pending session', () => {
            const session = mockSession({ status: 'pending' });
            expect(getCancellationDeadline(session)).toBeNull();
        });
    });

    describe('canEditNote', () => {
        it('should allow edit when no note and session approved past', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T10:00:00+07:00',
            });
            const now = new Date('2027-01-07T11:00:00Z'); // 18:00 Jakarta, past 10:00

            expect(canEditNote(session, null, now)).toBe(true);
        });

        it('should allow edit for draft note', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T10:00:00+07:00',
            });
            const now = new Date('2027-01-07T11:00:00Z');

            expect(canEditNote(session, 'draft', now)).toBe(true);
        });

        it('should allow edit for revision_needed note', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T10:00:00+07:00',
            });
            const now = new Date('2027-01-07T11:00:00Z');

            expect(canEditNote(session, 'revision_needed', now)).toBe(true);
        });

        it('should deny edit for submitted note', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T10:00:00+07:00',
            });
            const now = new Date('2027-01-07T11:00:00Z');

            expect(canEditNote(session, 'submitted', now)).toBe(false);
        });

        it('should deny edit for verified note', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T10:00:00+07:00',
            });
            const now = new Date('2027-01-07T11:00:00Z');

            expect(canEditNote(session, 'verified', now)).toBe(false);
        });

        it('should deny edit if session not approved', () => {
            const session = mockSession({
                status: 'pending',
                scheduled_at: '2027-01-07T10:00:00+07:00',
            });
            const now = new Date('2027-01-07T11:00:00Z');

            expect(canEditNote(session, null, now)).toBe(false);
        });

        it('should deny edit if session not yet past scheduled_at', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T15:00:00+07:00',
            });
            // scheduledAt = 2027-01-07T15:00:00+07:00 = 2027-01-07T08:00:00Z
            const now = new Date('2027-01-07T07:00:00Z'); // 1h before scheduledAt

            expect(canEditNote(session, null, now)).toBe(false);
        });
    });

    describe('isNoteLocked', () => {
        it('should return true for verified note', () => {
            expect(isNoteLocked('verified')).toBe(true);
        });

        it('should return false for draft note', () => {
            expect(isNoteLocked('draft')).toBe(false);
        });

        it('should return false for submitted note', () => {
            expect(isNoteLocked('submitted')).toBe(false);
        });

        it('should return false for null note', () => {
            expect(isNoteLocked(null)).toBe(false);
        });
    });

    describe('isWithinAvailabilityWindow', () => {
        it('should return true if session fits in window', () => {
            const window = mockAvailability();
            // window: 09:00-12:00
            // session: 10:00 + 60min = 11:00 (fits)
            expect(isWithinAvailabilityWindow(window, '10:00', 60)).toBe(true);
        });

        it('should return false if session exceeds window end', () => {
            const window = mockAvailability();
            // window: 09:00-12:00
            // session: 11:30 + 60min = 12:30 (exceeds)
            expect(isWithinAvailabilityWindow(window, '11:30', 60)).toBe(false);
        });

        it('should return false if session starts before window start', () => {
            const window = mockAvailability();
            // window: 09:00-12:00
            // session: 08:30 + 60min (starts before)
            expect(isWithinAvailabilityWindow(window, '08:30', 60)).toBe(false);
        });

        it('should return true if session exactly fits window', () => {
            const window = mockAvailability();
            // window: 09:00-12:00
            // session: 09:00 + 180min = 12:00 (exactly)
            expect(isWithinAvailabilityWindow(window, '09:00', 180)).toBe(true);
        });
    });

    describe('toJakartaISOString', () => {
        it('should format date with time to ISO string', () => {
            const date = new Date('2027-01-07T00:00:00Z');
            const result = toJakartaISOString(date, '10:00:00');

            // 2027-01-07 + 10:00:00 + 07:00
            expect(result).toMatch(/2027-01-07T10:00:00\+07:00/);
        });

        it('should format date without time to 00:00:00', () => {
            const date = new Date('2027-01-07T00:00:00Z');
            const result = toJakartaISOString(date);

            expect(result).toMatch(/2027-01-07T00:00:00\+07:00/);
        });
    });

    describe('getSessionStatusLabel', () => {
        it('should return correct labels', () => {
            expect(getSessionStatusLabel('pending')).toBe('Menunggu');
            expect(getSessionStatusLabel('approved')).toBe('Dijadwalkan');
            expect(getSessionStatusLabel('rejected')).toBe('Ditolak');
            expect(getSessionStatusLabel('cancelled')).toBe('Dibatalkan');
        });
    });

    describe('getNoteStatusLabel', () => {
        it('should return correct labels', () => {
            expect(getNoteStatusLabel('draft')).toBe('Draf');
            expect(getNoteStatusLabel('submitted')).toBe('Menunggu verifikasi');
            expect(getNoteStatusLabel('revision_needed')).toBe('Perlu revisi');
            expect(getNoteStatusLabel('verified')).toBe('Terverifikasi');
        });
    });

    describe('getMinutesUntilCancellationDeadline', () => {
        it('should return minutes until deadline for approved session', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T15:00:00+07:00',
            });
            // Deadline: 13:00 Jakarta = 06:00 UTC
            const now = new Date('2027-01-07T05:00:00Z'); // 1h before deadline
            const minutes = getMinutesUntilCancellationDeadline(session, now);

            expect(minutes).toBeGreaterThan(0);
            expect(minutes).toBeLessThanOrEqual(61); // ~60 minutes
        });

        it('should return 0 if past deadline', () => {
            const session = mockSession({
                status: 'approved',
                scheduled_at: '2027-01-07T15:00:00+07:00',
            });
            const now = new Date('2027-01-07T07:00:00Z'); // 2h after deadline

            expect(getMinutesUntilCancellationDeadline(session, now)).toBe(0);
        });

        it('should return null for pending session', () => {
            const session = mockSession({ status: 'pending' });
            expect(getMinutesUntilCancellationDeadline(session)).toBeNull();
        });
    });
});
