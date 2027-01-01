import { createInertiaApp } from '@inertiajs/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { PORTAL_ROLES } from '@/shared/constants/enums';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';
const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // httpClient sudah melakukan retry untuk GET; hindari retry berlapis
            retry: false,
        },
    },
});

void createInertiaApp({
<<<<<<< HEAD
	title: (title) => (title ? `${title} - ${appName}` : appName),
	layout: (name, page) => {
		switch (true) {
			case name === 'auth/login':
				return null;
			case name === 'dashboard': {
				const auth = page.props.auth as
					| { user?: { portal_role?: string | null } }
					| undefined;

				return auth?.user?.portal_role === PORTAL_ROLES.MAHASISWA ||
					auth?.user?.portal_role === PORTAL_ROLES.DOSEN
					? null
					: AppLayout;
			}
			case name.startsWith('lecturer/'):
				return null;
			case name.startsWith('student/'):
				return null;
			case name.startsWith('auth/'):
				return AuthLayout;
			case name.startsWith('settings/'):
			case name.startsWith('teams/'):
				return [AppLayout, SettingsLayout];
			default:
				return AppLayout;
		}
	},
=======
    title: (title) => (title ? `${title} - ${appName}` : appName),
    layout: (name, page) => {
        switch (true) {
            case name === 'auth/login':
                return null;
            case name === 'dashboard': {
                const auth = page.props.auth as
                    | { user?: { portal_role?: string | null } }
                    | undefined;

                return auth?.user?.portal_role === PORTAL_ROLES.MAHASISWA ||
                    auth?.user?.portal_role === PORTAL_ROLES.DOSEN
                    ? null
                    : AppLayout;
            }
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
            case name.startsWith('teams/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
>>>>>>> origin/main
    strictMode: true,
    withApp(app) {
        return (
            <QueryClientProvider client={queryClient}>
                <TooltipProvider delayDuration={0}>
                    {app}
                    <Toaster />
                </TooltipProvider>
            </QueryClientProvider>
        );
    },
    progress: {
        color: '#15325C',
    },
});

// This will set light / dark mode on load...
initializeTheme();
