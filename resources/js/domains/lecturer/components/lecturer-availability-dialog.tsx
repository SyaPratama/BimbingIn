import { useState } from 'react';
import { CalendarOff, Plus, Trash2 } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import type { GuidanceMode } from '@/shared/constants/enums';
import type { AvailabilityRuleInput } from '@/shared/types/api';
import { AppError } from '@/shared/types/errors';
import {
    useAvailabilityExceptions,
    useCreateAvailabilityException,
    useDeleteAvailabilityException,
    useUpdateLecturerAvailabilities,
} from '../hooks/use-lecturer-portal';

const DAY_OPTIONS = [
    { value: 1, label: 'Senin' },
    { value: 2, label: 'Selasa' },
    { value: 3, label: 'Rabu' },
    { value: 4, label: 'Kamis' },
    { value: 5, label: 'Jumat' },
    { value: 6, label: 'Sabtu' },
    { value: 7, label: 'Minggu' },
] as const;

const defaultRule = (): AvailabilityRuleInput => ({
    day_of_week: 1,
    start_time: '09:00',
    end_time: '12:00',
    max_quota: 3,
    default_mode: 'offline',
    default_location: '',
    is_active: true,
});

export const LecturerAvailabilityDialog = ({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) => {
    const [tab, setTab] = useState<'slots' | 'exceptions'>('slots');
    const [rules, setRules] = useState<AvailabilityRuleInput[]>([
        defaultRule(),
    ]);
    const [slotMessage, setSlotMessage] = useState<string | null>(null);
    const [slotError, setSlotError] = useState<string | null>(null);
    const [exceptionDate, setExceptionDate] = useState('');
    const [exceptionReason, setExceptionReason] = useState('');
    const [exceptionError, setExceptionError] = useState<string | null>(null);
    const [exceptionStatus, setExceptionStatus] = useState<string | null>(null);

    const updateSlotsMutation = useUpdateLecturerAvailabilities();
    const exceptionsQuery = useAvailabilityExceptions(open);
    const createExceptionMutation = useCreateAvailabilityException();
    const deleteExceptionMutation = useDeleteAvailabilityException();

    const updateRule = <K extends keyof AvailabilityRuleInput>(
        index: number,
        key: K,
        value: AvailabilityRuleInput[K],
    ) => {
        setRules((current) =>
            current.map((item, idx) =>
                idx === index ? { ...item, [key]: value } : item,
            ),
        );
        setSlotMessage(null);
        setSlotError(null);
    };

    const handleSaveSlots = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSlotMessage(null);
        setSlotError(null);

        for (const rule of rules) {
            if (rule.end_time <= rule.start_time) {
                setSlotError(
                    'Jam selesai harus lebih besar dari jam mulai pada setiap slot.',
                );
                return;
            }
            if (!Number.isInteger(rule.max_quota) || rule.max_quota < 1) {
                setSlotError('Kuota per slot minimal 1.');
                return;
            }
        }

        try {
            await updateSlotsMutation.mutateAsync({
                availabilities: rules.map((rule) => ({
                    day_of_week: rule.day_of_week,
                    start_time: rule.start_time,
                    end_time: rule.end_time,
                    max_quota: rule.max_quota,
                    default_mode: rule.default_mode,
                    default_location: rule.default_location?.trim() || null,
                    is_active: rule.is_active ?? true,
                })),
            });
            setSlotMessage('Slot ketersediaan berulang berhasil disimpan.');
        } catch (error) {
            setSlotError(
                error instanceof AppError && error.message
                    ? error.message
                    : 'Gagal menyimpan slot ketersediaan. Coba lagi.',
            );
        }
    };

    const handleAddException = async (
        event: React.FormEvent<HTMLFormElement>,
    ) => {
        event.preventDefault();
        setExceptionError(null);
        setExceptionStatus(null);

        if (!exceptionDate) {
            setExceptionError('Tanggal pengecualian wajib diisi.');
            return;
        }

        try {
            await createExceptionMutation.mutateAsync({
                exception_date: exceptionDate,
                reason: exceptionReason.trim() || null,
            });
            setExceptionDate('');
            setExceptionReason('');
            setExceptionStatus('Tanggal libur / pengecualian ditambahkan.');
        } catch (error) {
            setExceptionError(
                error instanceof AppError && error.message
                    ? error.message
                    : 'Gagal menyimpan pengecualian tanggal.',
            );
        }
    };

    const handleDeleteException = async (id: string) => {
        setExceptionError(null);
        setExceptionStatus(null);
        try {
            await deleteExceptionMutation.mutateAsync(id);
            setExceptionStatus('Pengecualian tanggal dihapus.');
        } catch {
            setExceptionError('Gagal menghapus pengecualian tanggal.');
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[680px]">
                <DialogHeader>
                    <DialogTitle>
                        Kelola slot & pengecualian tanggal
                    </DialogTitle>
                    <DialogDescription>
                        Atur jadwal ketersediaan berulang dan tanggal Anda tidak
                        tersedia.
                    </DialogDescription>
                </DialogHeader>

                <div
                    role="tablist"
                    aria-label="Pengaturan ketersediaan"
                    className="flex gap-2"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'slots'}
                        onClick={() => setTab('slots')}
                        className={`rounded-full border px-4 py-1.5 text-xs font-semibold ${
                            tab === 'slots'
                                ? 'border-navy-800 bg-navy-800 text-white'
                                : 'border-[#DCE3EC] bg-white text-[#46566B]'
                        }`}
                    >
                        Slot berulang
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'exceptions'}
                        onClick={() => setTab('exceptions')}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold ${
                            tab === 'exceptions'
                                ? 'border-navy-800 bg-navy-800 text-white'
                                : 'border-[#DCE3EC] bg-white text-[#46566B]'
                        }`}
                    >
                        <CalendarOff aria-hidden="true" className="size-3.5" />
                        Pengecualian tanggal
                    </button>
                </div>

                {tab === 'slots' ? (
                    <form
                        onSubmit={(event) => void handleSaveSlots(event)}
                        className="flex flex-col gap-3"
                    >
                        <div className="flex flex-col gap-3">
                            {rules.map((rule, index) => (
                                <div
                                    key={index}
                                    className="grid gap-3 rounded-xl border border-[#DCE3EC] bg-[#F9FBFD] p-3.5 sm:grid-cols-2"
                                >
                                    <label className="flex flex-col gap-1 text-xs font-semibold text-[#46566B]">
                                        Hari
                                        <select
                                            value={rule.day_of_week}
                                            onChange={(event) =>
                                                updateRule(
                                                    index,
                                                    'day_of_week',
                                                    Number(event.target.value),
                                                )
                                            }
                                            className="h-10 rounded-lg border border-[#DCE3EC] bg-white px-2.5 text-sm font-normal text-[#101B2D]"
                                        >
                                            {DAY_OPTIONS.map((day) => (
                                                <option
                                                    key={day.value}
                                                    value={day.value}
                                                >
                                                    {day.label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1 text-xs font-semibold text-[#46566B]">
                                        Mode default
                                        <select
                                            value={rule.default_mode}
                                            onChange={(event) =>
                                                updateRule(
                                                    index,
                                                    'default_mode',
                                                    event.target
                                                        .value as GuidanceMode,
                                                )
                                            }
                                            className="h-10 rounded-lg border border-[#DCE3EC] bg-white px-2.5 text-sm font-normal text-[#101B2D]"
                                        >
                                            <option value="offline">
                                                Tatap muka
                                            </option>
                                            <option value="online">
                                                Daring
                                            </option>
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-1 text-xs font-semibold text-[#46566B]">
                                        Jam mulai
                                        <input
                                            type="time"
                                            required
                                            value={rule.start_time}
                                            onChange={(event) =>
                                                updateRule(
                                                    index,
                                                    'start_time',
                                                    event.target.value,
                                                )
                                            }
                                            className="h-10 rounded-lg border border-[#DCE3EC] bg-white px-2.5 text-sm font-normal text-[#101B2D]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 text-xs font-semibold text-[#46566B]">
                                        Jam selesai
                                        <input
                                            type="time"
                                            required
                                            value={rule.end_time}
                                            onChange={(event) =>
                                                updateRule(
                                                    index,
                                                    'end_time',
                                                    event.target.value,
                                                )
                                            }
                                            className="h-10 rounded-lg border border-[#DCE3EC] bg-white px-2.5 text-sm font-normal text-[#101B2D]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 text-xs font-semibold text-[#46566B]">
                                        Kuota per hari
                                        <input
                                            type="number"
                                            min="1"
                                            required
                                            value={rule.max_quota}
                                            onChange={(event) =>
                                                updateRule(
                                                    index,
                                                    'max_quota',
                                                    Number(event.target.value),
                                                )
                                            }
                                            className="h-10 rounded-lg border border-[#DCE3EC] bg-white px-2.5 text-sm font-normal text-[#101B2D]"
                                        />
                                    </label>
                                    <label className="flex flex-col gap-1 text-xs font-semibold text-[#46566B]">
                                        Lokasi / tautan default
                                        <input
                                            type="text"
                                            maxLength={255}
                                            placeholder="Ruang 101 atau tautan Meet"
                                            value={rule.default_location ?? ''}
                                            onChange={(event) =>
                                                updateRule(
                                                    index,
                                                    'default_location',
                                                    event.target.value,
                                                )
                                            }
                                            className="h-10 rounded-lg border border-[#DCE3EC] bg-white px-2.5 text-sm font-normal text-[#101B2D]"
                                        />
                                    </label>
                                    {rules.length > 1 ? (
                                        <div className="sm:col-span-2 sm:text-right">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setRules((current) =>
                                                        current.filter(
                                                            (_, idx) =>
                                                                idx !== index,
                                                        ),
                                                    )
                                                }
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B42318] hover:underline"
                                            >
                                                <Trash2
                                                    aria-hidden="true"
                                                    className="size-3.5"
                                                />
                                                Hapus slot
                                            </button>
                                        </div>
                                    ) : null}
                                </div>
                            ))}
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setRules((current) => [
                                    ...current,
                                    defaultRule(),
                                ])
                            }
                            className="inline-flex h-10 w-fit items-center gap-1.5 rounded-full border border-[#DCE3EC] bg-white px-4 text-xs font-semibold text-navy-800 hover:bg-navy-050"
                        >
                            <Plus aria-hidden="true" className="size-3.5" />
                            Tambah slot
                        </button>

                        {slotError ? (
                            <p role="alert" className="text-xs text-[#B42318]">
                                {slotError}
                            </p>
                        ) : null}
                        {slotMessage ? (
                            <p role="status" className="text-xs text-[#137444]">
                                {slotMessage}
                            </p>
                        ) : null}

                        <DialogFooter>
                            <button
                                type="button"
                                onClick={() => onOpenChange(false)}
                                className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE3EC] px-4 text-xs font-semibold text-navy-800"
                            >
                                Tutup
                            </button>
                            <button
                                type="submit"
                                disabled={updateSlotsMutation.isPending}
                                className="inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-5 text-xs font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
                            >
                                {updateSlotsMutation.isPending
                                    ? 'Menyimpan...'
                                    : 'Simpan slot'}
                            </button>
                        </DialogFooter>
                    </form>
                ) : (
                    <div className="flex flex-col gap-4">
                        <form
                            onSubmit={(event) => void handleAddException(event)}
                            className="grid gap-3 rounded-xl border border-[#DCE3EC] bg-[#F9FBFD] p-4 sm:grid-cols-[160px_minmax(0,1fr)_auto] sm:items-end"
                        >
                            <label className="flex flex-col gap-1 text-xs font-semibold text-[#46566B]">
                                Tanggal
                                <input
                                    type="date"
                                    required
                                    value={exceptionDate}
                                    onChange={(event) =>
                                        setExceptionDate(event.target.value)
                                    }
                                    className="h-10 rounded-lg border border-[#DCE3EC] bg-white px-2.5 text-sm font-normal text-[#101B2D]"
                                />
                            </label>
                            <label className="flex flex-col gap-1 text-xs font-semibold text-[#46566B]">
                                Alasan (opsional)
                                <input
                                    type="text"
                                    maxLength={255}
                                    placeholder="Rapat / dinas luar"
                                    value={exceptionReason}
                                    onChange={(event) =>
                                        setExceptionReason(event.target.value)
                                    }
                                    className="h-10 rounded-lg border border-[#DCE3EC] bg-white px-2.5 text-sm font-normal text-[#101B2D]"
                                />
                            </label>
                            <button
                                type="submit"
                                disabled={createExceptionMutation.isPending}
                                className="inline-flex h-10 items-center justify-center rounded-full bg-navy-800 px-4 text-xs font-semibold text-white hover:bg-navy-700 disabled:opacity-60"
                            >
                                Tambah
                            </button>
                        </form>

                        {exceptionError ? (
                            <p role="alert" className="text-xs text-[#B42318]">
                                {exceptionError}
                            </p>
                        ) : null}
                        {exceptionStatus ? (
                            <p role="status" className="text-xs text-[#137444]">
                                {exceptionStatus}
                            </p>
                        ) : null}

                        <ul
                            aria-label="Daftar pengecualian tanggal"
                            className="flex flex-col divide-y divide-[#DCE3EC] rounded-xl border border-[#DCE3EC] bg-white"
                        >
                            {exceptionsQuery.isPending ? (
                                <li className="px-4 py-4 text-xs text-[#5A6A80]">
                                    Memuat pengecualian tanggal...
                                </li>
                            ) : (exceptionsQuery.data ?? []).length === 0 ? (
                                <li className="px-4 py-4 text-xs text-[#5A6A80]">
                                    Belum ada pengecualian tanggal mendatang.
                                </li>
                            ) : (
                                (exceptionsQuery.data ?? []).map((item) => (
                                    <li
                                        key={item.id}
                                        className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
                                    >
                                        <div>
                                            <p className="font-semibold text-[#101B2D]">
                                                {item.exception_date}
                                            </p>
                                            {item.reason ? (
                                                <p className="text-xs text-[#5A6A80]">
                                                    {item.reason}
                                                </p>
                                            ) : null}
                                        </div>
                                        <button
                                            type="button"
                                            disabled={
                                                deleteExceptionMutation.isPending
                                            }
                                            onClick={() =>
                                                void handleDeleteException(
                                                    item.id,
                                                )
                                            }
                                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#B42318] hover:underline disabled:opacity-60"
                                        >
                                            <Trash2
                                                aria-hidden="true"
                                                className="size-3.5"
                                            />
                                            Hapus
                                        </button>
                                    </li>
                                ))
                            )}
                        </ul>

                        <DialogFooter>
                            <button
                                type="button"
                                onClick={() => onOpenChange(false)}
                                className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCE3EC] px-4 text-xs font-semibold text-navy-800"
                            >
                                Tutup
                            </button>
                        </DialogFooter>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
