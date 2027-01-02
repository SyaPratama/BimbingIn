import { Head, usePage } from '@inertiajs/react';
import { Calendar, Check, Clock, Loader2, MapPin } from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import {
    StudentAppBar,
    StudentSubpageFrame,
} from '@/domains/student/components/student-subpage-shell';
import { StudentConfirmationView } from '@/domains/student/components/student-ui-primitives';
import {
    useCreateSession,
    useStudentAvailabilities,
    useStudentSupervisions,
} from '@/domains/student/hooks/use-student-portal';
import type {
    StudentAvailability,
    StudentSession,
} from '@/domains/student/types';
import {
    getInitials,
    getSupervisionRoleLabel,
} from '@/domains/student/utils/student-document-view';
import { isWithinAvailabilityWindow } from '@/domains/student/utils/student-session-view';
import { dashboard as dashboardRoute } from '@/routes';
import { schedule as scheduleRoute } from '@/routes/student';
import type { GuidanceMode } from '@/shared/constants/enums';
import {
    getUserFriendlyMessage,
    handleApiError,
} from '@/shared/utils/error-handler';

type Props = {
    supervisionId?: string | null;
};

const JAKARTA_TZ = 'Asia/Jakarta';
const DURATION_OPTIONS = [30, 45, 60, 90] as const;

const buildUpcomingDates = (count = 6) => {
    const items: Array<{ iso: string; dayShort: string; dateNum: string }> = [];
    const cursor = new Date();
    cursor.setDate(cursor.getDate() + 1);

    while (items.length < count) {
        const dayOfWeek = cursor.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
            const iso = new Intl.DateTimeFormat('en-CA', {
                timeZone: JAKARTA_TZ,
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
            }).format(cursor);
            const dayShort = new Intl.DateTimeFormat('id-ID', {
                timeZone: JAKARTA_TZ,
                weekday: 'short',
            }).format(cursor);
            const dateNum = new Intl.DateTimeFormat('id-ID', {
                timeZone: JAKARTA_TZ,
                day: 'numeric',
            }).format(cursor);
            items.push({ iso, dayShort, dateNum });
        }
        cursor.setDate(cursor.getDate() + 1);
    }

    return items;
};

const parseClockMinutes = (timeStr: string) => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + minutes;
};

const formatClock = (totalMinutes: number) => {
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

const formatSlotRange = (startTime: string, endTime: string) =>
    `${startTime.slice(0, 5).replace(':', '.')} – ${endTime.slice(0, 5).replace(':', '.')}`;

const calcDefaultDuration = (startTime: string, endTime: string) => {
    const diff = parseClockMinutes(endTime) - parseClockMinutes(startTime);
    if (diff <= 0) {
        return 30;
    }
    return Math.min(30, diff) < 15 ? 15 : Math.min(30, diff);
};

const buildStartTimeChoices = (
    slot: StudentAvailability,
    durationMinutes: number,
): string[] => {
    const start = parseClockMinutes(slot.start_time);
    const end = parseClockMinutes(slot.end_time);
    const step = 30;
    const choices: string[] = [];

    for (let t = start; t + durationMinutes <= end; t += step) {
        choices.push(formatClock(t));
    }

    if (choices.length === 0 && start + durationMinutes <= end) {
        choices.push(slot.start_time.slice(0, 5));
    }

    return choices;
};

const formatConfirmationSchedule = (scheduledAt: string, duration: number) => {
    const start = new Date(scheduledAt);
    const end = new Date(start.getTime() + duration * 60 * 1000);
    const datePart = new Intl.DateTimeFormat('id-ID', {
        timeZone: JAKARTA_TZ,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(start);
    const fmt = (d: Date) =>
        new Intl.DateTimeFormat('id-ID', {
            timeZone: JAKARTA_TZ,
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        })
            .format(d)
            .replace(':', '.');
    return `${datePart} · ${fmt(start)}–${fmt(end)} WIB`;
};

export default function StudentScheduleCreate({
    supervisionId: initialSupervisionId = null,
}: Props) {
    const { props } = usePage<any>();
    const teamSlug = props.teamSlug ?? props.current_team?.slug ?? '';

    const quickDates = useMemo(() => buildUpcomingDates(6), []);

    const [selectedSupervisionId, setSelectedSupervisionId] = useState(
        initialSupervisionId ?? '',
    );
    const [selectedDate, setSelectedDate] = useState(quickDates[0]?.iso ?? '');
    const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
    const [startTime, setStartTime] = useState('10:00');
    const [durationMinutes, setDurationMinutes] = useState(30);
    const [mode, setMode] = useState<GuidanceMode>('offline');
    const [locationOrUrl, setLocationOrUrl] = useState('');
    const [topic, setTopic] = useState('');
    const [agendaNotes, setAgendaNotes] = useState('');
    const [formError, setFormError] = useState<string | null>(null);
    const [createdSession, setCreatedSession] = useState<StudentSession | null>(
        null,
    );

    const { data: supervisions = [], isLoading: loadingSupervisions } =
        useStudentSupervisions();

    useEffect(() => {
        if (!selectedSupervisionId && supervisions.length > 0) {
            const active =
                supervisions.find((item) => item.status === 'active') ??
                supervisions[0];
            setSelectedSupervisionId(active.id);
        }
    }, [selectedSupervisionId, supervisions]);

    const { data: availabilities = [], isLoading: loadingAvailabilities } =
        useStudentAvailabilities(selectedSupervisionId, selectedDate);

    const createSessionMutation = useCreateSession();

    const activeSupervision =
        supervisions.find((item) => item.id === selectedSupervisionId) ?? null;

    const availableSlots = availabilities.filter(
        (slot) => slot.remaining_quota > 0,
    );

    const selectedSlot =
        availabilities.find((slot) => slot.id === selectedSlotId) ?? null;

    useEffect(() => {
        const firstAvailable = availabilities.find(
            (slot) => slot.remaining_quota > 0,
        );
        if (firstAvailable) {
            setSelectedSlotId(firstAvailable.id);
            setStartTime(firstAvailable.start_time.slice(0, 5));
            setDurationMinutes(
                calcDefaultDuration(
                    firstAvailable.start_time,
                    firstAvailable.end_time,
                ),
            );
            setMode(firstAvailable.default_mode);
            setLocationOrUrl(firstAvailable.default_location ?? '');
        } else {
            setSelectedSlotId(null);
        }
    }, [availabilities]);

    const selectedSlotLength = selectedSlot
        ? parseClockMinutes(selectedSlot.end_time) -
          parseClockMinutes(selectedSlot.start_time)
        : 0;

    const validDurations = useMemo(() => {
        if (!selectedSlot) {
            return [];
        }
        const options = DURATION_OPTIONS.filter(
            (dur) => dur <= selectedSlotLength,
        );
        if (options.length === 0 && selectedSlotLength >= 15) {
            return [selectedSlotLength];
        }
        return options;
    }, [selectedSlot, selectedSlotLength]);

    const startTimeChoices = useMemo(() => {
        if (!selectedSlot) {
            return [];
        }
        return buildStartTimeChoices(selectedSlot, durationMinutes);
    }, [selectedSlot, durationMinutes]);

    useEffect(() => {
        if (
            startTimeChoices.length > 0 &&
            !startTimeChoices.includes(startTime)
        ) {
            setStartTime(startTimeChoices[0]);
        }
    }, [startTimeChoices, startTime]);

    const handleSelectSlot = (slot: StudentAvailability) => {
        if (slot.remaining_quota <= 0) {
            return;
        }
        setSelectedSlotId(slot.id);
        setStartTime(slot.start_time.slice(0, 5));
        setDurationMinutes(calcDefaultDuration(slot.start_time, slot.end_time));
        setMode(slot.default_mode);
        setLocationOrUrl(slot.default_location ?? '');
    };

    const scheduleHref = scheduleRoute({ current_team: teamSlug }).url;
    const dashboardHref = dashboardRoute({ current_team: teamSlug }).url;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);

        if (!selectedSupervisionId) {
            setFormError('Pilih dosen pembimbing terlebih dahulu.');
            return;
        }
        if (!selectedSlot) {
            setFormError(
                'Pilih tanggal yang memiliki slot ketersediaan dosen.',
            );
            return;
        }
        if (!selectedDate || !startTime) {
            setFormError('Pilih tanggal dan jam bimbingan terlebih dahulu.');
            return;
        }
        if (
            !isWithinAvailabilityWindow(
                selectedSlot,
                startTime,
                durationMinutes,
            )
        ) {
            setFormError(
                'Jam dan durasi sesi harus berada di dalam rentang ketersediaan dosen.',
            );
            return;
        }
        if (!topic.trim()) {
            setFormError('Topik yang ingin dibahas wajib diisi.');
            return;
        }

        const resolvedLocation =
            locationOrUrl.trim() ||
            (mode === 'online' ? 'Tautan daring menyusul' : 'Ruang dosen');

        // Build explicit Asia/Jakarta (+07:00) timestamp without local TZ Date drift
        const scheduledAt = `${selectedDate}T${startTime}:00+07:00`;

        createSessionMutation.mutate(
            {
                supervision_id: selectedSupervisionId,
                topic: topic.trim(),
                agenda_notes: agendaNotes.trim() || null,
                scheduled_at: scheduledAt,
                duration_minutes: durationMinutes,
                mode,
                location_or_url: resolvedLocation,
            },
            {
                onSuccess: (session) => {
                    setCreatedSession(session);
                    toast.success('Permintaan jadwal terkirim');
                },
                onError: (error) => {
                    const message = getUserFriendlyMessage(
                        handleApiError(error),
                    );
                    setFormError(message);
                    toast.error(message);
                },
            },
        );
    };

    if (createdSession) {
        return (
            <>
                <Head title="Permintaan terkirim" />
                <StudentSubpageFrame>
                    <StudentAppBar
                        title="Permintaan terkirim"
                        backHref={scheduleHref}
                    />
                    <StudentConfirmationView
                        tone="success"
                        title="Permintaan jadwal terkirim"
                        description={`${activeSupervision?.lecturer.name ?? 'Dosen pembimbing'} akan menerima notifikasi. Pantau status permintaan di halaman Jadwal.`}
                        rows={[
                            {
                                icon: (
                                    <Clock
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label: 'Waktu usulan',
                                value: formatConfirmationSchedule(
                                    createdSession.scheduled_at,
                                    createdSession.duration_minutes,
                                ),
                            },
                            {
                                icon: (
                                    <MapPin
                                        aria-hidden="true"
                                        className="size-4"
                                    />
                                ),
                                label:
                                    createdSession.mode === 'online'
                                        ? 'Daring'
                                        : 'Tatap muka',
                                value: `${locationOrUrl.trim() || (createdSession.mode === 'online' ? 'Daring' : 'Tatap muka')} · Topik: ${createdSession.topic}`,
                            },
                        ]}
                        primaryAction={{
                            label: 'Lihat status di Jadwal',
                            href: scheduleHref,
                        }}
                        secondaryAction={{
                            label: 'Kembali ke Beranda',
                            href: dashboardHref,
                        }}
                    />
                </StudentSubpageFrame>
            </>
        );
    }

    return (
        <>
            <Head title="Ajukan jadwal" />
            <StudentSubpageFrame>
                <StudentAppBar title="Ajukan jadwal" backHref={scheduleHref} />

                <main className="flex flex-1 flex-col gap-4 px-4 pt-2 pb-8">
                    {loadingSupervisions ? (
                        <Skeleton className="h-[80px] w-full rounded-2xl" />
                    ) : activeSupervision ? (
                        <section className="flex flex-col gap-2.5 rounded-2xl border border-[#DCE3EC] bg-white p-4">
                            <div className="flex items-center gap-3">
                                <span
                                    aria-hidden="true"
                                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-050 font-display text-sm leading-5 font-semibold text-navy-800"
                                >
                                    {getInitials(
                                        activeSupervision.lecturer.name,
                                    )}
                                </span>
                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <h2 className="truncate text-sm leading-5 font-semibold text-[#101B2D]">
                                        {activeSupervision.lecturer.name}
                                    </h2>
                                    <p className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                                        {getSupervisionRoleLabel(
                                            activeSupervision.role_type,
                                        )}{' '}
                                        · {availableSlots.length} slot tersedia
                                    </p>
                                </div>
                            </div>
                            {supervisions.length > 1 ? (
                                <select
                                    aria-label="Pilih dosen pembimbing"
                                    value={selectedSupervisionId}
                                    onChange={(event) =>
                                        setSelectedSupervisionId(
                                            event.target.value,
                                        )
                                    }
                                    className="h-10 rounded-xl border border-[#DCE3EC] bg-[#F5F7FA] px-3 text-xs leading-4 font-semibold text-navy-900"
                                >
                                    {supervisions.map((item) => (
                                        <option key={item.id} value={item.id}>
                                            {item.lecturer.name} (
                                            {getSupervisionRoleLabel(
                                                item.role_type,
                                            )}
                                            )
                                        </option>
                                    ))}
                                </select>
                            ) : null}
                        </section>
                    ) : (
                        <div className="rounded-2xl border border-[#DCE3EC] bg-white p-4 text-xs leading-4 text-[#5A6A80]">
                            Belum ada dosen pembimbing aktif.
                        </div>
                    )}

                    <form
                        onSubmit={handleSubmit}
                        className="flex flex-col gap-4"
                        noValidate
                    >
                        <section className="flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-xs leading-4 font-semibold text-[#101B2D]">
                                    Pilih tanggal
                                </h3>
                                <input
                                    type="date"
                                    aria-label="Tanggal bimbingan lain"
                                    value={selectedDate}
                                    onChange={(event) =>
                                        setSelectedDate(event.target.value)
                                    }
                                    className="rounded-lg border border-[#DCE3EC] bg-white px-2.5 py-1 text-xs font-medium text-navy-800"
                                />
                            </div>
                            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                                {quickDates.map((item) => {
                                    const active = selectedDate === item.iso;
                                    return (
                                        <button
                                            key={item.iso}
                                            type="button"
                                            aria-pressed={active}
                                            onClick={() =>
                                                setSelectedDate(item.iso)
                                            }
                                            className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl border py-2.5 transition-colors ${
                                                active
                                                    ? 'border-navy-800 bg-navy-800 text-white'
                                                    : 'border-[#DCE3EC] bg-white text-[#101B2D] hover:border-navy-600'
                                            }`}
                                        >
                                            <span
                                                className={`text-[11px] leading-4 font-medium ${
                                                    active
                                                        ? 'text-navy-100'
                                                        : 'text-[#5A6A80]'
                                                }`}
                                            >
                                                {item.dayShort}
                                            </span>
                                            <span className="font-display text-base leading-6 font-semibold">
                                                {item.dateNum}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </section>

                        <section className="flex flex-col gap-2">
                            <div>
                                <h3 className="text-xs leading-4 font-semibold text-[#101B2D]">
                                    Pilih slot
                                </h3>
                                <p className="text-xs leading-4 font-medium text-[#5A6A80]">
                                    Waktu Indonesia Barat (WIB)
                                </p>
                            </div>

                            {loadingAvailabilities ? (
                                <div className="flex flex-col gap-2.5">
                                    <Skeleton className="h-[68px] w-full rounded-2xl" />
                                    <Skeleton className="h-[68px] w-full rounded-2xl" />
                                </div>
                            ) : availabilities.length > 0 ? (
                                <div className="flex flex-col gap-2.5">
                                    {availabilities.map((slot) => {
                                        const isFull =
                                            slot.remaining_quota <= 0;
                                        const selected =
                                            selectedSlotId === slot.id;

                                        return (
                                            <button
                                                key={slot.id}
                                                type="button"
                                                disabled={isFull}
                                                aria-pressed={selected}
                                                onClick={() =>
                                                    handleSelectSlot(slot)
                                                }
                                                className={`flex items-center gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
                                                    isFull
                                                        ? 'cursor-not-allowed border-[#DCE3EC] bg-white/70 opacity-60'
                                                        : selected
                                                          ? 'border-navy-800 bg-[#EEF3F9]'
                                                          : 'border-[#DCE3EC] bg-white hover:border-navy-600/50'
                                                }`}
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                                                        selected
                                                            ? 'border-navy-800 bg-navy-800 text-white'
                                                            : 'border-[#C3CEDD] bg-white'
                                                    }`}
                                                >
                                                    {selected ? (
                                                        <Check className="size-3 stroke-[3]" />
                                                    ) : null}
                                                </span>
                                                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                    <span className="text-sm leading-5 font-semibold text-[#101B2D]">
                                                        {formatSlotRange(
                                                            slot.start_time,
                                                            slot.end_time,
                                                        )}
                                                    </span>
                                                    <span className="truncate text-xs leading-4 font-medium text-[#5A6A80]">
                                                        {isFull
                                                            ? 'Sudah terisi mahasiswa lain'
                                                            : `${slot.default_mode === 'online' ? 'Daring' : 'Tatap muka'}${slot.default_location ? ` · ${slot.default_location}` : ''} · Sisa ${slot.remaining_quota} kuota`}
                                                    </span>
                                                </div>
                                            </button>
                                        );
                                    })}

                                    {selectedSlot ? (
                                        <div className="flex flex-col gap-3 rounded-2xl border border-[#DCE3EC] bg-white p-3.5">
                                            <div className="grid grid-cols-2 gap-2.5">
                                                <div className="flex flex-col gap-1">
                                                    <label
                                                        htmlFor="slot-start-time"
                                                        className="text-xs font-semibold text-[#46566B]"
                                                    >
                                                        Jam mulai (WIB)
                                                    </label>
                                                    <select
                                                        id="slot-start-time"
                                                        value={startTime}
                                                        onChange={(event) =>
                                                            setStartTime(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        className="h-10 rounded-xl border border-[#DCE3EC] bg-white px-3 text-sm text-[#101B2D]"
                                                    >
                                                        {startTimeChoices.map(
                                                            (time) => (
                                                                <option
                                                                    key={time}
                                                                    value={time}
                                                                >
                                                                    {time.replace(
                                                                        ':',
                                                                        '.',
                                                                    )}{' '}
                                                                    WIB
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <label
                                                        htmlFor="slot-duration"
                                                        className="text-xs font-semibold text-[#46566B]"
                                                    >
                                                        Durasi sesi
                                                    </label>
                                                    <select
                                                        id="slot-duration"
                                                        value={durationMinutes}
                                                        onChange={(event) =>
                                                            setDurationMinutes(
                                                                Number(
                                                                    event.target
                                                                        .value,
                                                                ),
                                                            )
                                                        }
                                                        className="h-10 rounded-xl border border-[#DCE3EC] bg-white px-3 text-sm text-[#101B2D]"
                                                    >
                                                        {validDurations.map(
                                                            (dur) => (
                                                                <option
                                                                    key={dur}
                                                                    value={dur}
                                                                >
                                                                    {dur} menit
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2.5">
                                                <div className="flex flex-col gap-1">
                                                    <label
                                                        htmlFor="slot-mode"
                                                        className="text-xs font-semibold text-[#46566B]"
                                                    >
                                                        Mode bimbingan
                                                    </label>
                                                    <select
                                                        id="slot-mode"
                                                        value={mode}
                                                        onChange={(event) =>
                                                            setMode(
                                                                event.target
                                                                    .value as GuidanceMode,
                                                            )
                                                        }
                                                        className="h-10 rounded-xl border border-[#DCE3EC] bg-white px-3 text-sm text-[#101B2D]"
                                                    >
                                                        <option value="offline">
                                                            Tatap muka
                                                        </option>
                                                        <option value="online">
                                                            Daring
                                                        </option>
                                                    </select>
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <label
                                                        htmlFor="slot-location"
                                                        className="text-xs font-semibold text-[#46566B]"
                                                    >
                                                        {mode === 'online'
                                                            ? 'Tautan daring'
                                                            : 'Lokasi ruang'}
                                                    </label>
                                                    <input
                                                        id="slot-location"
                                                        type="text"
                                                        value={locationOrUrl}
                                                        onChange={(event) =>
                                                            setLocationOrUrl(
                                                                event.target
                                                                    .value,
                                                            )
                                                        }
                                                        placeholder={
                                                            mode === 'online'
                                                                ? 'Google Meet / Zoom'
                                                                : 'Ruang FST 2.03'
                                                        }
                                                        className="h-10 rounded-xl border border-[#DCE3EC] bg-white px-3 text-sm text-[#101B2D] placeholder:text-[#5A6A80]"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#DCE3EC] bg-white px-4 py-6 text-center">
                                    <Calendar
                                        aria-hidden="true"
                                        className="size-6 text-[#5A6A80]"
                                    />
                                    <p className="text-sm leading-5 font-semibold text-[#101B2D]">
                                        Tidak ada slot ketersediaan pada tanggal
                                        ini
                                    </p>
                                    <p className="text-xs leading-4 text-[#5A6A80]">
                                        Dosen belum membuka jadwal atau tanggal
                                        sedang dikecualikan. Pilih tanggal lain
                                        di atas.
                                    </p>
                                </div>
                            )}
                        </section>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="session-topic"
                                className="text-xs leading-4 font-semibold text-[#101B2D]"
                            >
                                Topik yang ingin dibahas
                            </label>
                            <textarea
                                id="session-topic"
                                rows={3}
                                value={topic}
                                onChange={(event) =>
                                    setTopic(event.target.value)
                                }
                                placeholder="Contoh: kerangka Bab 3, instrumen wawancara, dan jadwal pengambilan data."
                                className="w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 py-3 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                            />
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label
                                htmlFor="session-agenda"
                                className="text-xs leading-4 font-semibold text-[#101B2D]"
                            >
                                Catatan agenda (opsional)
                            </label>
                            <input
                                id="session-agenda"
                                type="text"
                                value={agendaNotes}
                                onChange={(event) =>
                                    setAgendaNotes(event.target.value)
                                }
                                placeholder="Tambahkan detail singkat jika diperlukan"
                                className="h-11 w-full rounded-xl border border-[#DCE3EC] bg-white px-3.5 text-sm leading-5 text-[#101B2D] placeholder:text-[#5A6A80] focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20 focus:outline-none"
                            />
                        </div>

                        {formError ? (
                            <p
                                role="alert"
                                className="rounded-xl bg-[#FDECEC] px-3.5 py-2.5 text-xs leading-4 font-medium text-[#A3231B]"
                            >
                                {formError}
                            </p>
                        ) : null}

                        <aside className="flex items-start gap-2.5 rounded-xl bg-[#EEF3F9] p-3.5 text-xs leading-4 font-medium text-[#46566B]">
                            <Clock
                                aria-hidden="true"
                                className="mt-0.5 size-4 shrink-0 text-navy-800"
                            />
                            <p>
                                Dosen menerima notifikasi setelah kamu mengirim.
                                Pembatalan paling lambat 24 jam sebelum sesi.
                            </p>
                        </aside>

                        <button
                            type="submit"
                            disabled={
                                createSessionMutation.isPending ||
                                !activeSupervision ||
                                !selectedSlot
                            }
                            className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-800 px-5 text-[15px] leading-5 font-semibold text-white transition-colors hover:bg-navy-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {createSessionMutation.isPending ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : null}
                            Kirim permintaan
                        </button>
                    </form>
                </main>
            </StudentSubpageFrame>
        </>
    );
}
