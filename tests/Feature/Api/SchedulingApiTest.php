<?php

namespace Tests\Feature\Api;

use App\Enums\GuidanceMode;
use App\Enums\GuidanceSessionStatus;
use App\Enums\SupervisionRole;
use App\Enums\SupervisionStatus;
use App\Models\GuidanceSession;
use App\Models\LecturerAvailability;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class SchedulingApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_read_scoped_availability_with_remaining_quota(): void
    {
        [$student, $lecturer, $supervision, $date, $availability] = $this->context();
        $otherStudent = User::factory()->mahasiswa()->create();
        $otherSupervision = $this->supervision($otherStudent, $lecturer, SupervisionRole::Pembimbing2);
        GuidanceSession::factory()->create([
            'supervision_id' => $otherSupervision->getKey(),
            'created_by' => $otherStudent->getKey(),
            'availability_id' => $availability->getKey(),
            'scheduled_at' => $date->copy()->setTime(10, 0),
            'status' => GuidanceSessionStatus::Pending,
        ]);

        $response = $this->withToken($this->token($student))
            ->getJson('/api/v1/student/availabilities?supervision_id='.$supervision->getKey().'&date='.$date->toDateString());

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.0.id', $availability->getKey())
            ->assertJsonPath('data.0.supervision_id', $supervision->getKey())
            ->assertJsonPath('data.0.remaining_quota', 2);
    }

    public function test_lecturer_can_block_a_date_and_students_cannot_book_on_it(): void
    {
        [$student, $lecturer, $supervision, $date] = $this->context();
        Carbon::setTestNow($date->copy()->subDay());
        $created = $this->withToken($this->token($lecturer))
            ->postJson('/api/v1/lecturer/availability-exceptions', [
                'exception_date' => $date->toDateString(),
                'reason' => 'University holiday',
            ])
            ->assertCreated();
        $this->withToken($this->token($lecturer))
            ->getJson('/api/v1/lecturer/availability-exceptions')
            ->assertOk()
            ->assertJsonPath('data.exceptions.0.id', $created->json('data.id'));

        $this->forgetAuthGuards();
        $this->withToken($this->token($student))
            ->getJson('/api/v1/student/availabilities?supervision_id='.$supervision->getKey().'&date='.$date->toDateString())
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data', []);

        $this->withToken($this->token($student))
            ->withHeader('Idempotency-Key', 'blocked-date-booking')
            ->postJson('/api/v1/student/sessions', $this->sessionPayload($supervision, $date))
            ->assertConflict();

        $this->assertDatabaseHas('lecturer_availability_exceptions', [
            'lecturer_id' => $lecturer->getKey(),
            'exception_date' => $date->toDateString().' 00:00:00',
        ]);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_student_can_create_and_replay_a_session_without_exposing_pending_location(): void
    {
        [$student, , $supervision, $date] = $this->context();
        $payload = $this->sessionPayload($supervision, $date);
        $token = $this->token($student);

        $first = $this->withToken($token)
            ->withHeader('Idempotency-Key', 'api-create-key')
            ->postJson('/api/v1/student/sessions', $payload);
        $replay = $this->withToken($token)
            ->withHeader('Idempotency-Key', 'api-create-key')
            ->postJson('/api/v1/student/sessions', $payload);

        $first->assertCreated()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.location_or_url', null);
        $replay->assertCreated()
            ->assertJsonPath('data.id', $first->json('data.id'));
        $this->assertDatabaseCount('guidance_sessions', 1);
    }

    public function test_student_session_creation_requires_idempotency_key(): void
    {
        [$student, , $supervision, $date] = $this->context();

        $this->withToken($this->token($student))
            ->postJson('/api/v1/student/sessions', $this->sessionPayload($supervision, $date))
            ->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('data.error_code', 'IDEMPOTENCY_KEY_REQUIRED');
    }

    public function test_student_can_cancel_a_pending_session_and_replay_the_request(): void
    {
        [$student, , $supervision, $date] = $this->context();
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => $date,
            'status' => GuidanceSessionStatus::Pending,
        ]);
        $headers = ['Authorization' => 'Bearer '.$this->token($student), 'Idempotency-Key' => 'api-cancel-key'];

        $first = $this->withHeaders($headers)
            ->patchJson('/api/v1/student/sessions/'.$session->getKey().'/cancel', ['reason' => 'Changed plans.']);
        $replay = $this->withHeaders($headers)
            ->patchJson('/api/v1/student/sessions/'.$session->getKey().'/cancel', ['reason' => 'Changed plans.']);

        $first->assertOk()
            ->assertJsonPath('data.status', 'cancelled');
        $replay->assertOk()
            ->assertJsonPath('data.id', $first->json('data.id'))
            ->assertJsonPath('data.status', 'cancelled');
        $this->assertDatabaseCount('scheduling_idempotencies', 1);
    }

    public function test_student_cancel_requires_idempotency_key(): void
    {
        [$student, , $supervision, $date] = $this->context();
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => $date,
            'status' => GuidanceSessionStatus::Pending,
        ]);

        $this->withToken($this->token($student))
            ->patchJson('/api/v1/student/sessions/'.$session->getKey().'/cancel', ['reason' => 'Missing key.'])
            ->assertStatus(422)
            ->assertJsonPath('data.error_code', 'IDEMPOTENCY_KEY_REQUIRED');
    }

    public function test_student_cancel_rejects_approved_session_inside_cutoff(): void
    {
        [$student, , $supervision] = $this->context();
        $session = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => Carbon::now()->addHour(),
        ]);

        $this->withToken($this->token($student))
            ->withHeader('Idempotency-Key', 'api-cancel-cutoff')
            ->patchJson('/api/v1/student/sessions/'.$session->getKey().'/cancel', ['reason' => 'Too late.'])
            ->assertStatus(409)
            ->assertJsonPath('data.error_code', 'SESSION_CANCELLATION_CUTOFF');
    }

    public function test_student_cannot_cancel_another_students_session(): void
    {
        [$student, $lecturer, , $date] = $this->context();
        $otherStudent = User::factory()->mahasiswa()->create();
        $otherSupervision = $this->supervision($otherStudent, $lecturer, SupervisionRole::Pembimbing2);
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $otherSupervision->getKey(),
            'created_by' => $otherStudent->getKey(),
            'scheduled_at' => $date,
            'status' => GuidanceSessionStatus::Pending,
        ]);

        $this->withToken($this->token($student))
            ->withHeader('Idempotency-Key', 'api-cancel-idor')
            ->patchJson('/api/v1/student/sessions/'.$session->getKey().'/cancel', ['reason' => 'IDOR.'])
            ->assertNotFound()
            ->assertJsonPath('data.error_code', 'RESOURCE_NOT_FOUND');
    }

    public function test_student_cannot_read_another_students_session(): void
    {
        [$student, $lecturer, , $date] = $this->context();
        $otherStudent = User::factory()->mahasiswa()->create();
        $otherSupervision = $this->supervision($otherStudent, $lecturer, SupervisionRole::Pembimbing2);
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $otherSupervision->getKey(),
            'created_by' => $otherStudent->getKey(),
            'scheduled_at' => $date,
        ]);

        $this->withToken($this->token($student))
            ->getJson('/api/v1/student/sessions/'.$session->getKey())
            ->assertNotFound()
            ->assertJsonPath('data.error_code', 'RESOURCE_NOT_FOUND');
    }

    public function test_lecturer_can_replace_availabilities_and_wrong_role_is_rejected(): void
    {
        [$student, $lecturer] = $this->context();
        $payload = [
            'availabilities' => [[
                'day_of_week' => 1,
                'start_time' => '09:00',
                'end_time' => '12:00',
                'max_quota' => 2,
                'default_mode' => GuidanceMode::Offline->value,
                'default_location' => 'Room 201',
                'is_active' => true,
            ]],
        ];

        $this->withHeader('Authorization', 'Bearer '.$this->token($lecturer))
            ->putJson('/api/v1/lecturer/availabilities', $payload)
            ->assertOk()
            ->assertJsonPath('data.0.day_of_week', 1)
            ->assertJsonPath('data.0.max_quota', 2);
    }

    public function test_student_cannot_update_lecturer_availabilities(): void
    {
        [$student] = $this->context();

        $this->withHeader('Authorization', 'Bearer '.$this->token($student))
            ->putJson('/api/v1/lecturer/availabilities', [
                'availabilities' => [[
                    'day_of_week' => 1,
                    'start_time' => '09:00',
                    'end_time' => '12:00',
                    'max_quota' => 2,
                    'default_mode' => GuidanceMode::Offline->value,
                    'default_location' => 'Room 201',
                    'is_active' => true,
                ]],
            ])
            ->assertForbidden()
            ->assertJsonPath('data.error_code', 'PORTAL_ROLE_FORBIDDEN');
    }

    public function test_lecturer_can_approve_a_session_and_location_becomes_visible(): void
    {
        [$student, $lecturer, $supervision, $date] = $this->context();
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => $date,
            'status' => GuidanceSessionStatus::Pending,
        ]);

        $this->withToken($this->token($lecturer))
            ->withHeader('Idempotency-Key', 'api-decision-key')
            ->patchJson('/api/v1/lecturer/sessions/'.$session->getKey().'/decide', [
                'decision' => 'approved',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.location_or_url', 'Room 101');
    }

    public function test_lecturer_can_cancel_an_approved_session_with_reason_and_replay(): void
    {
        [$student, $lecturer, $supervision, $date] = $this->context();
        $session = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => $date,
        ]);
        $headers = ['Authorization' => 'Bearer '.$this->token($lecturer), 'Idempotency-Key' => 'lecturer-cancel-key'];

        $this->withToken($this->token($lecturer))
            ->withHeader('Idempotency-Key', 'lecturer-cancel-no-reason')
            ->patchJson('/api/v1/lecturer/sessions/'.$session->getKey().'/cancel', ['reason' => ''])
            ->assertStatus(422);

        $first = $this->withHeaders($headers)
            ->patchJson('/api/v1/lecturer/sessions/'.$session->getKey().'/cancel', ['reason' => 'Rapat mendadak.']);
        $replay = $this->withHeaders($headers)
            ->patchJson('/api/v1/lecturer/sessions/'.$session->getKey().'/cancel', ['reason' => 'Rapat mendadak.']);

        $first->assertOk()
            ->assertJsonPath('data.status', 'cancelled')
            ->assertJsonPath('data.status_reason', 'Rapat mendadak.');
        $replay->assertOk()
            ->assertJsonPath('data.id', $first->json('data.id'));
        $this->assertDatabaseHas('audit_logs', [
            'auditable_id' => $session->getKey(),
            'action' => 'guidance_session_cancelled_by_lecturer',
        ]);
        $this->assertSame(1, $student->notifications()->count());
    }

    /** @return array{0: User, 1: User, 2: Supervision, 3: Carbon, 4: LecturerAvailability} */
    private function context(): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = $this->supervision($student, $lecturer);
        $date = Carbon::parse('2026-12-21 10:00:00', 'Asia/Jakarta');
        $availability = LecturerAvailability::factory()->create([
            'lecturer_id' => $lecturer->getKey(),
            'day_of_week' => $date->dayOfWeekIso,
            'start_time' => '09:00:00',
            'end_time' => '12:00:00',
            'max_quota' => 3,
        ]);

        return [$student, $lecturer, $supervision, $date, $availability];
    }

    private function supervision(User $student, User $lecturer, SupervisionRole $role = SupervisionRole::Pembimbing1): Supervision
    {
        return Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
            'role_type' => $role,
            'status' => SupervisionStatus::Active,
        ]);
    }

    private function token(User $user): string
    {
        return $user->createToken('scheduling-test')->plainTextToken;
    }

    /** @return array<string, mixed> */
    private function sessionPayload(Supervision $supervision, Carbon $date): array
    {
        return [
            'supervision_id' => $supervision->getKey(),
            'topic' => 'Review proposal',
            'agenda_notes' => 'Discuss chapter one.',
            'scheduled_at' => $date->toISOString(),
            'duration_minutes' => 30,
            'mode' => GuidanceMode::Offline->value,
            'location_or_url' => 'Room 101',
        ];
    }
}
