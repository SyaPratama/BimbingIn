import { Head } from '@inertiajs/react';
import { LecturerStudentsPage } from '@/domains/lecturer/components/lecturer-students-page';
import type { LecturerStudentTab } from '@/domains/lecturer/utils/lecturer-students-view';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
    initialTab?: LecturerStudentTab;
};

export default function LecturerStudents({
    userName,
    department = null,
    teamSlug,
    initialTab = 'semua',
}: Props) {
    return (
        <>
            <Head title="Mahasiswa bimbingan" />
            <LecturerStudentsPage
                userName={userName}
                department={department}
                teamSlug={teamSlug}
                initialTab={initialTab}
            />
        </>
    );
}
