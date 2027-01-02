import { Head, Link, usePage } from '@inertiajs/react';
import { Clock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { useStudentLecturers } from '@/domains/student/hooks/use-student-portal';
import { getInitials } from '@/domains/student/utils/student-document-view';
import { dashboard as dashboardRoute } from '@/routes';
import { show as supervisorDetailRoute } from '@/routes/student/supervisors';

const extractExpertiseTags = (expertise: string | null): string[] => {
    if (!expertise) {
        return [];
    }

    return expertise
        .split(/[,;/|]+/)
        .map((item) => item.trim())
        .filter(Boolean);
};

export default function StudentSupervisors() {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? '';

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTopic, setSelectedTopic] = useState('Semua');

    const {
        data: lecturers = [],
        isLoading,
        isError,
        refetch,
    } = useStudentLecturers();

    const topicFilters = useMemo(() => {
        const seen = new Map<string, string>();

        lecturers.forEach((lecturer) => {
            extractExpertiseTags(lecturer.expertise).forEach((tag) => {
                const key = tag.toLowerCase();
                if (!seen.has(key)) {
                    seen.set(key, tag);
                }
            });
        });

        return ['Semua', ...Array.from(seen.values()).slice(0, 6)];
    }, [lecturers]);

    const filteredLecturers = useMemo(() => {
        const normalizedSearch = searchQuery.trim().toLowerCase();

        return [...lecturers]
            .filter((lecturer) => {
                const matchesSearch =
                    !normalizedSearch ||
                    lecturer.name.toLowerCase().includes(normalizedSearch) ||
                    (lecturer.expertise ?? '')
                        .toLowerCase()
                        .includes(normalizedSearch) ||
                    (lecturer.department ?? '')
                        .toLowerCase()
                        .includes(normalizedSearch);

                if (!matchesSearch) {
                    return false;
                }

                if (selectedTopic === 'Semua') {
                    return true;
                }

                return (lecturer.expertise ?? '')
                    .toLowerCase()
                    .includes(selectedTopic.toLowerCase());
            })
            .sort((a, b) => b.remaining_quota - a.remaining_quota);
    }, [lecturers, searchQuery, selectedTopic]);

    const backHref = dashboardRoute({ current_team: teamSlug }).url;

    return (
        <>
            <Head title="Pilih dosen" />
            <StudentSubpageFrame>
                <StudentAppBar title="Pilih dosen" backHref={backHref} />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-1 pb-8">
                    <p className="text-sm leading-5 font-medium text-[#5A6A80]">
                        Pilih satu dosen yang bidangnya paling dekat dengan
                        topikmu.
                    </p>

                    <div className="relative">
                        <Search
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#5A6A80]"
                        />
                        <input
                            type="search"
                            value={searchQuery}
                            onChange={(event) =>
                                setSearchQuery(event.target.value)
                            }
                            placeholder="Cari nama atau bidang"
                            aria-label="Cari nama atau bidang"
                            className="h-12 w-full rounded-xl border border-[#DCE3EC] bg-white pr-4 pl-10 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                        />
                    </div>

                    {topicFilters.length > 1 ? (
                        <div
                            role="group"
                            aria-label="Filter bidang keahlian"
                            className="flex gap-2 overflow-x-auto pb-1"
                        >
                            {topicFilters.map((topic) => {
                                const active = selectedTopic === topic;

                                return (
                                    <button
                                        key={topic}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() => setSelectedTopic(topic)}
                                        className={`shrink-0 rounded-full px-4 py-2 text-xs leading-4 transition-colors ${
                                            active
                                                ? 'bg-navy-800 font-semibold text-white'
                                                : 'border border-[#DCE3EC] bg-white font-medium text-[#46566B] hover:border-navy-600 hover:text-navy-800'
                                        }`}
                                    >
                                        {topic}
                                    </button>
                                );
                            })}
                        </div>
                    ) : null}

                    {isLoading ? (
                        <div
                            aria-busy="true"
                            aria-label="Memuat daftar dosen"
                            className="flex flex-col gap-3"
                        >
                            {[0, 1, 2, 3].map((item) => (
                                <Skeleton
                                    key={item}
                                    className="h-[88px] w-full rounded-2xl"
                                />
                            ))}
                        </div>
                    ) : isError ? (
                        <div
                            role="alert"
                            className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center"
                        >
                            <h2 className="text-sm leading-5 font-semibold text-[#101B2D]">
                                Gagal memuat daftar dosen
                            </h2>
                            <p className="text-xs leading-4 text-[#5A6A80]">
                                Periksa koneksi internet lalu coba lagi.
                            </p>
                            <button
                                type="button"
                                onClick={() => void refetch()}
                                className="mt-2 inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-sm leading-5 font-semibold text-white"
                            >
                                Coba lagi
                            </button>
                        </div>
                    ) : (
                        <>
                            <div className="flex flex-col gap-0.5">
                                <p className="text-xs leading-4 font-semibold text-[#101B2D]">
                                    {filteredLecturers.length} dosen tersedia
                                </p>
                                <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                    Diurutkan dari kuota yang masih tersedia
                                </p>
                            </div>

                            {filteredLecturers.length === 0 ? (
                                <div className="rounded-2xl border border-[#DCE3EC] bg-white px-4 py-8 text-center text-sm leading-5 text-[#5A6A80]">
                                    Tidak ada dosen yang cocok dengan pencarian.
                                </div>
                            ) : (
                                <ul className="flex flex-col gap-3">
                                    {filteredLecturers.map((lecturer) => {
                                        const isFull =
                                            !lecturer.can_accept_application ||
                                            lecturer.remaining_quota <= 0;

                                        return (
                                            <li
                                                key={lecturer.id}
                                                className={`flex items-center gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-3.5 ${
                                                    isFull ? 'opacity-70' : ''
                                                }`}
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="flex size-12 shrink-0 items-center justify-center rounded-full bg-navy-050 font-display text-sm leading-5 font-semibold text-navy-800"
                                                >
                                                    {getInitials(lecturer.name)}
                                                </span>
                                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                    <h2 className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                                        {lecturer.name}
                                                    </h2>
                                                    <p className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                                                        {lecturer.expertise ||
                                                            lecturer.department ||
                                                            'Dosen pembimbing'}
                                                    </p>
                                                    <p className="text-xs leading-4 font-medium text-[#46566B]">
                                                        {isFull
                                                            ? 'Kuota sudah penuh'
                                                            : `${lecturer.remaining_quota} slot tersisa`}
                                                    </p>
                                                </div>
                                                {isFull ? (
                                                    <span className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#7B8BA0] px-4 text-xs leading-4 font-semibold text-white">
                                                        Penuh
                                                    </span>
                                                ) : (
                                                    <Link
                                                        href={
                                                            supervisorDetailRoute(
                                                                {
                                                                    current_team:
                                                                        teamSlug,
                                                                    lecturerId:
                                                                        lecturer.id,
                                                                },
                                                            ).url
                                                        }
                                                        className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-navy-800 px-5 text-xs leading-4 font-semibold text-white transition-colors hover:bg-navy-700"
                                                    >
                                                        Lihat
                                                    </Link>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </>
                    )}

                    <aside className="flex items-start gap-2.5 rounded-xl bg-[#EEF3F9] p-3.5 text-xs leading-4 font-medium text-[#46566B]">
                        <Clock
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-navy-800"
                        />
                        <p>
                            Kamu hanya bisa punya satu pengajuan aktif dalam
                            satu waktu.
                        </p>
                    </aside>
                </main>
            </StudentSubpageFrame>
        </>
    );
}
