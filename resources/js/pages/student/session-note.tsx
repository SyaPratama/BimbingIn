import { Head, usePage } from '@inertiajs/react';
import { Clock, Loader2 } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { StudentConfirmationView } from '@/domains/student/components/student-ui-primitives';
import {
    useSaveNote,
    useStudentLogbook,
    useStudentSession,
} from '@/domains/student/hooks/use-student-portal';
import { formatSessionDateTime } from '@/domains/student/utils/student-session-view';
import {
    logbook as logbookRoute,
    session as sessionRoute,
} from '@/routes/student';
import {
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';

type Props = {
    sessionId: string;
};

export default function StudentSessionNote({ sessionId }: Props) {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const { data: session, isLoading: loadingSession } =
        useStudentSession(sessionId);
    const { data: logbookEntries = [] } = useStudentLogbook();
    const saveNoteMutation = useSaveNote(sessionId);

    const existingEntry = logbookEntries.find(
        (entry) => entry.session_id === sessionId,
    );
    const existingNote = existingEntry?.note ?? null;

    const [discussionSummary, setDiscussionSummary] = useState('');
    const [nextActionPlan, setNextActionPlan] = useState('');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [submittedState, setSubmittedState] = useState(false);

    useEffect(() => {
        if (existingNote) {
            setDiscussionSummary((prev) =>
                prev ? prev : existingNote.discussion_summary,
            );
            setNextActionPlan((prev) =>
                prev ? prev : existingNote.next_action_plan,
            );
        }
    }, [existingNote]);

    const sessionHref = sessionRoute({
        current_team: teamSlug,
        sessionId,
    }).url;
    const logbookHref = logbookRoute({ current_team: teamSlug }).url;

    const deadlineLabel = (() => {
        if (!session) {
            return null;
        }
        const deadline = new Date(
            new Date(session.scheduled_at).getTime() + 3 * 24 * 60 * 60 * 1000,
        );
        return new Intl.DateTimeFormat('id-ID', {
            timeZone: 'Asia/Jakarta',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        }).format(deadline);
    })();

    const submitNote = (action: 'draft' | 'submit') => {
        setErrorMessage(null);

        if (!discussionSummary.trim()) {
            setErrorMessage('Ringkasan pembahasan wajib diisi.');
            return;
        }
        if (action === 'submit' && !nextActionPlan.trim()) {
            setErrorMessage(
                'Tugas tindak lanjut wajib diisi sebelum mengirim untuk verifikasi.',
            );
            return;
        }

        saveNoteMutation.mutate(
            {
                discussion_summary: discussionSummary.trim(),
                next_action_plan: nextActionPlan.trim() || '-',
                action,
            },
            {
                onSuccess: () => {
                    if (action === 'submit') {
                        setSubmittedState(true);
                        toast.success(
                            'Catatan dikirim untuk verifikasi dosen',
                        );
                    } else {
                        toast.success('Draf catatan berhasil disimpan');
                    }
                },
                onError: (error) => {
                    const message = getUserFriendlyMessage(
                        handleApiError(error),
                    );
                    setErrorMessage(message);
                    toast.error(message);
                },
            },
        );
    };

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        submitNote('submit');
    };

    if (submittedState) {
        return (
            <>
                <Head title="Catatan terkirim" />
                <StudentSubpageFrame>
                    <StudentAppBar
                        title="Catatan terkirim"
                        backHref={logbookHref}
                    />
                    <StudentConfirmationView
                        tone="success"
                        title="Catatan terkirim"
                        description={`Catatan sesi ${session?.topic ?? ''} sudah dikirim ke ${session?.supervision?.lecturer?.name ?? 'dosen pembimbing'} untuk diverifikasi.`}
                        rows={[
                            {
                                icon: (
                                    <Clock
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label: 'Menunggu verifikasi dosen',
                                value: deadlineLabel
                                    ? `Perkiraan verifikasi sebelum ${deadlineLabel}. Kamu akan mendapat notifikasi setelah dosen meninjau catatan.`
                                    : 'Kamu akan mendapat notifikasi setelah dosen meninjau catatan.',
                            },
                        ]}
                        primaryAction={{
                            label: 'Kembali ke Logbook',
                            href: logbookHref,
                        }}
                        secondaryAction={{
                            label: 'Lihat detail sesi',
                            href: sessionHref,
                        }}
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    return (
        <>
            <Head title="Isi catatan" />
            <StudentSubpageFrame>
                <StudentAppBar title="Isi catatan" backHref={sessionHref} />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    {loadingSession ? (
                        <div className="flex flex-col gap-3">
                            <Skeleton className="h-5 w-56" />
                            <Skeleton className="h-14 w-full rounded-xl" />
                            <Skeleton className="h-32 w-full rounded-xl" />
                        </div>
                    ) : (
                        <>
                            {session ? (
                                <p className="text-sm leading-5 font-medium text-[#5A6A80]">
                                    Sesi{' '}
                                    {formatSessionDateTime(
                                        session.scheduled_at,
                                    )}
                                </p>
                            ) : null}

                            {deadlineLabel ? (
                                <aside className="flex items-start gap-2.5 rounded-xl bg-[#FFF3D6] p-3.5 text-xs leading-4 font-semibold text-[#7A4B00]">
                                    <Clock
                                        aria-hidden="true"
                                        className="mt-0.5 size-4 shrink-0"
                                    />
                                    <p>
                                        Batas pengisian {deadlineLabel} (3 hari
                                        setelah sesi)
                                    </p>
                                </aside>
                            ) : null}

                            <form
                                onSubmit={handleSubmit}
                                className="flex flex-col gap-4"
                                noValidate
                            >
                                <div className="flex flex-col gap-1.5">
                                    <label
                                        htmlFor="discussion-summary"
                                        className="text-xs leading-4 font-semibold text-[#101B2D]"
                                    >
                                        Ringkasan pembahasan
                                    </label>
                                    <textarea
                                        id="discussion-summary"
                                        rows={4}
                                        value={discussionSummary}
                                        onChange={(event) =>
                                            setDiscussionSummary(
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Tulis ringkasan yang dibahas: keputusan, masukan dosen, dan hal yang perlu diperbaiki."
                                        className="w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                                    />
                                </div>

                                <div className="flex flex-col gap-1">
                                    <span className="text-xs leading-4 font-semibold text-[#101B2D]">
                                        Arahan dosen
                                    </span>
                                    <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                        Diisi dosen setelah catatan dikirim.
                                    </p>
                                    <div className="mt-1 rounded-xl border border-[#DCE3EC] bg-[#EEF3F9]/70 px-3.5 py-3 text-sm leading-5 text-[#5A6A80]">
                                        {existingNote?.lecturer_feedback ||
                                            'Belum ada arahan dari dosen.'}
                                    </div>
                                </div>

                                <div className="flex flex-col gap-1">
                                    <label
                                        htmlFor="next-action-plan"
                                        className="text-xs leading-4 font-semibold text-[#101B2D]"
                                    >
                                        Tugas tindak lanjut
                                    </label>
                                    <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                        Boleh lebih dari satu; tuliskan langkah
                                        berikutnya setelah bimbingan.
                                    </p>
                                    <textarea
                                        id="next-action-plan"
                                        rows={3}
                                        value={nextActionPlan}
                                        onChange={(event) =>
                                            setNextActionPlan(
                                                event.target.value,
                                            )
                                        }
                                        placeholder="Contoh: revisi subbab 3.2 dan lengkapi instrumen wawancara"
                                        className="mt-1 w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                                    />
                                </div>

                                {errorMessage ? (
                                    <p
                                        role="alert"
                                        className="rounded-xl bg-[#FDECEC] px-3.5 py-2.5 text-xs leading-4 font-medium text-[#A3231B]"
                                    >
                                        {errorMessage}
                                    </p>
                                ) : null}

                                <div className="flex flex-col gap-2.5 pt-1">
                                    <button
                                        type="submit"
                                        disabled={saveNoteMutation.isPending}
                                        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 disabled:opacity-60"
                                    >
                                        {saveNoteMutation.isPending ? (
                                            <Loader2 className="size-4 animate-spin" />
                                        ) : null}
                                        Kirim untuk verifikasi
                                    </button>
                                    <button
                                        type="button"
                                        disabled={saveNoteMutation.isPending}
                                        onClick={() => submitNote('draft')}
                                        className="flex h-11 w-full items-center justify-center rounded-full border border-[#C3CEDD] bg-white px-5 text-sm leading-5 font-semibold text-navy-800 transition-colors hover:bg-navy-050 disabled:opacity-60"
                                    >
                                        Simpan sebagai draf
                                    </button>
                                </div>
                            </form>
                        </>
                    )}
                </main>
            </StudentSubpageFrame>
        </>
    );
}
