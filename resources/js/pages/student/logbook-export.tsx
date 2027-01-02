import { Head, Link, usePage } from '@inertiajs/react';
import { FileText } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { StudentConfirmationView } from '@/domains/student/components/student-ui-primitives';
import { useStudentLogbook } from '@/domains/student/hooks/use-student-portal';
import {
    formatLogbookDate,
    getNoteStatusLabel,
} from '@/domains/student/utils/student-session-view';
import { logbook as logbookRoute } from '@/routes/student';
import { saveBlobAsFile } from '@/shared/utils/download-blob';

export default function StudentLogbookExport() {
    const { props } = usePage<any>();
    const userName = props.auth?.user?.name ?? props.userName ?? 'Mahasiswa';
    const identityNumber = props.auth?.user?.identity_number ?? '—';
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const { data: entries = [], isLoading } = useStudentLogbook();
    const [exported, setExported] = useState(false);

    const safeFileName = `Logbook_Bimbingan_${userName.replace(/[^a-zA-Z0-9]+/g, '') || 'Mahasiswa'}.html`;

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

    const handleDownload = () => {
        const rowsHtml = entries
            .map(
                (entry, idx) => `
                <tr>
                    <td>${idx + 1}</td>
                    <td>${formatLogbookDate(entry.scheduled_at)}</td>
                    <td>${entry.topic}</td>
                    <td>${entry.note?.discussion_summary ?? '-'}</td>
                    <td>${entry.note?.next_action_plan ?? '-'}</td>
                    <td>${getNoteStatusLabel(entry.note?.verification_status ?? 'draft')}</td>
                </tr>`,
            )
            .join('');

        const docHtml = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>Logbook Bimbingan - ${userName}</title>
<style>
  body { font-family: Arial, sans-serif; color: #101B2D; margin: 24px; }
  h1 { color: #0B1F3A; margin-bottom: 4px; }
  p.meta { color: #46566B; margin-top: 0; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
  th, td { border: 1px solid #DCE3EC; padding: 8px; text-align: left; vertical-align: top; }
  th { background: #F1F5FB; color: #0B1F3A; }
</style>
</head>
<body>
  <h1>Logbook Bimbingan Mahasiswa</h1>
  <p class="meta">Nama: ${userName} · NIM: ${identityNumber} · Total sesi: ${summary.total} (${summary.verified} terverifikasi)</p>
  <table>
    <thead>
      <tr>
        <th>No</th><th>Tanggal</th><th>Topik</th><th>Ringkasan Diskusi</th><th>Tindak Lanjut</th><th>Status</th>
      </tr>
    </thead>
    <tbody>${rowsHtml || '<tr><td colspan="6">Belum ada catatan sesi bimbingan.</td></tr>'}</tbody>
  </table>
</body>
</html>`;

        const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
        saveBlobAsFile(blob, safeFileName);
        setExported(true);
        toast.success('Berkas logbook berhasil diunduh');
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
                                value: `${summary.total} sesi bimbingan · ${summary.verified} terverifikasi · dibuat ${todayDate}.`,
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
                        Berkas memuat seluruh catatan sesi bimbingan yang sudah
                        tersimpan dan siap dicetak sebagai PDF.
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
                                        Logbook_Bimbingan_
                                        {userName.replace(/[^a-zA-Z0-9]+/g, '')}
                                        .pdf
                                    </h2>
                                    <p className="text-xs leading-4 text-[#5A6A80]">
                                        Siap cetak PDF · {summary.total} sesi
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
                            Berkas tetap dapat diunduh untuk arsip pribadi.
                        </p>
                    </section>

                    <div className="flex flex-col gap-3 pt-1">
                        <button
                            type="button"
                            onClick={handleDownload}
                            className="flex h-12 w-full items-center justify-center rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700"
                        >
                            Unduh Logbook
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
