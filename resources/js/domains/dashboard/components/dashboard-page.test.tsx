import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders, screen } from '@/test/utils/render';
import Dashboard from '@/pages/dashboard';

const pageState = vi.hoisted(() => ({
    props: {
        auth: {
            user: {
                id: 1,
                name: 'Rina Pratama',
                portal_role: 'mahasiswa' as string | null,
            },
        },
    },
}));

vi.mock('@inertiajs/react', () => ({
    Head: () => null,
<<<<<<< HEAD
    Link: 'a',
    usePage: () => pageState,
    router: { visit: vi.fn(), post: vi.fn() },
=======
    usePage: () => pageState,
    router: { visit: vi.fn() },
>>>>>>> origin/main
}));

describe('Dashboard page', () => {
    beforeEach(() => {
        pageState.props.auth.user = {
            id: 1,
            name: 'Rina Pratama',
            portal_role: 'mahasiswa',
        };
    });

    it('renders the student dashboard for mahasiswa', async () => {
        renderWithProviders(<Dashboard />);

        expect(await screen.findByText('Bimbingan BAB I')).toBeInTheDocument();
        expect(screen.getByText('Halo, Rina')).toBeInTheDocument();
    });

    it('renders the lecturer dashboard for dosen', async () => {
        pageState.props.auth.user.portal_role = 'dosen';
        pageState.props.auth.user.name = 'Dr. Budi Santoso';

        renderWithProviders(<Dashboard />);

        expect(
            await screen.findByRole('region', { name: 'Jadwal hari ini' }),
        ).toBeInTheDocument();
        expect(screen.getAllByText('Portal Bimbingan')).toHaveLength(2);
        expect(
            screen.queryByRole('region', { name: 'Bimbingan terverifikasi' }),
        ).toBeNull();
    });

    it('keeps the fallback dashboard for roles without a portal home', () => {
        pageState.props.auth.user.portal_role = 'admin';

        const { container } = renderWithProviders(<Dashboard />);

        expect(screen.queryByText('Bimbingan terverifikasi')).toBeNull();
        expect(container.querySelector('svg')).not.toBeNull();
    });
});
