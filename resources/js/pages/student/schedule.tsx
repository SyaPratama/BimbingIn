import { FormEvent, useMemo, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import { route } from '@/routes';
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

// Generate UUID v4
const generateUUID = (): string => {
	return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
		const r = (Math.random() * 16) | 0;
		const v = c === 'x' ? r : (r & 0x3) | 0x8;
		return v.toString(16);
	});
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
	const teamSlug = props.current_team?.slug ?? '';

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
		const totalMinutes = hours * 60 + minutes + parseInt(formState.duration);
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
				router.visit(
					route('student.schedule', { current_team: teamSlug })
				);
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
		const dayOfWeek = selectedDate.toLocaleDateString('id-ID', {
			weekday: 'long',
			timeZone: 'Asia/Jakarta',
		});

		// Find availability for this day of week
		const dayAvailability = availabilities.find(
			(av) => av.day_of_week.toLowerCase() === dayOfWeek.toLowerCase()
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

	return (
		<>
			<Head title="Jadwal Bimbingan" />

			<StudentShell
				userName={userName}
				teamSlug={teamSlug}
				activeTab="schedule"
			>
				<div className="flex-1 space-y-6">
					{/* Page Header */}
					<div>
						<h2 className="text-heading-h2 font-bold text-navy-900">
							Jadwal Bimbingan
						</h2>
						<p className="mt-1 text-sm text-slate-600">
							Pesan sesi bimbingan dengan dosen pembimbing Anda
						</p>
					</div>

					{/* Booking Form Card */}
					<Card className="border border-slate-200 bg-white p-6 shadow-sm">
						<form onSubmit={handleSubmit} className="space-y-6">
							{/* Supervision Selection */}
							<div>
								<label
									htmlFor="supervision"
									className="block text-sm font-semibold text-slate-900"
								>
									Pilih Pembimbing <span className="text-red-600">*</span>
								</label>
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
									disabled={isFormDisabled || supervisions.length === 0}
									className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-500 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/10 disabled:opacity-50"
								>
									<option value="">
										{isLoadingSupervisors
											? 'Memuat...'
											: 'Pilih pembimbing Anda'}
									</option>
									{supervisions.map((supervision: any) => (
										<option
											key={supervision.id}
											value={supervision.id}
										>
											{supervision.lecturer_name}
										</option>
									))}
								</select>
								{formErrors.supervisionId && (
									<p className="mt-1 text-xs text-red-600">
										{formErrors.supervisionId}
									</p>
								)}
							</div>

							{/* Two Column Layout for Date & Time */}
							<div className="grid gap-6 md:grid-cols-2">
								{/* Date */}
								<div>
									<label
										htmlFor="date"
										className="block text-sm font-semibold text-slate-900"
									>
										Tanggal <span className="text-red-600">*</span>
									</label>
									<Input
										id="date"
										type="date"
										value={formState.date}
										onChange={(e) =>
											setFormState((prev) => ({
												...prev,
												date: e.target.value,
												startTime: '',
											}))
										}
										disabled={
											isFormDisabled || !formState.supervisionId
										}
										className="mt-2"
									/>
									{formErrors.date && (
										<p className="mt-1 text-xs text-red-600">
											{formErrors.date}
										</p>
									)}
								</div>

								{/* Start Time */}
								<div>
									<label
										htmlFor="startTime"
										className="block text-sm font-semibold text-slate-900"
									>
										Jam Mulai <span className="text-red-600">*</span>
									</label>
									{isLoadingAvailabilities && formState.date ? (
										<Skeleton className="mt-2 h-10 rounded-lg" />
									) : timeSlots.length > 0 ? (
										<select
											id="startTime"
											value={formState.startTime}
											onChange={(e) =>
												setFormState((prev) => ({
													...prev,
													startTime: e.target.value,
												}))
											}
											disabled={
												isFormDisabled || timeSlots.length === 0
											}
											className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/10"
										>
											<option value="">
												Pilih jam mulai
											</option>
											{timeSlots.map((slot) => (
												<option key={slot} value={slot}>
													{slot}
												</option>
											))}
										</select>
									) : formState.date ? (
										<div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-700">
											Tidak ada jadwal tersedia untuk tanggal ini
										</div>
									) : (
										<Input
											id="startTime"
											type="time"
											value={formState.startTime}
											onChange={(e) =>
												setFormState((prev) => ({
													...prev,
													startTime: e.target.value,
												}))
											}
											disabled={isFormDisabled}
											className="mt-2"
										/>
									)}
									{formErrors.startTime && (
										<p className="mt-1 text-xs text-red-600">
											{formErrors.startTime}
										</p>
									)}
								</div>
							</div>

							{/* Two Column Layout for Duration & End Time (display only) */}
							<div className="grid gap-6 md:grid-cols-2">
								{/* Duration */}
								<div>
									<label
										htmlFor="duration"
										className="block text-sm font-semibold text-slate-900"
									>
										Durasi <span className="text-red-600">*</span>
									</label>
									<select
										id="duration"
										value={formState.duration}
										onChange={(e) =>
											setFormState((prev) => ({
												...prev,
												duration: e.target.value,
											}))
										}
										disabled={isFormDisabled}
										className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/10"
									>
										{DURATION_OPTIONS.map((opt) => (
											<option key={opt.value} value={opt.value}>
												{opt.label}
											</option>
										))}
									</select>
								</div>

								{/* End Time (display only) */}
								<div>
									<label className="block text-sm font-semibold text-slate-900">
										Jam Selesai
									</label>
									<div className="mt-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-700">
										{endTime || '—'}
									</div>
								</div>
							</div>

							{/* Topic */}
							<div>
								<label
									htmlFor="topic"
									className="block text-sm font-semibold text-slate-900"
								>
									Topik Bimbingan <span className="text-red-600">*</span>
								</label>
								<Input
									id="topic"
									type="text"
									placeholder="Contoh: Konsultasi Proposal Skripsi"
									maxLength={255}
									value={formState.topic}
									onChange={(e) =>
										setFormState((prev) => ({
											...prev,
											topic: e.target.value,
										}))
									}
									disabled={isFormDisabled}
									className="mt-2"
								/>
								<p className="mt-1 text-xs text-slate-500">
									{formState.topic.length}/255
								</p>
								{formErrors.topic && (
									<p className="mt-1 text-xs text-red-600">
										{formErrors.topic}
									</p>
								)}
							</div>

							{/* Agenda Notes (Optional) */}
							<div>
								<label
									htmlFor="agendaNotes"
									className="block text-sm font-semibold text-slate-900"
								>
									Catatan Agenda <span className="text-slate-500">(Opsional)</span>
								</label>
								<textarea
									id="agendaNotes"
									placeholder="Tambahkan catatan atau hal yang ingin didiskusikan..."
									maxLength={10000}
									value={formState.agendaNotes}
									onChange={(e) =>
										setFormState((prev) => ({
											...prev,
											agendaNotes: e.target.value,
										}))
									}
									disabled={isFormDisabled}
									rows={4}
									className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-500 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/10 disabled:opacity-50"
								/>
								<p className="mt-1 text-xs text-slate-500">
									{formState.agendaNotes.length}/10000
								</p>
							</div>

							{/* Mode & Location */}
							<div className="grid gap-6 md:grid-cols-2">
								{/* Mode */}
								<div>
									<label
										htmlFor="mode"
										className="block text-sm font-semibold text-slate-900"
									>
										Mode <span className="text-red-600">*</span>
									</label>
									<select
										id="mode"
										value={formState.mode}
										onChange={(e) =>
											setFormState((prev) => ({
												...prev,
												mode: e.target.value as GuidanceMode,
											}))
										}
										disabled={isFormDisabled}
										className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 focus:border-navy-500 focus:outline-none focus:ring-2 focus:ring-navy-500/10"
									>
										{MODE_OPTIONS.map((opt) => (
											<option key={opt.value} value={opt.value}>
												{opt.label}
											</option>
										))}
									</select>
									{formErrors.mode && (
										<p className="mt-1 text-xs text-red-600">
											{formErrors.mode}
										</p>
									)}
								</div>

								{/* Location/URL */}
								<div>
									<label
										htmlFor="locationOrUrl"
										className="block text-sm font-semibold text-slate-900"
									>
										{formState.mode === 'online'
											? 'Link Zoom/Google Meet'
											: 'Lokasi'}{' '}
										{formState.mode === 'online' && (
											<span className="text-slate-500">(Opsional)</span>
										)}
									</label>
									<Input
										id="locationOrUrl"
										type="text"
										placeholder={
											formState.mode === 'online'
												? 'https://zoom.us/...'
												: 'Ruang Dosen / Lapangan'
										}
										value={formState.locationOrUrl}
										onChange={(e) =>
											setFormState((prev) => ({
												...prev,
												locationOrUrl: e.target.value,
											}))
										}
										disabled={isFormDisabled}
										className="mt-2"
									/>
								</div>
							</div>

							{/* Error Message */}
							{formErrors.submit && (
								<div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
									{formErrors.submit}
								</div>
							)}

							{/* Submit Button */}
							<div className="flex gap-3 pt-4">
								<Button
									type="submit"
									disabled={isFormDisabled}
									className="flex items-center gap-2"
								>
									{isSubmitting && (
										<Spinner className="size-4" />
									)}
									Pesan Sesi Bimbingan
								</Button>
								<Button
									type="button"
									variant="secondary"
									onClick={() =>
										router.visit(
											route('dashboard', {
												current_team: teamSlug,
											})
										)
									}
									disabled={isSubmitting}
								>
									Batal
								</Button>
							</div>
						</form>
					</Card>

					{/* Info Section */}
					<Card className="border border-blue-200 bg-blue-50 p-4">
						<h3 className="font-semibold text-blue-900">Informasi Penting</h3>
						<ul className="mt-2 space-y-1 text-sm text-blue-800">
							<li>
								• Pesan bimbingan minimal 2 jam sebelum waktu yang diinginkan
							</li>
							<li>
								• Anda dapat membatalkan bimbingan hingga 2 jam sebelum jadwal
							</li>
							<li>
								• Catatan sesi dapat diisi setelah bimbingan dilaksanakan dan
								disetujui oleh dosen
							</li>
						</ul>
					</Card>
				</div>
			</StudentShell>
		</>
	);
}
