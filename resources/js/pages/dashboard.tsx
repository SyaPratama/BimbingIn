import { Head, usePage } from '@inertiajs/react';
import { useState } from 'react';
import PendingInvitationsModal from '@/components/pending-invitations-modal';
import { PlaceholderPattern } from '@/components/ui/placeholder-pattern';
import { LecturerDashboard } from '@/domains/dashboard/components/lecturer-dashboard';
import { StudentDashboard } from '@/domains/dashboard/components/student-dashboard';
import { PORTAL_ROLES } from '@/shared/constants/enums';
import { dashboard } from '@/routes';
import type { DashboardInvitation } from '@/types';

type Props = {
    pendingInvitations?: DashboardInvitation[];
};

export default function Dashboard({ pendingInvitations = [] }: Props) {
<<<<<<< HEAD
    const { auth, currentTeam } = usePage().props;
=======
    const { auth } = usePage().props;
>>>>>>> origin/main
    const isStudent = auth.user.portal_role === PORTAL_ROLES.MAHASISWA;
    const isLecturer = auth.user.portal_role === PORTAL_ROLES.DOSEN;
    const [showInvitations, setShowInvitations] = useState(
        pendingInvitations.length > 0,
    );

    return (
        <>
            <Head title={isStudent || isLecturer ? 'Beranda' : 'Dashboard'} />
            <PendingInvitationsModal
                invitations={pendingInvitations}
                open={pendingInvitations.length > 0 && showInvitations}
                onOpenChange={setShowInvitations}
            />
            {isStudent ? (
<<<<<<< HEAD
                <StudentDashboard userName={auth.user.name} teamSlug={currentTeam?.slug ?? ''} />
=======
                <StudentDashboard userName={auth.user.name} />
>>>>>>> origin/main
            ) : isLecturer ? (
                <LecturerDashboard
                    userName={auth.user.name}
                    department={
                        typeof auth.user.department === 'string'
                            ? auth.user.department
                            : null
                    }
<<<<<<< HEAD
                    teamSlug={currentTeam?.slug ?? ''}
=======
>>>>>>> origin/main
                />
            ) : (
                <div className="flex h-full flex-1 flex-col gap-4 overflow-x-auto rounded-xl p-4">
                    <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                        <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                            <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                        </div>
                        <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                            <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                        </div>
                        <div className="relative aspect-video overflow-hidden rounded-xl border border-sidebar-border/70 dark:border-sidebar-border">
                            <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                        </div>
                    </div>
                    <div className="relative min-h-[100vh] flex-1 overflow-hidden rounded-xl border border-sidebar-border/70 md:min-h-min dark:border-sidebar-border">
                        <PlaceholderPattern className="absolute inset-0 size-full stroke-neutral-900/20 dark:stroke-neutral-100/20" />
                    </div>
                </div>
            )}
        </>
    );
}

Dashboard.layout = (props: { currentTeam?: { slug: string } | null }) => ({
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: props.currentTeam ? dashboard(props.currentTeam.slug) : '/',
        },
    ],
});
