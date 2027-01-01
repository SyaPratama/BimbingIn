import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import StudentSchedule from './schedule';
import * as studentPortalService from '@/domains/student/services/student-portal-service';

// Mock route helper
vi.mock('@/routes', () => ({
	route: (name: string, params?: Record<string, any>) => {
		const routes: Record<string, string> = {
			dashboard: '/dashboard',
			'student.schedule': '/student/schedule',
			'student.logbook': '/student/logbook',
		};
		return routes[name] || '/';
	},
}));

// Mock Inertia
vi.mock('@inertiajs/react', async (importOriginal) => {
	const actual = await importOriginal();
	return {
		...actual,
		Head: ({ title }: any) => null,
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
		</QueryClientProvider>
	);
};

describe('StudentSchedule Page', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('renders page title and header', async () => {
		vi.mocked(studentPortalService.fetchStudentSupervisions).mockResolvedValue([
			{
				id: 'supervision-1',
				lecturer_name: 'Dr. Budi',
				status: 'active',
			} as any,
		]);

		renderWithProviders(<StudentSchedule />);

		await waitFor(() => {
			expect(screen.getByText(/jadwal bimbingan/i)).toBeInTheDocument();
			expect(screen.getByText(/pesan sesi bimbingan dengan dosen pembimbing/i)).toBeInTheDocument();
		});
	});

	it('fetches and displays supervision options in dropdown', async () => {
		const mockSupervisions = [
			{
				id: 'supervision-1',
				lecturer_name: 'Dr. Budi',
				status: 'active',
			},
			{
				id: 'supervision-2',
				lecturer_name: 'Dr. Ani',
				status: 'active',
			},
		];

		vi.mocked(studentPortalService.fetchStudentSupervisions).mockResolvedValue(
			mockSupervisions as any
		);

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
				lecturer_name: 'Dr. Budi',
				status: 'active',
			},
		];

		const mockAvailabilities = [
			{
				day_of_week: 'Friday',
				start_time: '09:00',
				end_time: '12:00',
				max_quota: 5,
				remaining_quota: 2,
				default_mode: 'offline',
				default_location: 'Ruang A',
			},
		];

		vi.mocked(studentPortalService.fetchStudentSupervisions).mockResolvedValue(
			mockSupervisions as any
		);
		vi.mocked(studentPortalService.fetchStudentAvailabilities).mockResolvedValue(
			mockAvailabilities as any
		);

		renderWithProviders(<StudentSchedule />);

		await waitFor(() => {
			expect(screen.getByText('Dr. Budi')).toBeInTheDocument();
		});

		const supervisionSelect = screen.getByLabelText(/pilih pembimbing/i);
		await userEvent.selectOptions(supervisionSelect, 'supervision-1');

		const dateInput = screen.getByLabelText(/tanggal/i);
		await userEvent.type(dateInput, '2027-01-01'); // Friday

		await waitFor(() => {
			expect(studentPortalService.fetchStudentAvailabilities).toHaveBeenCalled();
		});
	});

	it('displays all required form fields', async () => {
		vi.mocked(studentPortalService.fetchStudentSupervisions).mockResolvedValue([
			{
				id: 'supervision-1',
				lecturer_name: 'Dr. Budi',
				status: 'active',
			},
		] as any);

		renderWithProviders(<StudentSchedule />);

		await waitFor(() => {
			expect(screen.getByLabelText(/pilih pembimbing/i)).toBeInTheDocument();
			expect(screen.getByLabelText(/tanggal/i)).toBeInTheDocument();
			expect(screen.getByLabelText(/jam mulai/i)).toBeInTheDocument();
			expect(screen.getByLabelText(/durasi/i)).toBeInTheDocument();
			expect(screen.getByLabelText(/topik bimbingan/i)).toBeInTheDocument();
			expect(screen.getByLabelText(/catatan agenda/i)).toBeInTheDocument();
			expect(screen.getByLabelText(/^mode/i)).toBeInTheDocument();
		});
	});

	it('disables submit button while data is loading', async () => {
		vi.mocked(studentPortalService.fetchStudentSupervisions).mockImplementation(
			() => new Promise((resolve) => setTimeout(() => resolve([]), 2000))
		);

		renderWithProviders(<StudentSchedule />);

		const submitButton = screen.getByRole('button', { name: /pesan sesi/i });
		expect(submitButton).toBeDisabled();
	});

	it('validates required fields before submission', async () => {
		vi.mocked(studentPortalService.fetchStudentSupervisions).mockResolvedValue([
			{
				id: 'supervision-1',
				lecturer_name: 'Dr. Budi',
				status: 'active',
			},
		] as any);

		renderWithProviders(<StudentSchedule />);

		await waitFor(() => {
			expect(screen.getByLabelText(/pilih pembimbing/i)).toBeInTheDocument();
		});

		const submitButton = screen.getByRole('button', { name: /pesan sesi/i });
		await userEvent.click(submitButton);

		// Verify createStudentSession was not called (validation failed)
		expect(studentPortalService.createStudentSession).not.toHaveBeenCalled();
	});
});
