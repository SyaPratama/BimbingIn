import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import StudentLogbook from './logbook';
import * as studentPortalService from '@/domains/student/services/student-portal-service';

// Mock route helper
vi.mock('@/routes', () => ({
	route: (name: string, params?: Record<string, any>) => '/student/logbook',
}));

// Mock Inertia
vi.mock('@inertiajs/react', async (importOriginal) => {
	const actual = await importOriginal();
	return {
		...actual,
		Head: ({ title }: any) => null,
		usePage: () => ({
			props: {
				auth: { user: { name: 'Mahasiswa Test' } },
				current_team: { slug: 'tim-test' },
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

// Mock services
vi.mock('@/domains/student/services/student-portal-service', () => ({
	fetchStudentLogbook: vi.fn(),
}));

const renderWithProviders = (component: React.ReactElement) => {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
	});
	return render(
		<QueryClientProvider client={queryClient}>{component}</QueryClientProvider>
	);
};

describe('StudentLogbook Page', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('renders page title and header', async () => {
		vi.mocked(studentPortalService.fetchStudentLogbook).mockResolvedValue([]);

		renderWithProviders(<StudentLogbook />);

		await waitFor(() => {
			expect(
				screen.getByRole('heading', { level: 2, name: /riwayat sesi bimbingan/i })
			).toBeInTheDocument();
		});
	});

	it('displays empty state when no logbook entries exist', async () => {
		vi.mocked(studentPortalService.fetchStudentLogbook).mockResolvedValue([]);

		renderWithProviders(<StudentLogbook />);

		await waitFor(() => {
			expect(
				screen.getByText(/belum ada riwayat sesi bimbingan/i)
			).toBeInTheDocument();
		});
	});

	it('fetches and displays logbook entries', async () => {
		const mockLogbook = [
			{
				id: 'logbook-1',
				session_id: 'session-1',
				discussion_summary: 'Diskusi proposal skripsi',
				next_action_plan: 'Revisi bab 1',
				status: 'verified',
				created_at: '2027-01-01T10:00:00+07:00',
			},
			{
				id: 'logbook-2',
				session_id: 'session-2',
				discussion_summary: 'Konsultasi metodologi',
				next_action_plan: 'Lihat referensi jurnal',
				status: 'submitted',
				created_at: '2026-12-25T14:30:00+07:00',
			},
		];

		vi.mocked(studentPortalService.fetchStudentLogbook).mockResolvedValue(
			mockLogbook as any
		);

		renderWithProviders(<StudentLogbook />);

		await waitFor(() => {
			expect(screen.getByText('Diskusi proposal skripsi')).toBeInTheDocument();
			expect(screen.getByText('Konsultasi metodologi')).toBeInTheDocument();
		});
	});

	it('displays logbook entry status badges', async () => {
		const mockLogbook = [
			{
				id: 'logbook-1',
				session_id: 'session-1',
				discussion_summary: 'Diskusi proposal',
				next_action_plan: 'Revisi',
				status: 'verified',
				created_at: '2027-01-01T10:00:00+07:00',
			},
		];

		vi.mocked(studentPortalService.fetchStudentLogbook).mockResolvedValue(
			mockLogbook as any
		);

		renderWithProviders(<StudentLogbook />);

		await waitFor(() => {
			expect(screen.getByText(/terverifikasi/i)).toBeInTheDocument();
		});
	});

	it('displays logbook entry dates formatted correctly', async () => {
		const mockLogbook = [
			{
				id: 'logbook-1',
				session_id: 'session-1',
				discussion_summary: 'Diskusi',
				next_action_plan: 'Aksi',
				status: 'submitted',
				created_at: '2027-01-15T14:30:00+07:00',
			},
		];

		vi.mocked(studentPortalService.fetchStudentLogbook).mockResolvedValue(
			mockLogbook as any
		);

		renderWithProviders(<StudentLogbook />);

		await waitFor(() => {
			// Should display formatted date
			expect(screen.getByText(/15 januari 2027/i)).toBeInTheDocument();
		});
	});
});
