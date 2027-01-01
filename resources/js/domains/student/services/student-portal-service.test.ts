import { describe, it, expect, beforeEach, vi } from 'vitest';
import { httpClient } from '@/shared/utils/http-client';
import * as StudentService from './student-portal-service';
import type {
    StudentAvailability,
    StudentSession,
    StudentSupervision,
} from '../types';

vi.mock('@/shared/utils/http-client');
vi.mock('@/shared/utils/idempotency', () => ({
    createIdempotencyKey: () => 'test-idempotency-key-12345',
}));

const mockSupervision: StudentSupervision = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    student: { id: 'student-1', name: 'Andi' },
    lecturer: { id: 'lecturer-1', name: 'Dr. Ayu' },
    role_type: 'pembimbing_1',
    thesis_title: 'Judul Skripsi',
    academic_period: '2026/2027',
    status: 'active',
};

const mockAvailability: StudentAvailability = {
    id: 'avail-1',
    supervision_id: '123e4567-e89b-12d3-a456-426614174000',
    lecturer: { id: 'lecturer-1', name: 'Dr. Ayu' },
    day_of_week: 2,
    start_time: '09:00',
    end_time: '12:00',
    max_quota: 5,
    remaining_quota: 3,
    default_mode: 'online' as const,
    default_location: 'https://meet.google.com/abc',
    is_active: true,
};

const mockSession: StudentSession = {
    id: '223e4567-e89b-12d3-a456-426614174000',
    supervision_id: '123e4567-e89b-12d3-a456-426614174000',
    supervision: mockSupervision,
    topic: 'Diskusi Progress',
    agenda_notes: 'Membahas bab 2',
    scheduled_at: '2027-01-07T10:00:00+07:00',
    duration_minutes: 60,
    mode: 'online',
    location_or_url: 'https://meet.google.com/abc',
    status: 'pending',
    status_badge: { label: 'Menunggu', variant: 'pending' },
};

describe('StudentPortalService', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('fetchStudentSupervisions', () => {
        it('should fetch supervisions', async () => {
            const mockGet = vi.spyOn(httpClient, 'get').mockResolvedValue({
                data: [mockSupervision],
            });

            const result = await StudentService.fetchStudentSupervisions();

            expect(mockGet).toHaveBeenCalledWith(
                '/api/v1/student/supervisions',
            );
            expect(result).toEqual([mockSupervision]);
        });
    });

    describe('fetchStudentAvailabilities', () => {
        it('should fetch availabilities with supervision_id and date', async () => {
            const mockGet = vi.spyOn(httpClient, 'get').mockResolvedValue({
                data: [mockAvailability],
            });

            const result = await StudentService.fetchStudentAvailabilities({
                supervision_id: '123e4567-e89b-12d3-a456-426614174000',
                date: '2027-01-07',
            });

            expect(mockGet).toHaveBeenCalledWith(
                '/api/v1/student/availabilities',
                {
                    params: {
                        supervision_id: '123e4567-e89b-12d3-a456-426614174000',
                        date: '2027-01-07',
                    },
                },
            );
            expect(result).toEqual([mockAvailability]);
        });
    });

    describe('fetchStudentSessions', () => {
        it('should fetch all sessions', async () => {
            const mockGet = vi.spyOn(httpClient, 'get').mockResolvedValue({
                data: [mockSession],
            });

            const result = await StudentService.fetchStudentSessions();

            expect(mockGet).toHaveBeenCalledWith('/api/v1/student/sessions');
            expect(result).toEqual([mockSession]);
        });
    });

    describe('fetchStudentSession', () => {
        it('should fetch single session by ID', async () => {
            const mockGet = vi.spyOn(httpClient, 'get').mockResolvedValue({
                data: mockSession,
            });

            const result = await StudentService.fetchStudentSession(
                '223e4567-e89b-12d3-a456-426614174000',
            );

            expect(mockGet).toHaveBeenCalledWith(
                '/api/v1/student/sessions/223e4567-e89b-12d3-a456-426614174000',
            );
            expect(result).toEqual(mockSession);
        });
    });

    describe('createStudentSession', () => {
        it('should create session with idempotency key', async () => {
            const mockPost = vi.spyOn(httpClient, 'post').mockResolvedValue({
                data: mockSession,
            });

            const payload = {
                supervision_id: '123e4567-e89b-12d3-a456-426614174000',
                topic: 'Diskusi Progress',
                scheduled_at: '2027-01-07T10:00:00+07:00',
                duration_minutes: 60,
                mode: 'online' as const,
                location_or_url: 'https://meet.google.com/abc',
            };

            const result = await StudentService.createStudentSession(payload);

            expect(mockPost).toHaveBeenCalledWith(
                '/api/v1/student/sessions',
                payload,
                { idempotencyKey: 'test-idempotency-key-12345' },
            );
            expect(result).toEqual(mockSession);
        });
    });

    describe('cancelStudentSession', () => {
        it('should cancel session with idempotency key', async () => {
            const mockPatch = vi.spyOn(httpClient, 'patch').mockResolvedValue({
                data: { ...mockSession, status: 'cancelled' },
            });

            const result = await StudentService.cancelStudentSession({
                sessionId: '223e4567-e89b-12d3-a456-426614174000',
                reason: 'Ada keperluan',
            });

            expect(mockPatch).toHaveBeenCalledWith(
                '/api/v1/student/sessions/223e4567-e89b-12d3-a456-426614174000/cancel',
                { reason: 'Ada keperluan' },
                { idempotencyKey: 'test-idempotency-key-12345' },
            );
            expect(result.status).toBe('cancelled');
        });

        it('should allow null reason', async () => {
            const mockPatch = vi.spyOn(httpClient, 'patch').mockResolvedValue({
                data: mockSession,
            });

            await StudentService.cancelStudentSession({
                sessionId: '223e4567-e89b-12d3-a456-426614174000',
            });

            expect(mockPatch).toHaveBeenCalledWith(
                '/api/v1/student/sessions/223e4567-e89b-12d3-a456-426614174000/cancel',
                { reason: null },
                { idempotencyKey: 'test-idempotency-key-12345' },
            );
        });
    });

    describe('saveStudentNote', () => {
        it('should save note without idempotency key', async () => {
            const mockPost = vi.spyOn(httpClient, 'post').mockResolvedValue({
                data: {
                    id: 'note-1',
                    verification_status: 'draft' as const,
                    discussion_summary: 'Diskusi...',
                    next_action_plan: 'Rencana...',
                    lecturer_feedback: null,
                },
            });

            const payload = {
                discussion_summary: 'Diskusi...',
                next_action_plan: 'Rencana...',
                action: 'draft' as const,
            };

            const result = await StudentService.saveStudentNote({
                sessionId: '223e4567-e89b-12d3-a456-426614174000',
                payload,
            });

            expect(mockPost).toHaveBeenCalledWith(
                '/api/v1/student/sessions/223e4567-e89b-12d3-a456-426614174000/notes',
                payload,
            );
            expect(result.verification_status).toBe('draft');
        });
    });

    describe('fetchStudentLogbook', () => {
        it('should fetch logbook entries', async () => {
            const mockGet = vi.spyOn(httpClient, 'get').mockResolvedValue({
                data: [
                    {
                        session_id: '223e4567-e89b-12d3-a456-426614174000',
                        supervision_id: '123e4567-e89b-12d3-a456-426614174000',
                        topic: 'Diskusi Progress',
                        scheduled_at: '2027-01-07T10:00:00+07:00',
                        session_status: 'approved',
                        note: null,
                    },
                ],
            });

            const result = await StudentService.fetchStudentLogbook();

            expect(mockGet).toHaveBeenCalledWith('/api/v1/student/logbook');
            expect(result).toHaveLength(1);
            expect(result[0].topic).toBe('Diskusi Progress');
        });
    });
});
