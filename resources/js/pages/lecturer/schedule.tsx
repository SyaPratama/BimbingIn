import { Head } from '@inertiajs/react';
import { LecturerSchedulePage } from '@/domains/lecturer/components/lecturer-schedule-page';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

export default function LecturerSchedule({
    userName,
    department = null,
    teamSlug,
}: Props) {
    return (
        <>
            <Head title="Jadwal bimbingan" />
            <LecturerSchedulePage
                userName={userName}
                department={department}
                teamSlug={teamSlug}
            />
        </>
    );
}
