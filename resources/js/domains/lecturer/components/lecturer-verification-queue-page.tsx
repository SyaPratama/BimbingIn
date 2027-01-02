import { Link } from '@inertiajs/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
import type { LogbookEntry } from '@/shared/types/api';
import {
    useBatchVerifyGuidanceNotes,
    useLecturerStudentsPage,
} from '../hooks/use-lecturer-portal';
import { formatShortDate } from '../utils/lecturer-format';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

type PendingLogbookEntry = LogbookEntry & {
    note: NonNullable<LogbookEntry['note']>;
};

const isPendingNote = (entry: LogbookEntry): entry is PendingLogbookEntry =>
    entry.note?.verification_status === 'submitted';

const LoadingState = () => (
    <main
        aria-busy="true"
        aria-label="Memuat antrean verifikasi"
        className="flex flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8"
    >
        <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64 bg-navy-050" />
            <Skeleton className="h-5 w-80 max-w-full bg-navy-050" />
        </div>
        <Skeleton className="h-[240px] w-full rounded-2xl bg-navy-050" />
    </main>
);

const ErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <main className="flex flex-1 flex-col px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
        <section
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white px-5 py-8 text-center xl:mx-auto xl:w-full xl:max-w-xl"
        >
            <h2 className="type-heading-h3 text-navy-900">
                Gagal memuat antrean verifikasi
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

export const LecturerVerificationQueuePage = ({
    userName,
    department = null,
    teamSlug,
}: Props) => {
    const { data, isPending, isError, refetch } = useLecturerStudentsPage();
    const batchMutation = useBatchVerifyGuidanceNotes();
    const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
    const [revisionDialogOpen, setRevisionDialogOpen] = useState(false);
    const [revisionFeedback, setRevisionFeedback] = useState('');
    const [feedbackError, setFeedbackError] = useState<string | null>(null);
    const [batchResult, setBatchResult] = useState<{
        verified: number;
        revision_needed: number;
        skipped: number;
    } | null>(null);
    const initials = getLecturerInitials(userName);
    const roleLabel = getLecturerRoleLabel(department);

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
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="verifikasi"
            >
                <ErrorState onRetry={() => void refetch()} />
            </LecturerShell>
        );
    }

    if (data.logbook === null) {
        return (
            <LecturerShell
                userName={userName}
                initials={initials}
                roleLabel={roleLabel}
                teamSlug={teamSlug}
                activeItem="verifikasi"
            >
                <ErrorState onRetry={() => void refetch()} />
            </LecturerShell>
        );
    }

    const studentsBySupervision = new Map(
        data.students.map((item) => [item.supervision_id, item.student]),
    );
    const pendingItems = data.logbook
        .filter(isPendingNote)
        .sort((a, b) =>
            (a.note?.submitted_at ?? '').localeCompare(
                b.note?.submitted_at ?? '',
            ),
        );
    const selectableItems = pendingItems.slice(0, 50);
    const selectedCount = selectedNoteIds.length;
    const allSelected =
        selectableItems.length > 0 &&
        selectableItems.every((entry) =>
            selectedNoteIds.includes(entry.note.id),
        );

    const toggleSelected = (noteId: string) => {
        setSelectedNoteIds((current) =>
            current.includes(noteId)
                ? current.filter((id) => id !== noteId)
                : current.length < 50
                  ? [...current, noteId]
                  : current,
        );
        setBatchResult(null);
    };

    const toggleAllSelected = () => {
        setSelectedNoteIds(
            allSelected
                ? []
                : selectableItems.flatMap((entry) => [entry.note.id]),
        );
        setBatchResult(null);
    };

    const runBatchDecision = (
        decision: 'verified' | 'revision_needed',
        lecturerFeedback?: string,
    ) => {
        if (selectedNoteIds.length === 0) {
            return;
        }
        if (decision === 'revision_needed' && !lecturerFeedback?.trim()) {
            setFeedbackError('Umpan balik wajib diisi untuk meminta revisi.');
            return;
        }

        setFeedbackError(null);
        batchMutation.mutate(
            {
                note_ids: selectedNoteIds,
                decision,
                ...(decision === 'revision_needed'
                    ? { lecturer_feedback: lecturerFeedback?.trim() }
                    : {}),
            },
            {
                onSuccess: (result) => {
                    setBatchResult(result);
                    setSelectedNoteIds([]);
                    setRevisionDialogOpen(false);
                    setRevisionFeedback('');
                },
            },
        );
    };

    return (
        <LecturerShell
            userName={userName}
            initials={initials}
            roleLabel={roleLabel}
            teamSlug={teamSlug}
            activeItem="verifikasi"
            verificationBadge={pendingItems.length}
        >
            <main className="flex min-w-0 flex-1 flex-col gap-6 px-4 pt-5 pb-10 lg:px-10 lg:pt-8">
                <header className="flex flex-col gap-1">
                    <p className="text-xs leading-4 font-semibold tracking-[0.002em] text-navy-700">
                        VERIFIKASI
                    </p>
                    <h1 className="type-heading-h1 text-navy-900">
                        Antrean verifikasi
                    </h1>
                    <p className="text-sm leading-5 text-[#46566B]">
                        {pendingItems.length} catatan menunggu verifikasi
                    </p>
                </header>

                {batchResult ? (
                    <p
                        role="status"
                        className="rounded-xl border border-[#B8E3CA] bg-[#F0FAF4] px-4 py-3 text-sm leading-5 text-[#1E7A4C]"
                    >
                        Proses massal selesai: {batchResult.verified} catatan
                        diverifikasi, {batchResult.revision_needed} diminta
                        revisi, {batchResult.skipped} dilewati.
                    </p>
                ) : null}
                {batchMutation.isError ? (
                    <p
                        role="alert"
                        className="rounded-xl border border-[#F3C4C0] bg-[#FDF3F2] px-4 py-3 text-sm leading-5 text-[#B42318]"
                    >
                        Gagal memproses catatan terpilih. Periksa koneksi dan
                        status catatan lalu coba lagi.
                    </p>
                ) : null}

                {pendingItems.length === 0 ? (
                    <div className="rounded-2xl border border-[#DCE3EC] bg-white p-6">
                        <p className="text-sm leading-5 font-medium text-[#5A6A80]">
                            Tidak ada catatan yang menunggu verifikasi.
                        </p>
                    </div>
                ) : (
                    <ul
                        aria-label="Daftar catatan menunggu verifikasi"
                        className="overflow-hidden rounded-2xl border border-[#DCE3EC] bg-white"
                    >
                        <li className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE3EC] bg-[#F9FBFD] p-4">
                            <label className="inline-flex items-center gap-2 text-sm font-medium text-[#18263A]">
                                <input
                                    type="checkbox"
                                    aria-label="Pilih semua maksimal 50 catatan tertua"
                                    checked={allSelected}
                                    onChange={toggleAllSelected}
                                    disabled={batchMutation.isPending}
                                    className="size-4 accent-navy-700"
                                />
                                Pilih catatan ({selectedCount}/50)
                            </label>
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    type="button"
                                    disabled={
                                        selectedCount === 0 ||
                                        batchMutation.isPending
                                    }
                                    onClick={() => runBatchDecision('verified')}
                                    className="h-10 rounded-full bg-navy-800 px-4 text-xs font-semibold text-white hover:bg-navy-700"
                                >
                                    {batchMutation.isPending
                                        ? 'Memproses...'
                                        : 'Verifikasi terpilih'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    disabled={
                                        selectedCount === 0 ||
                                        batchMutation.isPending
                                    }
                                    onClick={() => {
                                        setFeedbackError(null);
                                        setRevisionDialogOpen(true);
                                    }}
                                    className="h-10 rounded-full border-[#C6D3E5] px-4 text-xs font-semibold text-navy-800"
                                >
                                    Minta revisi
                                </Button>
                            </div>
                        </li>
                        {pendingItems.map((entry) => {
                            const student = studentsBySupervision.get(
                                entry.supervision_id,
                            );
                            const studentName =
                                student?.name ?? 'Mahasiswa tidak dikenal';
                            const noteId = entry.note.id;

                            return (
                                <li
                                    key={entry.session_id}
                                    className="flex items-center gap-2 border-t border-[#DCE3EC] px-3"
                                >
                                    <input
                                        type="checkbox"
                                        aria-label={`Pilih catatan ${studentName}`}
                                        checked={selectedNoteIds.includes(
                                            noteId,
                                        )}
                                        disabled={
                                            batchMutation.isPending ||
                                            (!selectedNoteIds.includes(
                                                noteId,
                                            ) &&
                                                selectedCount >= 50)
                                        }
                                        onChange={() => toggleSelected(noteId)}
                                        className="size-4 shrink-0 accent-navy-700"
                                    />
                                    <Link
                                        href={`/${teamSlug}/lecturer/verification/${noteId}`}
                                        aria-label={`Tinjau catatan ${studentName}`}
                                        className="flex min-w-0 flex-1 items-center gap-3 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold-500"
                                    >
                                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-navy-100 text-sm leading-5 font-semibold text-navy-800">
                                            {getLecturerInitials(studentName)}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                                {studentName}
                                            </span>
                                            <span className="block text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                                {entry.topic}
                                            </span>
                                        </span>
                                        <span className="shrink-0 text-right text-xs leading-4 font-medium tracking-[0.002em] text-[#5A6A80]">
                                            Dikirim{' '}
                                            {formatShortDate(
                                                entry.note.submitted_at,
                                            )}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </main>
            <Dialog
                open={revisionDialogOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        setRevisionDialogOpen(false);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Minta revisi catatan terpilih</DialogTitle>
                        <DialogDescription>
                            Umpan balik wajib dikirim untuk semua catatan dalam
                            proses massal ini.
                        </DialogDescription>
                    </DialogHeader>
                    <label className="flex flex-col gap-2 text-sm font-medium text-navy-900">
                        Umpan balik revisi
                        <textarea
                            aria-label="Umpan balik revisi massal"
                            value={revisionFeedback}
                            onChange={(event) => {
                                setRevisionFeedback(event.target.value);
                                if (feedbackError) {
                                    setFeedbackError(null);
                                }
                            }}
                            maxLength={5000}
                            rows={5}
                            className="w-full resize-y rounded-xl border border-[#DCE3EC] px-3.5 py-3 text-sm leading-5 text-[#101B2D] focus-visible:border-navy-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
                        />
                    </label>
                    {feedbackError ? (
                        <p role="alert" className="text-sm text-[#B42318]">
                            {feedbackError}
                        </p>
                    ) : null}
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={batchMutation.isPending}
                            onClick={() => setRevisionDialogOpen(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            disabled={
                                batchMutation.isPending ||
                                !revisionFeedback.trim()
                            }
                            onClick={() =>
                                runBatchDecision(
                                    'revision_needed',
                                    revisionFeedback,
                                )
                            }
                        >
                            Kirim permintaan revisi
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </LecturerShell>
    );
};
