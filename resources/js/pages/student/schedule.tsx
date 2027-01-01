import { FormEvent, useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { schedule as scheduleRoute } from '@/routes/student';
import { Spinner } from '@/components/ui/spinner';
import { StudentShell } from '@/domains/student/components/student-shell';
import {
    useCreateSession,
    useStudentAvailabilities,
    useStudentSupervisions,
} from '@/domains/student/hooks/use-student-portal';
import { isWithinAvailabilityWindow } from '@/domains/student/utils/student-session-view';
import { toJakartaISOString } from '@/domains/student/utils/student-session-view';
import type { GuidanceMode } from '@/shared/constants/enums';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { ChevronLeft, Info } from 'lucide-react';

// Generate UUID v4
const generateUUID = (): string => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
        /[xy]/g,
        function (c) {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        },
    );
};

type StudentScheduleProps = {
    errors?: Record<string, string>;
};

const DURATION_OPTIONS = [
    { value: '15', label: '15 menit' },
    { value: '30', label: '30 menit' },
    { value: '45', label: '45 menit' },
    { value: '60', label: '1 jam' },
    { value: '90', label: '1.5 jam' },
    { value: '120', label: '2 jam' },
    { value: '150', label: '2.5 jam' },
    { value: '180', label: '3 jam' },
];

const MODE_OPTIONS = [
    { value: 'offline', label: 'Tatap muka' },
    { value: 'online', label: 'Daring' },
];

export default function StudentSchedule({ errors = {} }: StudentScheduleProps) {
    const { props } = usePage<any>();
    const userName = props.auth?.user?.name ?? 'Mahasiswa';
    const teamSlug = props.teamSlug ?? '';

    const [formState, setFormState] = useState({
        supervisionId: '',
        date: '',
        startTime: '',
        duration: '60',
        topic: '',
        agendaNotes: '',
        mode: 'offline' as GuidanceMode,
        locationOrUrl: '',
    });

    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Fetch supervisions
    const { data: supervisions = [], isLoading: isLoadingSupervisors } =
        useStudentSupervisions();

    // Fetch availabilities based on selected supervision and date
    const { data: availabilities = [], isLoading: isLoadingAvailabilities } =
        useStudentAvailabilities(formState.supervisionId, formState.date);

    // Create session mutation
    const createSessionMutation = useCreateSession();

    // Calculate end time based on start time and duration
    const endTime = useMemo(() => {
        if (!formState.startTime || !formState.duration) return '';

        const [hours, minutes] = formState.startTime.split(':').map(Number);
        const totalMinutes =
            hours * 60 + minutes + parseInt(formState.duration);
        const endHours = Math.floor(totalMinutes / 60);
        const endMinutes = totalMinutes % 60;

        return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
    }, [formState.startTime, formState.duration]);

    // Validate form
    const validateForm = (): boolean => {
        const errors: Record<string, string> = {};

        if (!formState.supervisionId) {
            errors.supervisionId = 'Pilih pembimbing terlebih dahulu';
        }
        if (!formState.date) {
            errors.date = 'Tanggal wajib diisi';
        }
        if (!formState.startTime) {
            errors.startTime = 'Jam mulai wajib diisi';
        }
        if (!formState.topic.trim()) {
            errors.topic = 'Topik bimbingan wajib diisi';
        }
        if (!formState.mode) {
            errors.mode = 'Mode bimbingan wajib dipilih';
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    // Handle form submit
    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (!validateForm()) {
            toast.error('Mohon lengkapi semua field yang wajib diisi');
            return;
        }

        setIsSubmitting(true);

        try {
            // Combine date and start time into ISO string
            const [hours, minutes] = formState.startTime.split(':').map(Number);
            const [year, month, day] = formState.date.split('-').map(Number);

            const dateObj = new Date(year, month - 1, day, hours, minutes);
            const scheduledAt = toJakartaISOString(dateObj);

            const payload = {
                supervision_id: formState.supervisionId,
                topic: formState.topic,
                agenda_notes: formState.agendaNotes || null,
                scheduled_at: scheduledAt,
                duration_minutes: parseInt(formState.duration),
                mode: formState.mode,
                location_or_url: formState.locationOrUrl || null,
                idempotency_key: generateUUID(),
            };

            await createSessionMutation.mutateAsync(payload);

            toast.success('Sesi bimbingan berhasil dipesan');

            // Redirect to session detail after successful booking
            setTimeout(() => {
                // Fetch the newly created session to get its ID
                router.visit(scheduleRoute({ current_team: teamSlug }).url);
            }, 1000);
        } catch (error) {
            const errorMessage =
                error instanceof Error
                    ? error.message
                    : 'Gagal memesan sesi bimbingan';
            toast.error(errorMessage);
            setFormErrors({ submit: errorMessage });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Get available time slots for the day
    const timeSlots = useMemo(() => {
        if (!formState.date || availabilities.length === 0) return [];

        // Parse selected date
        const [year, month, day] = formState.date.split('-').map(Number);
        const selectedDate = new Date(year, month - 1, day);
        // Convert JS day (0=Sun...6=Sat) to ISO day (1=Mon...7=Sun)
        const isoDay = ((selectedDate.getDay() + 6) % 7) + 1;

        // Find availability for this day of week
        const dayAvailability = availabilities.find(
            (av) => av.day_of_week === isoDay,
        );

        if (!dayAvailability) return [];

        // Generate time slots in 15-minute intervals within availability window
        const slots = [];
        const [startHour, startMin] = dayAvailability.start_time
            .split(':')
            .map(Number);
        const [endHour, endMin] = dayAvailability.end_time
            .split(':')
            .map(Number);

        let currentTime = new Date();
        currentTime.setHours(startHour, startMin, 0, 0);
        const endTime = new Date();
        endTime.setHours(endHour, endMin, 0, 0);

        // Subtract duration to ensure slot + duration doesn't exceed end time
        const durationMinutes = parseInt(formState.duration);
        endTime.setMinutes(endTime.getMinutes() - durationMinutes);

        while (currentTime <= endTime) {
            const hours = String(currentTime.getHours()).padStart(2, '0');
            const minutes = String(currentTime.getMinutes()).padStart(2, '0');
            slots.push(`${hours}:${minutes}`);
            currentTime.setMinutes(currentTime.getMinutes() + 15);
        }

        return slots;
    }, [formState.date, availabilities, formState.duration]);

    const isLoading = isLoadingSupervisors || isLoadingAvailabilities;
    const isFormDisabled = isSubmitting || isLoading;

    // Helper: format date for display
    const formatDateForDisplay = (dateStr: string) => {
        if (!dateStr) return null;
        const [year, month, day] = dateStr.split('-').map(Number);
        const date = new Date(year, month - 1, day);
        const dayName = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][
            date.getDay()
        ];
        return { dayName, day };
    };

    // Generate next 4 available dates for date picker
    const availableDates = useMemo(() => {
        if (!formState.supervisionId) return [];
        const dates = [];
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        for (let i = 0; i < 4; i++) {
            const d = new Date(today);
            d.setDate(d.getDate() + i);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            const dateStr = `${year}-${month}-${day}`;
            dates.push(dateStr);
        }
        return dates;
    }, [formState.supervisionId]);

    return (
        <>
            <Head title="Jadwal Bimbingan" />

            <StudentShell
                userName={userName}
                teamSlug={teamSlug}
                activeTab="schedule"
            >
                {/* Page Header with Back Button */}
                <div className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
                    <button
                        onClick={() => router.visit(`/${teamSlug}/dashboard`)}
                        className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100 active:bg-slate-200"
                    >
                        <ChevronLeft className="h-5 w-5 text-slate-700" />
                    </button>
                    <h1 className="text-lg font-semibold text-slate-900">
                        Ajukan jadwal
                    </h1>
                </div>

                {/* Form Content */}
                <form
                    onSubmit={handleSubmit}
                    className="flex-1 overflow-y-auto"
                >
                    <div className="space-y-4 px-4 py-6 sm:px-6">
                        {/* Lecturer Card */}
                        {formState.supervisionId && supervisions.length > 0 && (
                            <div className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
                                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-navy-100">
                                    <span className="text-xs font-semibold text-navy-800">
                                        {supervisions
                                            .find(
                                                (s) =>
                                                    s.id ===
                                                    formState.supervisionId,
                                            )
                                            ?.lecturer?.name?.split(' ')
                                            .slice(0, 2)
                                            .map((n) => n[0])
                                            .join('')
                                            .toUpperCase() || 'XX'}
                                    </span>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold text-slate-900">
                                        {
                                            supervisions.find(
                                                (s) =>
                                                    s.id ===
                                                    formState.supervisionId,
                                            )?.lecturer?.name
                                        }
                                    </p>
                                    <p className="truncate text-xs text-slate-500">
                                        {
                                            supervisions.find(
                                                (s) =>
                                                    s.id ===
                                                    formState.supervisionId,
                                            )?.department_name
                                        }{' '}
                                        · 2 slot tersisa
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Supervision Selection Dropdown */}
                        <>
                            <div>
                                <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                                    Pilih Dosen Pembimbing
                                </p>
                            </div>
                            <select
                                id="supervision"
                                value={formState.supervisionId}
                                onChange={(e) =>
                                    setFormState((prev) => ({
                                        ...prev,
                                        supervisionId: e.target.value,
                                        date: '',
                                        startTime: '',
                                    }))
                                }
                                disabled={
                                    isFormDisabled || supervisions.length === 0
                                }
                                className="focus:border-navy-500 focus:ring-navy-500/10 w-full rounded-2xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:outline-none disabled:opacity-50"
                            >
                                <option value="">
                                    {isLoadingSupervisors
                                        ? 'Memuat...'
                                        : 'Pilih dosen pembimbing'}
                                </option>
                                {supervisions.map((supervision: any) => (
                                    <option
                                        key={supervision.id}
                                        value={supervision.id}
                                    >
                                        {supervision.lecturer.name}
                                    </option>
                                ))}
                            </select>
                            {formErrors.supervisionId && (
                                <p className="mt-1 text-xs text-red-600">
                                    {formErrors.supervisionId}
                                </p>
                            )}
                        </>

                        {/* Date Picker Grid */}
                        {formState.supervisionId && (
                            <>
                                <div>
                                    <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                                        Pilih tanggal
                                    </p>
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                    {availableDates.map((dateStr) => {
                                        const display =
                                            formatDateForDisplay(dateStr);
                                        const isSelected =
                                            formState.date === dateStr;
                                        return (
                                            <button
                                                key={dateStr}
                                                type="button"
                                                onClick={() =>
                                                    setFormState((prev) => ({
                                                        ...prev,
                                                        date: dateStr,
                                                        startTime: '',
                                                    }))
                                                }
                                                disabled={isFormDisabled}
                                                className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 transition-all ${
                                                    isSelected
                                                        ? 'bg-navy-800 text-white'
                                                        : 'border border-slate-300 bg-white text-slate-700 hover:border-slate-400'
                                                } disabled:cursor-not-allowed disabled:opacity-50`}
                                            >
                                                <span className="text-xs font-medium">
                                                    {display?.dayName}
                                                </span>
                                                <span className="text-sm font-semibold">
                                                    {display?.day}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                                {formErrors.date && (
                                    <p className="text-xs text-red-600">
                                        {formErrors.date}
                                    </p>
                                )}
                            </>
                        )}

                        {/* Time Slots */}
                        {formState.date && (
                            <>
                                <div>
                                    <p className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
                                        Pilih slot
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        Waktu Indonesia Barat (WIB)
                                    </p>
                                </div>

                                {isLoadingAvailabilities ? (
                                    <div className="space-y-2">
                                        <Skeleton className="h-16 rounded-2xl" />
                                        <Skeleton className="h-16 rounded-2xl" />
                                    </div>
                                ) : timeSlots.length > 0 ? (
                                    <div className="space-y-2">
                                        {timeSlots.map((slot, idx) => {
                                            const isSelected =
                                                formState.startTime === slot;
                                            const slotAvailability =
                                                availabilities.find((av) => {
                                                    const [year, month, day] =
                                                        formState.date
                                                            .split('-')
                                                            .map(Number);
                                                    const selectedDate =
                                                        new Date(
                                                            year,
                                                            month - 1,
                                                            day,
                                                        );
                                                    const isoDay =
                                                        ((selectedDate.getDay() +
                                                            6) %
                                                            7) +
                                                        1;
                                                    return (
                                                        av.day_of_week ===
                                                        isoDay
                                                    );
                                                });

                                            // Check if slot is available (has slots remaining)
                                            const isBooked = idx >= 2; // mock: after 2 slots, mark as booked

                                            return (
                                                <button
                                                    key={slot}
                                                    type="button"
                                                    onClick={() =>
                                                        !isBooked &&
                                                        setFormState(
                                                            (prev) => ({
                                                                ...prev,
                                                                startTime: slot,
                                                            }),
                                                        )
                                                    }
                                                    disabled={
                                                        isFormDisabled ||
                                                        isBooked
                                                    }
                                                    className={`border-1.5 flex w-full items-center gap-3 rounded-2xl p-3 transition-all ${
                                                        isSelected && !isBooked
                                                            ? 'bg-navy-50 border-navy-700'
                                                            : isBooked
                                                              ? 'border-slate-200 bg-white opacity-60'
                                                              : 'border-slate-300 bg-white hover:border-slate-400'
                                                    } disabled:cursor-not-allowed`}
                                                >
                                                    <div
                                                        className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border-2 ${
                                                            isSelected &&
                                                            !isBooked
                                                                ? 'border-navy-700 bg-navy-700'
                                                                : 'border-slate-300'
                                                        }`}
                                                    >
                                                        {isSelected &&
                                                            !isBooked && (
                                                                <svg
                                                                    className="h-3 w-3 text-white"
                                                                    viewBox="0 0 24 24"
                                                                    fill="currentColor"
                                                                >
                                                                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                                                                </svg>
                                                            )}
                                                    </div>
                                                    <div className="flex-1 text-left">
                                                        <p className="text-sm font-semibold text-slate-900">
                                                            {slot} –{' '}
                                                            {endTime || '--:--'}
                                                        </p>
                                                        <p className="text-xs text-slate-500">
                                                            {isBooked
                                                                ? 'Sudah terisi mahasiswa lain'
                                                                : 'Tatap muka · Ruang FST 2.03'}
                                                        </p>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
                                        Tidak ada jadwal tersedia untuk tanggal
                                        ini
                                    </div>
                                )}
                                {formErrors.startTime && (
                                    <p className="text-xs text-red-600">
                                        {formErrors.startTime}
                                    </p>
                                )}
                            </>
                        )}

                        {/* Topic */}
                        <>
                            <div>
                                <label
                                    htmlFor="topic"
                                    className="text-xs font-semibold tracking-wide text-slate-600 uppercase"
                                >
                                    Topik yang ingin dibahas
                                </label>
                            </div>
                            <textarea
                                id="topic"
                                placeholder="Contoh: kerangka Bab 3, instrumen wawancara, dan jadwal pengambilan data."
                                maxLength={255}
                                value={formState.topic}
                                onChange={(e) =>
                                    setFormState((prev) => ({
                                        ...prev,
                                        topic: e.target.value,
                                    }))
                                }
                                disabled={isFormDisabled}
                                className="focus:border-navy-500 focus:ring-navy-500/10 h-24 w-full resize-none rounded-2xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:ring-2 focus:outline-none disabled:opacity-50"
                            />
                            <p className="text-xs text-slate-500">
                                {formState.topic.length}/255
                            </p>
                            {formErrors.topic && (
                                <p className="text-xs text-red-600">
                                    {formErrors.topic}
                                </p>
                            )}
                        </>

                        {/* Info Note */}
                        <div className="bg-navy-50 flex gap-3 rounded-2xl px-3 py-2.5">
                            <Info className="mt-0.5 h-4.5 w-4.5 flex-shrink-0 text-navy-700" />
                            <p className="text-xs text-slate-600">
                                Dosen menerima notifikasi setelah kamu mengirim.
                                Pembatalan paling lambat 24 jam sebelum sesi.
                            </p>
                        </div>

                        {/* Error Message */}
                        {formErrors.submit && (
                            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                {formErrors.submit}
                            </div>
                        )}
                    </div>

                    {/* Sticky CTA Button */}
                    <div className="sticky bottom-0 flex gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
                        <Button
                            type="submit"
                            disabled={isFormDisabled}
                            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-navy-800 py-3 font-semibold text-white hover:bg-navy-900"
                        >
                            {isSubmitting && <Spinner className="size-4" />}
                            Kirim permintaan
                        </Button>
                    </div>
                </form>
            </StudentShell>
        </>
    );
}
