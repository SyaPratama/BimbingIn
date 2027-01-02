import { Head } from '@inertiajs/react';
import { LecturerDocumentsPage } from '@/domains/lecturer/components/lecturer-documents-page';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

export default function LecturerDocuments({
    userName,
    department = null,
    teamSlug,
}: Props) {
    return (
        <>
            <Head title="Dokumen bimbingan" />
            <LecturerDocumentsPage
                userName={userName}
                department={department}
                teamSlug={teamSlug}
            />
        </>
    );
}
