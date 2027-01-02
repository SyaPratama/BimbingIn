import { Link } from '@inertiajs/react';
import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import {
    useLecturerVerification,
    useUnlockGuidanceNote,
    useVerifyGuidanceNote,
} from '../hooks/use-lecturer-portal';
import { AppError, ERROR_CODES } from '@/shared/types/errors';
import {
    buildLecturerVerificationView,
    type LecturerVerificationStatusTone,
} from '../utils/lecturer-verification-view';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
    noteId: string;
};

const STATUS_CHIP_TONE: Record<LecturerVerificationStatusTone, string> = {
    neutral: 'bg-navy-100 text-navy-800',
    warning: 'bg-[#FFF3D6] text-warning',
    success: 'bg-[#E7F6EE] text-[#1E7A4C]',
    info: 'bg-navy-100 text-navy-800',
};

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat verifikasi catatan"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8"
    >
        <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64 bg-navy-050" />
            <Skeleton className="h-5 w-80 max-w-full bg-navy-050" />
        </div>
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Skeleton className="h-[360px] rounded-2xl bg-navy-050" />
            <Skeleton className="h-[240px] rounded-2xl bg-navy-050" />
        </div>
    </main>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
        >
            <h2 className="type-heading-h3 text-navy-900">
                Gagal memuat verifikasi catatan
            </h2>
            <p className="text-sm leading-5 text-[#5A6A80]">
                Periksa koneksi lalu coba lagi.
            </p>
            <button
                type="button"
                onClick={onRetry}
                className="mt-1 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
            >
                Coba lagi
            </button>
        </section>
    </main>
);

const NotFoundState = ({ backHref }: { backHref: string }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl">
            <h2 className="type-heading-h3 text-navy-900">
                Catatan tidak ditemukan
            </h2>
            <p className="text-sm leading-5 text-[#5A6A80]">
                Catatan ini tidak ada di logbook bimbingan Anda atau sudah tidak
                tersedia.
            </p>
            <Link
                href={backHref}
                className="mt-1 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
                Kembali ke mahasiswa bimbingan
            </Link>
        </section>
    </main>
);

export const LecturerVerificationPage = ({
    userName,
    department = null,
    teamSlug,
    noteId,
}: Props) => {
    const [feedback, setFeedback] = useState('');
    const [feedbackError, setFeedbackError] = useState<string | null>(null);
    const [unlockOpen, setUnlockOpen] = useState(false);
    const [unlockReason, setUnlockReason] = useState('');
    const [unlockError, setUnlockError] = useState<string | null>(null);
    const [unlockSuccess, setUnlockSuccess] = useState<string | null>(null);
    const { data, isPending, isError, error, refetch } =
        useLecturerVerification(noteId);
    const verifyMutation = useVerifyGuidanceNote(noteId);
    const unlockMutation = useUnlockGuidanceNote(noteId);
    const initials = getLecturerInitials(userName);
    const roleLabel = getLecturerRoleLabel(department);
    const backHref = `/${teamSlug}/lecturer/students`;

    if (isPending) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="verifikasi"
            >
                <LoadingState />
            </LecturerShell>
        );
    }

    if (isError || !data) {
        const notFound =
            error instanceof AppError &&
            (error.code === ERROR_CODES.RESOURCE_NOT_FOUND ||
                error.statusCode === 404);

        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="verifikasi"
            >
                {notFound ? (
                    <NotFoundState backHref={backHref} />
                ) : (
                    <ErrorState onRetry={() => void refetch()} />
                )}
            </LecturerShell>
        );
    }

    const view = buildLecturerVerificationView({
        entry: data.entry,
        student: data.student,
        logbook: data.logbook,
    });

    const submitDecision = (decision: 'verified' | 'revision_needed') => {
        const trimmed = feedback.trim();

        if (decision === 'revision_needed' && !trimmed) {
            setFeedbackError('Umpan balik wajib diisi untuk meminta revisi.');
            return;
        }

        setFeedbackError(null);
        setUnlockSuccess(null);
        verifyMutation.mutate({
            decision,
            feedback: trimmed || undefined,
        });
    };

    const submitUnlock = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const trimmed = unlockReason.trim();
        if (!trimmed) {
            setUnlockError('Alasan wajib diisi untuk membuka kunci catatan.');
            return;
        }

        setUnlockError(null);
        try {
            await unlockMutation.mutateAsync(trimmed);
            setUnlockOpen(false);
            setUnlockReason('');
            setUnlockSuccess(
                'Kunci catatan dibuka dan dikembalikan ke status perlu perbaikan.',
            );
        } catch {
            setUnlockError('Gagal membuka kunci catatan. Coba lagi.');
        }
    };

    const isVerified = data.entry.note?.verification_status === 'verified';

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="verifikasi"
            verificationBadge={data.pendingNotesCount}
        >
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                <header className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                                VERIFIKASI LOGBOOK
                            </p>
                            <h1 className="type-heading-h1 text-navy-900">
                                Verifikasi catatan
                            </h1>
                        </div>
                        <span
                            className={`inline-flex shrink-0 items-center rounded-full px-3 py-1.5 text-xs leading-4 font-semibold tracking-[0.002em] ${STATUS_CHIP_TONE[view.statusTone]}`}
                        >
                            {view.statusLabel}
                        </span>
                    </div>
                </header>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
                    <div className="flex min-w-0 flex-col gap-6">
                        <section
                            aria-label="Catatan bimbingan"
                            className="flex flex-col gap-5 rounded-2xl border border-[#DCE3EC] bg-white p-5"
                        >
                            <div className="flex items-start gap-3">
                                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-800">
                                    {view.studentInitials}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <h2 className="type-heading-h3 text-navy-900">
                                        {view.studentName}
                                    </h2>
                                    <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                        {view.studentMetaLabel}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-1 rounded-xl bg-[#F9FBFD] p-4">
                                <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                                    Topik sesi
                                </p>
                                <p className="text-base leading-6 font-semibold text-[#101B2D]">
                                    {view.sessionTopic}
                                </p>
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                    {view.sessionWhenLabel}
                                </p>
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                    {view.submittedLabel}
                                </p>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <h3 className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                                    Ringkasan diskusi
                                </h3>
                                <p className="text-sm leading-6 text-[#101B2D]">
                                    {view.summary}
                                </p>
                            </div>

                            <div className="flex flex-col gap-1.5">
                                <h3 className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                                    Rencana tindak lanjut
                                </h3>
                                <p className="text-sm leading-6 text-[#101B2D]">
                                    {view.nextActionPlan}
                                </p>
                            </div>

                            {view.lecturerFeedback ? (
                                <div className="flex flex-col gap-1.5 rounded-xl border border-[#DCE3EC] p-4">
                                    <h3 className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                                        Umpan balik dosen
                                    </h3>
                                    <p className="text-sm leading-6 text-[#101B2D]">
                                        {view.lecturerFeedback}
                                    </p>
                                </div>
                            ) : null}
                        </section>

                        {unlockSuccess ? (
                            <p
                                role="status"
                                className="rounded-xl border border-[#B8E3CA] bg-[#F0FAF4] px-4 py-3 text-sm leading-5 font-medium text-[#1E7A4C]"
                            >
                                {unlockSuccess}
                            </p>
                        ) : null}

                        {view.statusHeading ? (
                            <section
                                aria-live="polite"
                                className="flex flex-col gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-5"
                            >
                                <div className="flex flex-col gap-1.5">
                                    <h2 className="type-heading-h3 text-navy-900">
                                        {view.statusHeading}
                                    </h2>
                                    {view.statusMessage ? (
                                        <p className="text-sm leading-5 text-[#5A6A80]">
                                            {view.statusMessage}
                                        </p>
                                    ) : null}
                                </div>
                                {isVerified ? (
                                    <div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setUnlockError(null);
                                                setUnlockReason('');
                                                setUnlockOpen(true);
                                            }}
                                            className="inline-flex h-10 items-center justify-center rounded-full border border-[#C6D3E5] bg-white px-4 text-xs font-semibold text-navy-800 hover:bg-navy-050"
                                        >
                                            Buka kunci catatan
                                        </button>
                                    </div>
                                ) : null}
                            </section>
                        ) : null}

                        {view.isActionable ? (
                            <section
                                aria-label="Keputusan verifikasi"
                                className="flex flex-col gap-4 rounded-2xl border border-[#DCE3EC] bg-white p-5"
                            >
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor="lecturer-feedback"
                                        className="text-sm leading-5 font-semibold text-navy-900"
                                    >
                                        Umpan balik untuk mahasiswa
                                    </label>
                                    <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                        Opsional untuk verifikasi. Wajib diisi
                                        bila meminta revisi.
                                    </p>
                                    <textarea
                                        id="lecturer-feedback"
                                        aria-label="Umpan balik untuk mahasiswa"
                                        aria-invalid={
                                            feedbackError ? 'true' : undefined
                                        }
                                        aria-describedby={
                                            feedbackError
                                                ? 'lecturer-feedback-error'
                                                : undefined
                                        }
                                        rows={4}
                                        value={feedback}
                                        onChange={(event) => {
                                            setFeedback(event.target.value);
                                            if (feedbackError) {
                                                setFeedbackError(null);
                                            }
                                        }}
                                        className="mt-1 w-full resize-y rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#8A97A8] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                                        placeholder="Tuliskan umpan balik atau arahan revisi..."
                                    />
                                    {feedbackError ? (
                                        <p
                                            id="lecturer-feedback-error"
                                            className="text-xs leading-4 font-medium text-[#B42318]"
                                        >
                                            {feedbackError}
                                        </p>
                                    ) : null}
                                </div>

                                {verifyMutation.isError ? (
                                    <div
                                        role="alert"
                                        className="rounded-xl border border-[#F3C4C0] bg-[#FDF3F2] px-3.5 py-3 text-sm leading-5 font-medium text-[#B42318]"
                                    >
                                        Gagal menyimpan keputusan. Periksa
                                        koneksi lalu coba lagi.
                                    </div>
                                ) : null}

                                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        disabled={verifyMutation.isPending}
                                        onClick={() =>
                                            submitDecision('revision_needed')
                                        }
                                        className="inline-flex h-11 items-center justify-center rounded-full border border-[#DCE3EC] bg-white px-5 text-sm leading-5 font-semibold text-navy-800 hover:bg-[#F9FBFD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        Minta revisi
                                    </button>
                                    <button
                                        type="button"
                                        disabled={verifyMutation.isPending}
                                        onClick={() =>
                                            submitDecision('verified')
                                        }
                                        className="inline-flex h-11 items-center justify-center rounded-full bg-gold-500 px-5 text-sm leading-5 font-semibold text-navy-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        Verifikasi catatan
                                    </button>
                                </div>
                            </section>
                        ) : null}
                    </div>

                    <aside className="flex min-w-0 flex-col gap-4">
                        <section
                            aria-label="Konteks bimbingan"
                            className="flex flex-col gap-4 rounded-2xl border border-[#DCE3EC] bg-white p-5"
                        >
                            <h2 className="type-heading-h3 text-navy-900">
                                Konteks bimbingan
                            </h2>
                            <div className="flex flex-col gap-1">
                                <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-[#5A6A80]">
                                    Judul skripsi
                                </p>
                                <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    {view.context.thesisTitle}
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="flex flex-col gap-0.5 rounded-xl bg-[#F9FBFD] p-3">
                                    <span className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                        Sesi terverifikasi
                                    </span>
                                    <span className="type-heading-h3 text-navy-900">
                                        {view.context.verifiedSessions}
                                    </span>
                                </div>
                                <div className="flex flex-col gap-0.5 rounded-xl bg-[#F9FBFD] p-3">
                                    <span className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                        Total sesi
                                    </span>
                                    <span className="type-heading-h3 text-navy-900">
                                        {view.context.totalSessions}
                                    </span>
                                </div>
                            </div>
                            <div className="flex flex-col gap-0.5">
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                    Kunjungan terakhir
                                </p>
                                <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    {view.context.lastGuidanceLabel}
                                </p>
                            </div>
                            <div className="flex flex-col gap-0.5">
                                <p className="text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                    Status mahasiswa
                                </p>
                                <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                    {view.context.studentStatusLabel}
                                </p>
                            </div>
                            <Link
                                href={backHref}
                                className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE3EC] px-4 text-xs leading-4 font-semibold tracking-[0.002em] text-navy-800 hover:bg-[#F9FBFD] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                            >
                                Kembali ke mahasiswa bimbingan
                            </Link>
                        </section>
                    </aside>
                </div>
            </main>

            <Dialog open={unlockOpen} onOpenChange={setUnlockOpen}>
                <DialogContent className="sm:max-w-[460px]">
                    <DialogHeader>
                        <DialogTitle>Buka kunci catatan</DialogTitle>
                        <DialogDescription>
                            Catatan akan dikembalikan ke status perlu perbaikan
                            agar mahasiswa dapat merevisi. Alasan tercatat di
                            audit log.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        onSubmit={(event) => void submitUnlock(event)}
                        className="flex flex-col gap-3"
                    >
                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-[#46566B]">
                            Alasan membuka kunci
                            <textarea
                                required
                                rows={3}
                                maxLength={5000}
                                value={unlockReason}
                                onChange={(event) => {
                                    setUnlockReason(event.target.value);
                                    setUnlockError(null);
                                }}
                                placeholder="Contoh: Perlu melengkapi data pengujian pada catatan."
                                className="w-full resize-y rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-2.5 text-sm font-normal text-[#101B2D]"
                            />
                        </label>
                        {unlockError ? (
                            <p role="alert" className="text-xs text-[#B42318]">
                                {unlockError}
                            </p>
                        ) : null}
                        <DialogFooter>
                            <button
                                type="button"
                                disabled={unlockMutation.isPending}
                                onClick={() => setUnlockOpen(false)}
                                className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE3EC] px-4 text-xs font-semibold text-navy-800"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={
                                    unlockMutation.isPending ||
                                    !unlockReason.trim()
                                }
                                className="inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-xs font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
                            >
                                {unlockMutation.isPending
                                    ? 'Membuka...'
                                    : 'Konfirmasi buka kunci'}
                            </button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </LecturerShell>
    );
};
