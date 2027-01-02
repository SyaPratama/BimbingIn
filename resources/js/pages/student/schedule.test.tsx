import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as studentPortalService from '@/domains/student/services/student-portal-service';
import type { StudentSession } from '@/domains/student/types';
import StudentSchedule from './schedule';

vi.mock('@inertiajs/react', async (importOriginal) => {
    const actual =
        (await importOriginal()) as typeof import('@inertiajs/react');
    return {
        ...actual,
        Head: () => null,
        usePage: () => ({
            props: {
                auth: {
                    user: { name: 'Mahasiswa Test', id: 'user-1' },
                },
                teamSlug: 'tim-test',
            },
        }),
        Link: ({ href, children, ...props }: any) => (
            <a href={href} {...props}>
                {children}
            </a>
        ),
        router: {
            visit: vi.fn(),
        },
    };
});

vi.mock('@/domains/student/services/student-portal-service', () => ({
    fetchStudentSessions: vi.fn(),
    fetchStudentLogbook: vi.fn(),
    cancelStudentSession: vi.fn(),
}));

const renderWithProviders = (component: React.ReactElement) => {
    const queryClient = new QueryClient({
        defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
        },
    });

    return render(
        <QueryClientProvider client={queryClient}>
            {component}
        </QueryClientProvider>,
    );
};

const sampleSessions: StudentSession[] = [
    {
        id: 'session-upcoming',
        supervision_id: 'sup-1',
        supervision: {
            id: 'sup-1',
            role_type: 'pembimbing_1',
            student: { id: 'stu-1', name: 'Mahasiswa Test' },
            lecturer: { id: 'lec-1', name: 'Dr. Budi Santoso, M.Kom.' },
        },
        topic: 'Kerangka Bab 3 — metode penelitian',
        agenda_notes: null,
        scheduled_at: '2099-12-17T10:00:00+07:00',
        duration_minutes: 30,
        mode: 'offline',
        location_or_url: 'Ruang FST 2.03',
        status: 'approved',
        status_badge: { label: 'Dijadwalkan', variant: 'info' },
    },
    {
        id: 'session-pending',
        supervision_id: 'sup-1',
        supervision: {
            id: 'sup-1',
            role_type: 'pembimbing_1',
            student: { id: 'stu-1', name: 'Mahasiswa Test' },
            lecturer: { id: 'lec-1', name: 'Dr. Budi Santoso, M.Kom.' },
        },
        topic: 'Usulan Review Instrumen',
        agenda_notes: null,
        scheduled_at: '2099-12-19T13:30:00+07:00',
        duration_minutes: 30,
        mode: 'online',
        location_or_url: 'Google Meet',
        status: 'pending',
        status_badge: { label: 'Menunggu', variant: 'warning' },
    },
    {
        id: 'session-history',
        supervision_id: 'sup-1',
        supervision: {
            id: 'sup-1',
            role_type: 'pembimbing_1',
            student: { id: 'stu-1', name: 'Mahasiswa Test' },
            lecturer: { id: 'lec-1', name: 'Dr. Budi Santoso, M.Kom.' },
        },
        topic: 'Revisi batasan masalah',
        agenda_notes: null,
        scheduled_at: '2025-12-08T13:30:00+07:00',
        duration_minutes: 30,
        mode: 'online',
        location_or_url: 'Google Meet',
        status: 'completed',
        status_badge: { label: 'Selesai', variant: 'success' },
    },
];

describe('StudentSchedule Page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(studentPortalService.fetchStudentSessions).mockResolvedValue(
            sampleSessions,
        );
        vi.mocked(studentPortalService.fetchStudentLogbook).mockResolvedValue(
            [],
        );
    });

    it('renders schedule tabs, upcoming sessions, and create schedule link', async () => {
        renderWithProviders(<StudentSchedule />);

        expect(
            screen.getByRole('heading', { level: 1, name: 'Jadwal' }),
        ).toBeInTheDocument();
        expect(
            await screen.findByText('Kerangka Bab 3 — metode penelitian'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Ajukan jadwal baru' }),
        ).toHaveAttribute(
            'href',
            expect.stringContaining('/student/schedule/new'),
        );
    });

    it('switches between Menunggu and Riwayat tabs', async () => {
        const user = userEvent.setup();
        renderWithProviders(<StudentSchedule />);

        await screen.findByText('Kerangka Bab 3 — metode penelitian');

        await user.click(screen.getByRole('tab', { name: 'Menunggu (1)' }));
        await waitFor(() => {
            expect(
                screen.getByText('Usulan Review Instrumen'),
            ).toBeInTheDocument();
            expect(
                screen.getByRole('button', { name: 'Batalkan permintaan' }),
            ).toBeInTheDocument();
        });

        await user.click(screen.getByRole('tab', { name: 'Riwayat' }));
        await waitFor(() => {
            expect(
                screen.getByText('Revisi batasan masalah'),
            ).toBeInTheDocument();
        });
    });
});
