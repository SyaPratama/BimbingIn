import { Head } from '@inertiajs/react';
import { LecturerVerificationPage } from '@/domains/lecturer/components/lecturer-verification-page';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
    noteId: string;
};

export default function LecturerVerification({
    userName,
    department = null,
    teamSlug,
    noteId,
}: Props) {
    return (
        <>
            <Head title="Verifikasi catatan" />
            <LecturerVerificationPage
                userName={userName}
                department={department}
                teamSlug={teamSlug}
                noteId={noteId}
            />
        </>
    );
}
