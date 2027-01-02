import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as studentPortalService from '@/domains/student/services/student-portal-service';
import StudentLogbook from './logbook';

vi.mock('@inertiajs/react', async (importOriginal) => {
    const actual =
        (await importOriginal()) as typeof import('@inertiajs/react');
    return {
        ...actual,
        Head: () => null,
        usePage: () => ({
            props: {
                auth: {
                    user: {
                        name: 'Mahasiswa Test',
                        department: 'Informatika',
                    },
                },
                teamSlug: 'tim-test',
            },
        }),
        Link: ({ href, children, ...props }: any) => (
            <a href={href} {...props}>
                {children}
            </a>
        ),
        router: { visit: vi.fn() },
    };
});

vi.mock('@/domains/student/services/student-portal-service', () => ({
    fetchStudentLogbook: vi.fn(),
    fetchStudentSupervisions: vi.fn(),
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

describe('StudentLogbook Page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([
            {
                id: 'supervision-1',
                student: { id: 'student-1', name: 'Mahasiswa Test' },
                lecturer: { id: 'lecturer-1', name: 'Dr. Budi Santoso' },
                role_type: 'pembimbing_1',
                minimum_sessions: 8,
                thesis_title: 'Sistem Bimbingan',
                academic_period: '2026/2027',
                status: 'active',
            },
        ]);
    });

    it('renders page header, progress card, and export link', async () => {
        vi.mocked(studentPortalService.fetchStudentLogbook).mockResolvedValue(
            [],
        );

        renderWithProviders(<StudentLogbook />);

        expect(
            screen.getByRole('heading', { level: 1, name: 'Logbook' }),
        ).toBeInTheDocument();
        expect(
            await screen.findByText('Belum ada riwayat bimbingan'),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Ekspor logbook (PDF)' }),
        ).toHaveAttribute(
            'href',
            expect.stringContaining('/student/logbook/export'),
        );
    });

    it('fetches, displays, and filters logbook entries', async () => {
        const user = userEvent.setup();
        vi.mocked(studentPortalService.fetchStudentLogbook).mockResolvedValue([
            {
                session_id: 'session-1',
                supervision_id: 'supervision-1',
                topic: 'Diskusi proposal skripsi',
                scheduled_at: '2027-01-01T10:00:00+07:00',
                session_status: 'completed',
                note: {
                    id: 'note-1',
                    verification_status: 'verified',
                    discussion_summary: 'Ringkasan proposal',
                    next_action_plan: 'Revisi bab 1',
                    lecturer_feedback: null,
                    submitted_at: '2027-01-01T11:00:00+07:00',
                    verified_at: '2027-01-01T15:00:00+07:00',
                },
            },
            {
                session_id: 'session-2',
                supervision_id: 'supervision-1',
                topic: 'Konsultasi metodologi',
                scheduled_at: '2026-12-25T14:30:00+07:00',
                session_status: 'completed',
                note: {
                    id: 'note-2',
                    verification_status: 'revision_needed',
                    discussion_summary: 'Perbaiki instrumen',
                    next_action_plan: 'Lihat referensi jurnal',
                    lecturer_feedback: 'Lengkapi daftar pertanyaan',
                    submitted_at: '2026-12-25T15:30:00+07:00',
                    verified_at: null,
                },
            },
        ]);

        renderWithProviders(<StudentLogbook />);

        expect(
            await screen.findByText('Diskusi proposal skripsi'),
        ).toBeInTheDocument();
        expect(screen.getByText('Konsultasi metodologi')).toBeInTheDocument();
        expect(screen.getByText('1 / 8')).toBeInTheDocument();
        expect(screen.getByText('Disetujui')).toBeInTheDocument();
        expect(screen.getByText('Perlu Revisi')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Perbaikan (1)' }));

        await waitFor(() => {
            expect(
                screen.queryByText('Diskusi proposal skripsi'),
            ).not.toBeInTheDocument();
            expect(
                screen.getByText('Konsultasi metodologi'),
            ).toBeInTheDocument();
        });
    });
});
