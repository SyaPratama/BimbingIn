import { Head } from '@inertiajs/react';
import { LecturerProfilePage } from '@/domains/lecturer/components/lecturer-profile-page';

type Props = {
    userName: string;
    department?: string | null;
    email: string;
    identityNumber: string | null;
    teamSlug: string;
};

export default function LecturerProfile({
    userName,
    department = null,
    email,
    identityNumber,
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
                teamSlug={teamSlug}
            />
        </>
    );
}
