import { http, HttpResponse } from 'msw';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { server } from '@/test/setup';
import { mockNotifications } from '@/test/mocks/data';
import { renderWithProviders, screen, within } from '@/test/utils/render';
import { NotificationsButton } from './notifications-dialog';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

describe('NotificationsButton & NotificationsDialog', () => {
    it('loads notifications, filters unread, marks one read, and marks all read', async () => {
        const readCalls: string[] = [];
        let markAllCalls = 0;

        server.use(
            http.patch(
                `${API_BASE}/api/v1/notifications/:notificationId/read`,
                ({ params }) => {
                    readCalls.push(String(params.notificationId));
                    return HttpResponse.json({
                        success: true,
                        message: 'Notification marked as read.',
                        data: {},
                        meta: { timestamp: new Date().toISOString() },
                    });
                },
            ),
            http.patch(`${API_BASE}/api/v1/notifications/read-all`, () => {
                markAllCalls += 1;
                return HttpResponse.json({
                    success: true,
                    message: 'Notifications marked as read.',
                    data: {},
                    meta: { timestamp: new Date().toISOString() },
                });
            }),
        );

        renderWithProviders(<NotificationsButton unreadCount={2} />);

        await userEvent.click(
            screen.getByRole('button', { name: '2 notifikasi belum dibaca' }),
        );

        const dialog = await screen.findByRole('dialog', {
            name: 'Notifikasi',
        });
        expect(
            await within(dialog).findByText(
                'Catatan bimbingan menunggu verifikasi',
            ),
        ).toBeInTheDocument();
        expect(
            within(dialog).getByText('2 notifikasi belum dibaca.'),
        ).toBeInTheDocument();
        expect(
            within(dialog).getByRole('tab', { name: 'Semua (3)' }),
        ).toBeInTheDocument();
        expect(
            within(dialog).getByRole('tab', { name: 'Belum dibaca (2)' }),
        ).toBeInTheDocument();

        await userEvent.click(
            within(dialog).getByRole('tab', { name: 'Belum dibaca (2)' }),
        );
        expect(
            within(dialog).queryByText('Status sesi bimbingan diperbarui'),
        ).not.toBeInTheDocument();

        await userEvent.click(
            within(dialog).getByRole('button', {
                name: 'Tandai dibaca: Catatan bimbingan menunggu verifikasi',
            }),
        );
        expect(
            await within(dialog).findByText('1 notifikasi belum dibaca.'),
        ).toBeInTheDocument();
        expect(readCalls).toEqual([mockNotifications[0].id]);

        await userEvent.click(
            within(dialog).getByRole('button', {
                name: 'Tandai semua dibaca',
            }),
        );
        expect(
            await within(dialog).findByText('Semua notifikasi sudah dibaca.'),
        ).toBeInTheDocument();
        expect(markAllCalls).toBe(1);
        expect(
            within(dialog).getByText('Tidak ada notifikasi belum dibaca.'),
        ).toBeInTheDocument();
        expect(
            within(dialog).getByRole('button', {
                name: 'Tandai semua dibaca',
            }),
        ).toBeDisabled();
    });

    it('shows error state and retries when loading notifications fails', async () => {
        let calls = 0;
        server.use(
            http.get(`${API_BASE}/api/v1/notifications`, () => {
                calls += 1;
                return calls === 1
                    ? HttpResponse.json(
                          { success: false, message: 'Server error' },
                          { status: 400 },
                      )
                    : HttpResponse.json({
                          success: true,
                          message: 'Notifications retrieved.',
                          data: { notifications: [] },
                          meta: { timestamp: new Date().toISOString() },
                      });
            }),
        );

        renderWithProviders(<NotificationsButton label="Notifikasi" />);
        await userEvent.click(
            screen.getByRole('button', { name: 'Notifikasi' }),
        );

        const dialog = await screen.findByRole('dialog', {
            name: 'Notifikasi',
        });
        expect(
            await within(dialog).findByText('Gagal memuat notifikasi'),
        ).toBeInTheDocument();

        await userEvent.click(
            within(dialog).getByRole('button', { name: 'Coba lagi' }),
        );
        expect(
            await within(dialog).findByText('Belum ada notifikasi.'),
        ).toBeInTheDocument();
        expect(calls).toBe(2);
    });
});
