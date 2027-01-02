import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { server } from '@/test/setup';
import { renderWithProviders, screen } from '@/test/utils/render';
import type { LecturerStudent } from '@/shared/types/api';
import { LecturerProfilePage } from './lecturer-profile-page';

const routerPost = vi.hoisted(() => vi.fn());

vi.mock('@inertiajs/react', () => ({
    router: { post: routerPost },
    Link: 'a',
}));

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const students: LecturerStudent[] = [
    {
        supervision_id: 'supervision-1',
        student: {
            id: 'student-1',
            name: 'Siti Rahmawati',
            identity_number: '5210419008',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Sistem Informasi Bimbingan',
        verified_sessions: 3,
        last_guidance_at: '2026-12-10T09:00:00+07:00',
        is_passive: false,
    },
    {
        supervision_id: 'supervision-2',
        student: {
            id: 'student-2',
            name: 'Rina Prasetya',
            identity_number: '5210419011',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Analisis Data',
        verified_sessions: 2,
        last_guidance_at: '2026-12-08T09:00:00+07:00',
        is_passive: false,
    },
    {
        supervision_id: 'supervision-3',
        student: {
            id: 'student-3',
            name: 'Dimas Prakoso',
            identity_number: '5210419012',
        },
        role_type: 'pembimbing_1',
        thesis_title: 'Aplikasi Web',
        verified_sessions: 1,
        last_guidance_at: '2026-11-05T09:00:00+07:00',
        is_passive: true,
    },
];

const respond = (data: unknown) =>
    HttpResponse.json({
        success: true,
        message: 'OK',
        data,
        meta: { timestamp: '2026-12-14T01:00:00Z' },
    });

const serveProfileData = () => {
    server.use(
        http.get(`${API_BASE}/api/v1/lecturer/students`, () =>
            respond({ students, total: students.length }),
        ),
        http.get(`${API_BASE}/api/v1/lecturer/logbook`, () => respond([])),
    );
};

const renderPage = () =>
    renderWithProviders(
        <LecturerProfilePage
            userName="Dr. Budi Santoso"
            department="Informatika"
            email="budi.santoso@uty.ac.id"
            identityNumber="05123401"
            expertise="Kecerdasan Buatan"
            supervisionQuota={12}
            minimumSessions={8}
            teamSlug="tim-riset"
        />,
    );

describe('LecturerProfilePage', () => {
    beforeEach(() => {
        routerPost.mockReset();
        serveProfileData();
    });

    it('shows account details, counts all active students toward quota, and saves via API', async () => {
        let receivedPayload: unknown = null;
        server.use(
            http.patch(
                `${API_BASE}/api/v1/lecturer/profile`,
                async ({ request }) => {
                    receivedPayload = await request.json();
                    return respond({
                        id: 'lecturer-uuid',
                        name: 'Dr. Budi Santoso',
                        department: 'Informatika',
                        ...(receivedPayload as Record<string, unknown>),
                    });
                },
            ),
        );

        renderPage();

        expect(
            await screen.findByRole('heading', { name: 'Profil dosen' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { name: 'Dr. Budi Santoso' }),
        ).toBeInTheDocument();
        expect(screen.getByText('05123401')).toBeInTheDocument();
        expect(screen.getByText('budi.santoso@uty.ac.id')).toBeInTheDocument();
        expect(
            screen.getByText('H-1 dan 1 jam sebelum sesi'),
        ).toBeInTheDocument();
        // Semua 3 mahasiswa aktif (termasuk 1 pasif) memakan kuota dosen
        expect(
            await screen.findByText('3 dari 12 · 9 slot tersisa'),
        ).toBeInTheDocument();
        expect(screen.queryByText(/Prototipe lokal/)).not.toBeInTheDocument();

        await userEvent.clear(
            screen.getByRole('textbox', { name: 'Bidang keahlian' }),
        );
        await userEvent.type(
            screen.getByRole('textbox', { name: 'Bidang keahlian' }),
            'Sistem Informasi',
        );
        await userEvent.clear(
            screen.getByRole('spinbutton', { name: 'Kuota maksimal' }),
        );
        await userEvent.type(
            screen.getByRole('spinbutton', { name: 'Kuota maksimal' }),
            '15',
        );
        await userEvent.clear(
            screen.getByRole('spinbutton', {
                name: 'Minimal sesi terverifikasi',
            }),
        );
        await userEvent.type(
            screen.getByRole('spinbutton', {
                name: 'Minimal sesi terverifikasi',
            }),
            '10',
        );
        await userEvent.click(
            screen.getByRole('button', { name: 'Simpan kuota' }),
        );

        expect(await screen.findByRole('status')).toHaveTextContent(
            'Profil, bidang keahlian, dan kuota bimbingan berhasil disimpan.',
        );
        expect(receivedPayload).toEqual({
            expertise: 'Sistem Informasi',
            supervision_quota: 15,
            minimum_sessions: 10,
        });
        expect(
            screen.getByText('3 dari 15 · 12 slot tersisa'),
        ).toBeInTheDocument();

        expect(
            screen.getByRole('button', { name: 'Buka notifikasi' }),
        ).toBeEnabled();
        expect(
            screen.getByRole('link', { name: 'Keamanan & 2FA' }),
        ).toHaveAttribute('href', '/settings/security');
        expect(
            screen.getByRole('link', { name: 'Buka profil dosen' }),
        ).toHaveAttribute('href', '/tim-riset/lecturer/profile');

        await userEvent.click(
            screen.getByRole('button', { name: 'Keluar dari portal' }),
        );
        expect(routerPost).toHaveBeenCalledWith('/logout');
    });
});
