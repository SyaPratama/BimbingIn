import { Head } from '@inertiajs/react';
import { LecturerLogbookPage } from '@/domains/lecturer/components/lecturer-logbook-page';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

export default function LecturerLogbook({
    userName,
    department = null,
    teamSlug,
}: Props) {
    return (
        <>
            <Head title="Logbook bimbingan" />
            <LecturerLogbookPage
                userName={userName}
                department={department}
                teamSlug={teamSlug}
            />
        </>
    );
}
