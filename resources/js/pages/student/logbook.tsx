import { Head, usePage } from '@inertiajs/react';
import { Spinner } from '@/components/ui/spinner';
import { StudentShell } from '@/domains/student/components/student-shell';
import { useStudentLogbook } from '@/domains/student/hooks/use-student-portal';
import {
    getNoteStatusLabel,
    formatLogbookDate,
} from '@/domains/student/utils/student-session-view';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function StudentLogbook() {
    const { props } = usePage<any>();
    const userName = props.auth?.user?.name ?? 'Mahasiswa';
    const teamSlug = props.teamSlug ?? '';

    const { data: logbookEntries = [], isLoading } = useStudentLogbook();

    if (isLoading) {
        return (
            <StudentShell
                userName={userName}
                teamSlug={teamSlug}
                activeTab="logbook"
            >
                <div className="flex items-center justify-center py-12">
                    <Spinner />
                </div>
            </StudentShell>
        );
    }

    const hasEntries = logbookEntries && logbookEntries.length > 0;

    return (
        <>
            <Head title="Riwayat Sesi Bimbingan" />

            <StudentShell
                userName={userName}
                teamSlug={teamSlug}
                activeTab="logbook"
            >
                <div className="flex-1 space-y-6">
                    {/* Page Header */}
                    <div>
                        <h2 className="text-heading-h2 font-bold text-navy-900">
                            Riwayat Sesi Bimbingan
                        </h2>
                        <p className="mt-1 text-sm text-slate-600">
                            Lihat catatan dan riwayat semua sesi bimbingan Anda
                        </p>
                    </div>

                    {/* Empty State */}
                    {!hasEntries && (
                        <Card className="border border-slate-200 bg-slate-50 p-12 text-center">
                            <div className="space-y-3">
                                <div className="flex justify-center text-4xl">
                                    📋
                                </div>
                                <h3 className="text-lg font-semibold text-slate-900">
                                    Belum Ada Riwayat Sesi Bimbingan
                                </h3>
                                <p className="text-sm text-slate-600">
                                    Catatan sesi bimbingan Anda akan muncul di
                                    sini setelah menyelesaikan sesi yang telah
                                    disetujui dosen.
                                </p>
                            </div>
                        </Card>
                    )}

                    {/* Logbook Entries List */}
                    {hasEntries && (
                        <div className="space-y-4">
                            {logbookEntries.map((entry: any) => (
                                <Card
                                    key={entry.session_id}
                                    className="border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                                >
                                    <div className="space-y-3">
                                        {/* Header: Date & Status */}
                                        <div className="flex items-start justify-between gap-4">
                                            <div>
                                                <p className="text-xs font-semibold text-slate-500 uppercase">
                                                    Tanggal Sesi
                                                </p>
                                                <p className="mt-1 text-sm font-medium text-slate-900">
                                                    {formatLogbookDate(
                                                        entry.scheduled_at,
                                                    )}
                                                </p>
                                            </div>
                                            <Badge
                                                variant={
                                                    entry.note
                                                        ?.verification_status ===
                                                    'verified'
                                                        ? 'default'
                                                        : entry.note
                                                                ?.verification_status ===
                                                            'submitted'
                                                          ? 'secondary'
                                                          : 'outline'
                                                }
                                            >
                                                {getNoteStatusLabel(
                                                    entry.note
                                                        ?.verification_status ??
                                                        'draft',
                                                )}
                                            </Badge>
                                        </div>

                                        {/* Discussion Summary */}
                                        <div>
                                            <p className="text-xs font-semibold text-slate-500 uppercase">
                                                Ringkasan Diskusi
                                            </p>
                                            <p className="mt-1 leading-relaxed text-slate-900">
                                                {entry.note
                                                    ?.discussion_summary || '—'}
                                            </p>
                                        </div>

                                        {/* Next Action Plan */}
                                        <div>
                                            <p className="text-xs font-semibold text-slate-500 uppercase">
                                                Rencana Aksi Selanjutnya
                                            </p>
                                            <p className="mt-1 leading-relaxed text-slate-900">
                                                {entry.note?.next_action_plan ||
                                                    '—'}
                                            </p>
                                        </div>

                                        {/* Status Info */}
                                        {entry.note?.verification_status ===
                                            'verified' && (
                                            <div className="border-t border-slate-200 pt-3">
                                                <p className="text-xs font-medium text-green-700">
                                                    ✓ Catatan ini telah
                                                    diverifikasi oleh dosen
                                                </p>
                                            </div>
                                        )}

                                        {entry.note?.verification_status ===
                                            'revision_needed' && (
                                            <div className="border-t border-slate-200 pt-3">
                                                <p className="text-xs font-medium text-amber-700">
                                                    ⚠ Dosen meminta revisi
                                                    catatan ini
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </StudentShell>
        </>
    );
}
