import { Link } from '@inertiajs/react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    getLecturerInitials,
    getLecturerRoleLabel,
} from '@/domains/dashboard/utils/lecturer-dashboard-view';
import { useLecturerStudentsPage } from '../hooks/use-lecturer-portal';
import { formatShortDate } from '../utils/lecturer-format';
import { LecturerShell } from './lecturer-shell';

type Props = {
    userName: string;
    department?: string | null;
    teamSlug: string;
};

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
        .filter((entry) => entry.note?.verification_status === 'submitted')
        .sort((a, b) =>
            (a.note?.submitted_at ?? '').localeCompare(
                b.note?.submitted_at ?? '',
            ),
        );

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
                        {pendingItems.map((entry, index) => {
                            const student = studentsBySupervision.get(
                                entry.supervision_id,
                            );
                            const studentName =
                                student?.name ?? 'Mahasiswa tidak dikenal';
                            const noteId = entry.note?.id ?? '';

                            return (
                                <li
                                    key={entry.session_id}
                                    className={
                                        index > 0
                                            ? 'border-t border-[#DCE3EC]'
                                            : undefined
                                    }
                                >
                                    <Link
                                        href={`/${teamSlug}/lecturer/verification/${noteId}`}
                                        aria-label={`Tinjau catatan ${studentName}`}
                                        className="flex items-center gap-3 p-4 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-gold-500"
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
                                                entry.note?.submitted_at,
                                            )}
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </main>
        </LecturerShell>
    );
};
