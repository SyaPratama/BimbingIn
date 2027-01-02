import { Head, Link, usePage } from '@inertiajs/react';
import { FileText, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { StudentConfirmationView } from '@/domains/student/components/student-ui-primitives';
import { useStudentLogbook } from '@/domains/student/hooks/use-student-portal';
import { exportStudentLogbookPdf } from '@/domains/student/services/student-portal-service';
import { logbook as logbookRoute } from '@/routes/student';
import { saveBlobAsFile } from '@/shared/utils/download-blob';
import {
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';

export default function StudentLogbookExport() {
    const { props } = usePage<any>();
    const userName = props.auth?.user?.name ?? props.userName ?? 'Mahasiswa';
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const { data: entries = [], isLoading } = useStudentLogbook();
    const [isDownloading, setIsDownloading] = useState(false);
    const [exported, setExported] = useState(false);

    const safeFileName = `Logbook_Bimbingan_${userName.replace(/[^a-zA-Z0-9]+/g, '') || 'Mahasiswa'}.pdf`;

    const summary = useMemo(() => {
        const verified = entries.filter(
            (e) => e.note?.verification_status === 'verified',
        ).length;
        const revision = entries.filter(
            (e) => e.note?.verification_status === 'revision_needed',
        ).length;
        const waiting = entries.length - verified - revision;
        return { total: entries.length, verified, revision, waiting };
    }, [entries]);

    const logbookHref = logbookRoute({ current_team: teamSlug }).url;

    const handleDownload = async () => {
        if (isDownloading) {
            return;
        }
        setIsDownloading(true);
        try {
            const blob = await exportStudentLogbookPdf();
            saveBlobAsFile(blob, safeFileName);
            setExported(true);
            toast.success('Berkas logbook PDF berhasil diunduh');
        } catch (error) {
            toast.error(getUserFriendlyMessage(handleApiError(error)));
        } finally {
            setIsDownloading(false);
        }
    };

    const todayDate = new Intl.DateTimeFormat('id-ID', {
        timeZone: 'Asia/Jakarta',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(new Date());

    if (exported) {
        return (
            <>
                <Head title="Berkas siap diunduh" />
                <StudentSubpageFrame>
                    <StudentAppBar
                        title="Berkas siap diunduh"
                        backHref={logbookHref}
                    />
                    <StudentConfirmationView
                        tone="success"
                        title="Berkas siap diunduh"
                        description={`${safeFileName} tersimpan di folder Unduhan perangkatmu.`}
                        rows={[
                            {
                                icon: (
                                    <FileText
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label: 'Rincian berkas',
                                value: `PDF dengan QR verifikasi · ${summary.total} sesi bimbingan · ${summary.verified} terverifikasi · dibuat ${todayDate}.`,
                            },
                        ]}
                        primaryAction={{
                            label: 'Kembali ke Logbook',
                            href: logbookHref,
                        }}
                        secondaryAction={{
                            label: 'Ekspor ulang',
                            onClick: () => setExported(false),
                        }}
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    return (
        <>
            <Head title="Ekspor logbook" />
            <StudentSubpageFrame>
                <StudentAppBar title="Ekspor logbook" backHref={logbookHref} />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    <p className="text-sm leading-5 text-[#46566B]">
                        Berkas PDF memuat seluruh catatan sesi yang sudah
                        tersimpan lengkap dengan kop institusi dan QR verifikasi
                        keaslian.
                    </p>

                    {isLoading ? (
                        <Skeleton className="h-[116px] w-full rounded-2xl" />
                    ) : (
                        <section className="flex flex-col gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                            <div className="flex items-start gap-3">
                                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-navy-050 text-xs leading-4 font-semibold text-navy-700">
                                    PDF
                                </span>
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <h2 className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                        {safeFileName}
                                    </h2>
                                    <p className="text-xs leading-4 text-[#5A6A80]">
                                        PDF · QR verifikasi · {summary.total}{' '}
                                        sesi
                                    </p>
                                </div>
                            </div>
                            <p className="text-sm leading-5 text-[#46566B]">
                                {summary.verified} terverifikasi ·{' '}
                                {summary.revision} perlu perbaikan ·{' '}
                                {summary.waiting} menunggu catatan
                            </p>
                        </section>
                    )}

                    <section className="flex flex-col gap-1.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                        <h3 className="text-[15px] leading-6 font-semibold text-[#101B2D]">
                            Sebelum dibagikan
                        </h3>
                        <p className="text-sm leading-5 text-[#46566B]">
                            Periksa kembali catatan berstatus perlu perbaikan.
                            Berkas tetap dapat diunduh untuk arsip pribadi atau
                            syarat administrasi sidang.
                        </p>
                    </section>

                    <div className="flex flex-col gap-3 pt-1">
                        <button
                            type="button"
                            disabled={isDownloading}
                            onClick={() => void handleDownload()}
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 disabled:opacity-60"
                        >
                            {isDownloading ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : null}
                            Unduh PDF
                        </button>
                        <Link
                            href={logbookHref}
                            className="flex h-10 w-full items-center justify-center rounded-full text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050"
                        >
                            Kembali ke Logbook
                        </Link>
                    </div>
                </main>
            </StudentSubpageFrame>
        </>
    );
}
