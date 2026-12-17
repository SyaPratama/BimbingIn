<?php

namespace Tests\Feature\Services;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Enums\GuidanceMode;
use App\Enums\GuidanceSessionDecision;
use App\Enums\GuidanceSessionStatus;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Models\GuidanceSession;
use App\Models\LecturerAvailability;
use App\Models\Supervision;
use App\Models\User;
use App\Services\GuidanceSessionBookingService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class GuidanceSessionBookingServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_booking_replays_same_idempotency_key_without_creating_a_second_session(): void
    {
        [$student, $supervision, $scheduledAt] = $this->bookingContext();
        $input = $this->bookingInput($scheduledAt);
        $service = app(GuidanceSessionBookingService::class);

        $first = $service->create($student, $supervision->getKey(), $input, 'client-key-1');
        $replayed = $service->create($student, $supervision->getKey(), $input, 'client-key-1');

        $this->assertSame($first->getKey(), $replayed->getKey());
        $this->assertDatabaseCount('guidance_sessions', 1);
        $this->assertDatabaseCount('scheduling_idempotencies', 1);
    }

    public function test_reusing_idempotency_key_with_different_payload_is_rejected(): void
    {
        [$student, $supervision, $scheduledAt] = $this->bookingContext();
        $service = app(GuidanceSessionBookingService::class);
        $service->create($student, $supervision->getKey(), $this->bookingInput($scheduledAt), 'client-key-2');

        try {
            $service->create($student, $supervision->getKey(), $this->bookingInput($scheduledAt, 'different topic'), 'client-key-2');
            $this->fail('Expected an idempotency mismatch exception.');
        } catch (SchedulingDomainException $exception) {
            $this->assertSame(SchedulingErrorCode::IdempotencyKeyReused->value, $exception->getErrorCode());
        }
    }

    public function test_blank_idempotency_key_is_rejected_before_booking(): void
    {
        [$student, $supervision, $scheduledAt] = $this->bookingContext();

        $this->expectException(SchedulingDomainException::class);
        $this->expectExceptionMessage('idempotency key is required');

        app(GuidanceSessionBookingService::class)->create(
            $student,
            $supervision->getKey(),
            $this->bookingInput($scheduledAt),
            '   ',
        );
    }

    public function test_booking_detects_overlap_from_another_student_of_the_same_lecturer(): void
    {
        $lecturer = User::factory()->dosen()->create();
        $studentOne = User::factory()->mahasiswa()->create();
        $studentTwo = User::factory()->mahasiswa()->create();
        $supervisionOne = $this->makeSupervision($studentOne, $lecturer);
        $supervisionTwo = $this->makeSupervision($studentTwo, $lecturer, 'pembimbing_2');
        $scheduledAt = Carbon::now()->addDays(3)->setTime(10, 0, 0);
        LecturerAvailability::factory()->create([
            'lecturer_id' => $lecturer->id,
            'day_of_week' => $scheduledAt->dayOfWeekIso,
            'start_time' => '09:00:00',
            'end_time' => '12:00:00',
            'max_quota' => 3,
        ]);
        GuidanceSession::factory()->create([
            'supervision_id' => $supervisionTwo->getKey(),
            'created_by' => $studentTwo->id,
            'scheduled_at' => $scheduledAt,
            'duration_minutes' => 30,
            'status' => GuidanceSessionStatus::Pending,
        ]);

        $this->expectException(SchedulingDomainException::class);
        $this->expectExceptionMessage('overlaps');

        app(GuidanceSessionBookingService::class)->create(
            $studentOne,
            $supervisionOne->getKey(),
            $this->bookingInput($scheduledAt),
            'cross-student-overlap',
        );
    }

    public function test_reschedule_rejects_overlap_with_another_student(): void
    {
        $lecturer = User::factory()->dosen()->create();
        $studentOne = User::factory()->mahasiswa()->create();
        $studentTwo = User::factory()->mahasiswa()->create();
        $supervisionOne = $this->makeSupervision($studentOne, $lecturer);
        $supervisionTwo = $this->makeSupervision($studentTwo, $lecturer, 'pembimbing_2');
        $scheduledAt = Carbon::now()->addDays(3)->setTime(10, 0, 0);
        $rescheduledAt = $scheduledAt->copy()->addHour();
        LecturerAvailability::factory()->create([
            'lecturer_id' => $lecturer->id,
            'day_of_week' => $scheduledAt->dayOfWeekIso,
            'start_time' => '09:00:00',
            'end_time' => '14:00:00',
            'max_quota' => 3,
        ]);
        $target = GuidanceSession::factory()->create([
            'supervision_id' => $supervisionOne->getKey(),
            'created_by' => $studentOne->id,
            'scheduled_at' => $scheduledAt,
            'status' => GuidanceSessionStatus::Pending,
        ]);
        GuidanceSession::factory()->create([
            'supervision_id' => $supervisionTwo->getKey(),
            'created_by' => $studentTwo->id,
            'scheduled_at' => $rescheduledAt,
            'duration_minutes' => 30,
            'status' => GuidanceSessionStatus::Pending,
        ]);

        $this->expectException(SchedulingDomainException::class);
        $this->expectExceptionMessage('overlaps');

        app(GuidanceSessionBookingService::class)->decide(
            $lecturer,
            $target,
            GuidanceSessionDecision::Rescheduled,
            [
                'status_reason' => 'Lecturer requested a different time.',
                'rescheduled_at' => $rescheduledAt->toISOString(),
                'duration_minutes' => 30,
                'mode' => GuidanceMode::Offline->value,
                'location_or_url' => 'Room 101',
            ],
            'reschedule-overlap',
        );
    }

    public function test_expire_pending_marks_sessions_past_their_start_time(): void
    {
        [$student, $supervision, $scheduledAt] = $this->bookingContext();
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->id,
            'scheduled_at' => $scheduledAt->copy()->subHour(),
            'status' => GuidanceSessionStatus::Pending,
        ]);

        $expired = app(GuidanceSessionBookingService::class)->expirePending($scheduledAt);

        $this->assertSame(1, $expired);
        $refreshed = $session->fresh();
        $this->assertInstanceOf(GuidanceSession::class, $refreshed);
        $this->assertSame(GuidanceSessionStatus::Expired, $refreshed->status);
    }

    /** @return array{0: User, 1: Supervision, 2: Carbon} */
    private function bookingContext(): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = $this->makeSupervision($student, $lecturer);
        $scheduledAt = Carbon::now()->addDays(3)->setTime(10, 0, 0);

        LecturerAvailability::factory()->create([
            'lecturer_id' => $lecturer->id,
            'day_of_week' => $scheduledAt->dayOfWeekIso,
            'start_time' => '09:00:00',
            'end_time' => '12:00:00',
            'max_quota' => 3,
        ]);

        return [$student, $supervision, $scheduledAt];
    }

    private function makeSupervision(User $student, User $lecturer, string $role = 'pembimbing_1'): Supervision
    {
        return Supervision::factory()->create([
            'student_id' => $student->id,
            'lecturer_id' => $lecturer->id,
            'role_type' => $role,
        ]);
    }

    /** @return array<string, mixed> */
    private function bookingInput(Carbon $scheduledAt, string $topic = 'Initial consultation'): array
    {
        return [
            'topic' => $topic,
            'agenda_notes' => null,
            'scheduled_at' => $scheduledAt->toISOString(),
            'duration_minutes' => 30,
            'mode' => GuidanceMode::Offline->value,
            'location_or_url' => 'Room 101',
        ];
    }
}
