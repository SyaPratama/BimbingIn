import { Head } from '@inertiajs/react';
import { LecturerProfilePage } from '@/domains/lecturer/components/lecturer-profile-page';

type Props = {
    userName: string;
    department?: string | null;
    email: string;
    identityNumber: string | null;
    expertise?: string | null;
    supervisionQuota?: number;
    minimumSessions?: number;
    teamSlug: string;
};

export default function LecturerProfile({
    userName,
    department = null,
    email,
    identityNumber,
    expertise = null,
    supervisionQuota = 8,
    minimumSessions = 8,
    teamSlug,
}: Props) {
    return (
        <>
            <Head title="Profil dosen" />
            <LecturerProfilePage
                userName={userName}
                department={department}
                email={email}
                identityNumber={identityNumber}
                expertise={expertise}
                supervisionQuota={supervisionQuota}
                minimumSessions={minimumSessions}
                teamSlug={teamSlug}
            />
        </>
    );
}
