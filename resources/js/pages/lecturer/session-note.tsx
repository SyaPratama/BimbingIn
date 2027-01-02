import { Head } from '@inertiajs/react';
import { LecturerSessionNotePage } from '@/domains/lecturer/components/lecturer-session-note-page';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
    sessionId: string;
};

export default function LecturerSessionNote({
    userName,
    department = null,
    teamSlug,
    sessionId,
}: Props) {
    return (
        <>
            <Head title="Isi catatan sesi" />
            <LecturerSessionNotePage
                userName={userName}
                department={department}
                teamSlug={teamSlug}
                sessionId={sessionId}
            />
        </>
    );
}
