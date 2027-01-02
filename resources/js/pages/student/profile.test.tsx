import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudentProfile from './profile';
import * as studentPortalService from '@/domains/student/services/student-portal-service';
import type { StudentSupervision } from '@/domains/student/types';
import {
    renderWithProviders,
    screen,
    waitFor,
    within,
} from '@/test/utils/render';

const pageState = vi.hoisted(() => ({
    props: {} as Record<string, any>,
}));

const routerMock = vi.hoisted(() => ({
    post: vi.fn(),
    visit: vi.fn(),
}));

vi.mock('@inertiajs/react', async (importOriginal) => {
    const actual =
        (await importOriginal()) as typeof import('@inertiajs/react');

    return {
        ...actual,
        Head: () => null,
        usePage: () => ({ props: pageState.props }),
        Link: ({ href, children, ...props }: any) => (
            <a href={href} {...props}>
                {children}
            </a>
        ),
        router: routerMock,
    };
});

vi.mock('@/domains/student/services/student-portal-service', () => ({
    cancelStudentSession: vi.fn(),
    createStudentSession: vi.fn(),
    fetchStudentAvailabilities: vi.fn(),
    fetchStudentDocument: vi.fn(),
    fetchStudentDocuments: vi.fn(),
    fetchStudentLogbook: vi.fn(),
    fetchStudentSession: vi.fn(),
    fetchStudentSessions: vi.fn(),
    fetchStudentSupervisions: vi.fn(),
    saveStudentNote: vi.fn(),
    uploadStudentDocument: vi.fn(),
    fetchDocumentVersionBlob: vi.fn(),
}));

const baseUser = {
    name: 'Rina Prasetya',
    email: 'rina.prasetya@student.uty.ac.id',
    identity_number: '5210419001',
    department: 'Informatika',
    is_active: true,
};

const supervision: StudentSupervision = {
    id: 'sup-1',
    student: { id: 'student-1', name: 'Rina Prasetya' },
    lecturer: { id: 'lecturer-1', name: 'Dr. Budi Santoso, M.Kom.' },
    role_type: 'pembimbing_1',
    thesis_title: 'Sistem Informasi Bimbingan',
    academic_period: '2026/2027',
    status: 'active',
};

describe('StudentProfile page', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        pageState.props = {
            auth: { user: { ...baseUser } },
            teamSlug: 'tim-test',
        };
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([supervision]);
    });

    it('renders the student identity card, academic data, and settings', async () => {
        renderWithProviders(<StudentProfile />);

        expect(screen.getByText('Akun mahasiswa')).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { level: 1, name: 'Profil' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Notifikasi' }),
        ).toHaveAttribute('href', '/tim-test/student/notifications');

        const card = screen.getByRole('region', {
            name: 'Kartu mahasiswa',
        });
        expect(
            within(card).getByRole('heading', {
                level: 2,
                name: 'Rina Prasetya',
            }),
        ).toBeInTheDocument();
        expect(within(card).getByText('NIM 5210419001')).toBeInTheDocument();
        expect(within(card).getByText('Mahasiswa aktif')).toBeInTheDocument();
        expect(within(card).getByText('Program studi')).toBeInTheDocument();
        expect(within(card).getByText('Informatika')).toBeInTheDocument();
        expect(within(card).getByText('Angkatan')).toBeInTheDocument();
        expect(within(card).getByText('Semester')).toBeInTheDocument();
        expect(within(card).getAllByText('—')).toHaveLength(2);
        expect(within(card).getByText('RP')).toBeInTheDocument();

        const academic = screen.getByRole('region', {
            name: 'Data akademik',
        });
        expect(within(academic).getByText('Dari SIAKAD')).toBeInTheDocument();
        expect(within(academic).getByText('Program studi')).toBeInTheDocument();
        expect(within(academic).getByText('Informatika')).toBeInTheDocument();
        expect(within(academic).getByText('Nama lengkap')).toBeInTheDocument();
        expect(within(academic).getByText('Rina Prasetya')).toBeInTheDocument();
        expect(within(academic).getByText('Email kampus')).toBeInTheDocument();
        expect(
            within(academic).getByText('rina.prasetya@student.uty.ac.id'),
        ).toBeInTheDocument();

        const settings = screen.getByRole('region', { name: 'Pengaturan' });

        for (const [name, expectedPath] of [
            ['Notifikasi & pengingat', '/student/notifications'],
            ['Keamanan akun', '/settings/security'],
            ['Bantuan & panduan', '/student/help'],
        ]) {
            const link = within(settings).getByRole('link', {
                name: new RegExp(name),
            });

            expect(link).toHaveAttribute(
                'href',
                expect.stringContaining(expectedPath),
            );
        }

        expect(
            screen.getByText('Portal Bimbingan UTY · Versi 1.0.0'),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Data akun disinkronkan dari SIAKAD setiap hari.'),
        ).toBeInTheDocument();
    });

    it('lists supervisor rows with initials and role labels', async () => {
        renderWithProviders(<StudentProfile />);

        const section = screen.getByRole('region', {
            name: 'Dosen pembimbing',
        });
        const row = await within(section).findByRole('link', {
            name: /Dr\. Budi Santoso, M\.Kom\./,
        });

        expect(row).toHaveAttribute(
            'href',
            expect.stringContaining('/student/supervisor'),
        );
        expect(
            within(row).getByText('Dr. Budi Santoso, M.Kom.'),
        ).toBeInTheDocument();
        expect(
            within(row).getByText('Pembimbing 1 · 2026/2027'),
        ).toBeInTheDocument();
        expect(within(row).getByText('BS')).toBeInTheDocument();
    });

    it('shows a placeholder link when there are no supervisors', async () => {
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockResolvedValue([]);

        renderWithProviders(<StudentProfile />);

        expect(
            await screen.findByText(/Belum ada dosen pembimbing\./),
        ).toBeInTheDocument();
    });

    it('shows an error message when supervisor data fails to load', async () => {
        vi.mocked(
            studentPortalService.fetchStudentSupervisions,
        ).mockRejectedValue(new Error('network'));

        renderWithProviders(<StudentProfile />);

        expect(
            await screen.findByText('Gagal memuat data dosen pembimbing.'),
        ).toBeInTheDocument();
    });

    it('shows the inactive badge when the account is not active', async () => {
        pageState.props = {
            auth: { user: { ...baseUser, is_active: false } },
            teamSlug: 'tim-test',
        };

        renderWithProviders(<StudentProfile />);

        const card = screen.getByRole('region', {
            name: 'Kartu mahasiswa',
        });
        expect(within(card).getByText('Akun tidak aktif')).toBeInTheDocument();
        expect(within(card).queryByText('Mahasiswa aktif')).toBeNull();
    });

    it.each([null, 'Unassigned'])(
        'shows a dash when department is %s',
        async (department) => {
            pageState.props = {
                auth: {
                    user: { ...baseUser, department },
                },
                teamSlug: 'tim-test',
            };

            renderWithProviders(<StudentProfile />);

            const card = screen.getByRole('region', {
                name: 'Kartu mahasiswa',
            });
            expect(within(card).getAllByText('—')).toHaveLength(3);

            const academic = screen.getByRole('region', {
                name: 'Data akademik',
            });
            expect(
                within(academic).getAllByText('—').length,
            ).toBeGreaterThanOrEqual(1);
        },
    );

    it('highlights the profile tab and logs out through the logout route', async () => {
        const user = userEvent.setup();

        renderWithProviders(<StudentProfile />);

        const nav = screen.getByRole('navigation', {
            name: 'Navigasi utama',
        });
        expect(within(nav).getByText('Profil')).toHaveAttribute(
            'aria-current',
            'page',
        );
        expect(
            within(nav).getByRole('link', { name: 'Dokumen' }),
        ).toHaveAttribute('href', '/tim-test/student/documents');
        expect(
            within(nav).getByRole('link', { name: 'Beranda' }),
        ).toHaveAttribute('href', '/tim-test/dashboard');

        await user.click(
            screen.getByRole('button', { name: 'Keluar dari akun' }),
        );

        await waitFor(() => {
            expect(routerMock.post).toHaveBeenCalledWith('/logout');
        });
    });
});
