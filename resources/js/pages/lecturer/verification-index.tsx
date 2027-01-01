import { Head } from '@inertiajs/react';
import { LecturerVerificationQueuePage } from '@/domains/lecturer/components/lecturer-verification-queue-page';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

export default function LecturerVerificationIndex({
    userName,
    department = null,
    teamSlug,
}: Props) {
    return (
        <>
            <Head title="Antrean verifikasi" />
            <LecturerVerificationQueuePage
                userName={userName}
                department={department}
                teamSlug={teamSlug}
            />
        </>
    );
}
