import { Head, usePage } from '@inertiajs/react';
import { StudentShell } from '@/domains/student/components/student-shell';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronLeft } from 'lucide-react';
import { Link } from '@inertiajs/react';

type StudentSessionProps = {
    sessionId: string;
};

export default function StudentSession({ sessionId }: StudentSessionProps) {
    const { props } = usePage<any>();
    const userName = props.auth?.user?.name ?? 'Mahasiswa';
    const teamSlug = props.teamSlug ?? '';

    return (
        <>
            <Head title="Detail Sesi Bimbingan" />

            <StudentShell
                userName={userName}
                teamSlug={teamSlug}
                activeTab="schedule"
            >
                <div className="flex-1 space-y-6">
                    {/* Page Header with Back Button */}
                    <div className="flex items-center gap-3">
                        <Link
                            href={`/${teamSlug}/student/schedule`}
                            className="inline-flex items-center justify-center rounded-lg p-2 hover:bg-slate-100"
                        >
                            <ChevronLeft className="size-5 text-slate-600" />
                        </Link>
                        <div>
                            <h2 className="text-heading-h2 font-bold text-navy-900">
                                Detail Sesi Bimbingan
                            </h2>
                            <p className="mt-1 text-sm text-slate-600">
                                Informasi lengkap tentang sesi bimbingan Anda
                            </p>
                        </div>
                    </div>

                    {/* Session Details Card */}
                    <Card className="border border-slate-200 bg-white p-6">
                        <div className="space-y-6">
                            {/* Session ID */}
                            <div className="border-b border-slate-200 pb-4">
                                <h3 className="text-sm font-semibold text-slate-600">
                                    ID Sesi
                                </h3>
                                <p className="mt-2 font-mono text-sm text-navy-900">
                                    {sessionId}
                                </p>
                            </div>

                            {/* Status Badge */}
                            <div>
                                <h3 className="text-sm font-semibold text-slate-600">
                                    Status
                                </h3>
                                <div className="mt-2">
                                    <Badge
                                        variant="outline"
                                        className="bg-amber-50"
                                    >
                                        Menunggu Jadwal
                                    </Badge>
                                </div>
                            </div>

                            {/* Placeholder for Session Details */}
                            <div className="rounded-lg bg-slate-50 p-4">
                                <p className="text-sm text-slate-600">
                                    Detail sesi bimbingan akan ditampilkan di
                                    sini setelah data sesi dimuat dari API.
                                </p>
                            </div>
                        </div>
                    </Card>
                </div>
            </StudentShell>
        </>
    );
}
