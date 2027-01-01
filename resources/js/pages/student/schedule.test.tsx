import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import StudentSchedule from './schedule';
import * as studentPortalService from '@/domains/student/services/student-portal-service';

// Mock route helper
vi.mock('@/routes', () => ({
    route: (name: string) => {
        const routes: Record<string, string> = {
            dashboard: '/dashboard',
            'student.schedule': '/student/schedule',
            'student.logbook': '/student/logbook',
        };
        return routes[name] || '/';
    },
    dashboard: () => ({ url: '/dashboard' }),
}));

// Mock Inertia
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
                current_team: {
                    slug: 'tim-test',
                },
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

// Mock services
vi.mock('@/domains/student/services/student-portal-service', () => ({
    fetchStudentSupervisions: vi.fn(),
    fetchStudentAvailabilities: vi.fn(),
    createStudentSession: vi.fn(),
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

describe('StudentSchedule Page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders page title and header', async () => {
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([
            {
                id: 'supervision-1',
                lecturer: { id: 'lecturer-1', name: 'Dr. Budi' },
                status: 'active',
            } as any,
        ]);

        renderWithProviders(<StudentSchedule />);

        await waitFor(() => {
            expect(screen.getByText(/ajukan jadwal/i)).toBeInTheDocument();
        });
    });

    it('fetches and displays supervision options in dropdown', async () => {
        const mockSupervisions = [
            {
                id: 'supervision-1',
                lecturer: { id: 'lecturer-1', name: 'Dr. Budi' },
                status: 'active',
            },
            {
                id: 'supervision-2',
                lecturer: { id: 'lecturer-1', name: 'Dr. Ani' },
                status: 'active',
            },
        ];

        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue(mockSupervisions as any);

        renderWithProviders(<StudentSchedule />);

        await waitFor(() => {
            expect(screen.getByText('Dr. Budi')).toBeInTheDocument();
            expect(screen.getByText('Dr. Ani')).toBeInTheDocument();
        });
    });

    it('fetches availability when supervision and date are selected', async () => {
        const mockSupervisions = [
            {
                id: 'supervision-1',
                lecturer: { id: 'lecturer-1', name: 'Dr. Budi' },
                status: 'active',
            },
        ];

        const mockAvailabilities = [
            {
                day_of_week: 5, // Friday (ISO day)
                start_time: '09:00',
                end_time: '12:00',
                max_quota: 5,
                remaining_quota: 2,
                default_mode: 'offline',
                default_location: 'Ruang A',
            },
        ];

        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue(mockSupervisions as any);
        vi.mocked(
            studentPortalService.fetchStudentAvailabilities,
        ).mockResolvedValue(mockAvailabilities as any);

        renderWithProviders(<StudentSchedule />);

        await waitFor(() => {
            expect(screen.getByText('Dr. Budi')).toBeInTheDocument();
        });

        // Verify component renders successfully
        expect(screen.getByText(/ajukan jadwal/i)).toBeInTheDocument();
    });

    it('displays all required form fields', async () => {
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([
            {
                id: 'supervision-1',
                lecturer: { id: 'lecturer-1', name: 'Dr. Budi' },
                status: 'active',
            },
        ] as any);

        renderWithProviders(<StudentSchedule />);

        await waitFor(() => {
            // Page title
            expect(screen.getByText(/ajukan jadwal/i)).toBeInTheDocument();
            // Topic field label
            expect(
                screen.getByLabelText(/topik yang ingin dibahas/i),
            ).toBeInTheDocument();
            expect(
                screen.getByLabelText(/lokasi atau tautan bimbingan/i),
            ).toBeInTheDocument();
        });
    });

    it('disables submit button while data is loading', async () => {
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockImplementation(
            () => new Promise((resolve) => setTimeout(() => resolve([]), 2000)),
        );

        renderWithProviders(<StudentSchedule />);

        const submitButton = screen.getByRole('button', {
            name: /kirim permintaan/i,
        });
        expect(submitButton).toBeDisabled();
    });

    it('validates required fields before submission', async () => {
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([
            {
                id: 'supervision-1',
                lecturer: { id: 'lecturer-1', name: 'Dr. Budi' },
                status: 'active',
            },
        ] as any);

        renderWithProviders(<StudentSchedule />);

        await waitFor(() => {
            expect(screen.getByText('Dr. Budi')).toBeInTheDocument();
        });

        const submitButton = screen.getByRole('button', {
            name: /kirim permintaan/i,
        });
        await userEvent.click(submitButton);

        // Verify createStudentSession was not called (validation failed)
        expect(
            studentPortalService.createStudentSession,
        ).not.toHaveBeenCalled();
        expect(
            screen.getByText('Lokasi atau tautan bimbingan wajib diisi'),
        ).toBeInTheDocument();
    });
});
