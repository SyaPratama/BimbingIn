import { Head } from '@inertiajs/react';
import { LecturerApplicationsPage } from '@/domains/lecturer/components/lecturer-applications-page';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

export default function LecturerApplications({
    userName,
    department = null,
    teamSlug,
}: Props) {
    return (
        <>
            <Head title="Pengajuan masuk" />
            <LecturerApplicationsPage
                userName={userName}
                department={department}
                teamSlug={teamSlug}
            />
        </>
    );
}
