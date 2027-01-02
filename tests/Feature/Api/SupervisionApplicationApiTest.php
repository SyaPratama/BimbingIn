<?php

namespace Tests\Feature\Api;

use App\Models\Supervision;
use App\Models\SupervisionApplication;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SupervisionApplicationApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_directory_only_returns_active_lecturers_with_remaining_quota(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create([
            'name' => 'Dosen Informatika',
            'department' => 'Informatika',
            'expertise' => 'Machine Learning',
            'supervision_quota' => 2,
        ]);
        $inactive = User::factory()->dosen()->create(['is_active' => false]);
        $otherStudent = User::factory()->mahasiswa()->create();
        Supervision::factory()->create([
            'student_id' => $otherStudent->getKey(),
            'lecturer_id' => $lecturer->getKey(),
        ]);

        $this->withToken($student->createToken('student')->plainTextToken)
            ->getJson('/api/v1/student/lecturers?search=Machine')
            ->assertOk()
            ->assertJsonCount(1, 'data.lecturers')
            ->assertJsonPath('data.lecturers.0.id', $lecturer->public_uuid)
            ->assertJsonPath('data.lecturers.0.remaining_quota', 1)
            ->assertJsonPath('data.lecturers.0.can_accept_application', true)
            ->assertJsonMissing(['id' => $inactive->public_uuid]);
    }

    public function test_lecturer_can_accept_an_application_and_create_an_active_supervision(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create(['supervision_quota' => 1]);
        $application = $this->submitApplication($student, $lecturer);

        $this->forgetAuthGuards();
        $this->withToken($lecturer->createToken('lecturer')->plainTextToken)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$application->getKey().'/decision', [
                'decision' => 'accepted',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'accepted')
            ->assertJsonPath('data.role_type', 'pembimbing_1');

        $this->assertDatabaseHas('supervisions', [
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
            'guidance_type' => 'skripsi',
            'role_type' => 'pembimbing_1',
            'status' => 'active',
            'active_assignment' => 1,
        ]);
    }

    public function test_lecturer_application_index_returns_submitted_and_active_accepted_applications(): void
    {
        $lecturer = User::factory()->dosen()->create(['supervision_quota' => 3]);
        $submitted = $this->submitApplication(
            User::factory()->mahasiswa()->create(),
            $lecturer,
        );
        $accepted = $this->submitApplication(
            User::factory()->mahasiswa()->create(),
            $lecturer,
            'pembimbing_2',
        );
        $rejected = $this->submitApplication(
            User::factory()->mahasiswa()->create(),
            $lecturer,
            'pa',
        );
        $token = $lecturer->createToken('lecturer')->plainTextToken;

        $this->forgetAuthGuards();
        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$accepted->getKey().'/decision', [
                'decision' => 'accepted',
            ])
            ->assertOk();
        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$rejected->getKey().'/decision', [
                'decision' => 'rejected',
                'decision_reason' => 'Topik tidak sesuai.',
            ])
            ->assertOk();

        $this->withToken($token)
            ->getJson('/api/v1/lecturer/supervision-applications')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonFragment([
                'id' => (string) $submitted->getKey(),
                'status' => 'submitted',
            ])
            ->assertJsonFragment([
                'id' => (string) $accepted->getKey(),
                'status' => 'accepted',
            ])
            ->assertJsonMissing([
                'id' => (string) $rejected->getKey(),
            ]);
    }

    public function test_lecturer_can_end_an_active_supervision_with_a_reason(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $application = $this->submitApplication($student, $lecturer);
        $token = $lecturer->createToken('lecturer')->plainTextToken;

        $this->forgetAuthGuards();
        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$application->getKey().'/decision', [
                'decision' => 'accepted',
            ])
            ->assertOk();

        $application->refresh();
        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$application->getKey().'/end', [
                'reason' => 'The student requested another supervisor.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'terminated')
            ->assertJsonPath('data.decision_reason', 'The student requested another supervisor.')
            ->assertJsonPath('data.ended_at', fn (string $value): bool => $value !== '');

        $this->assertDatabaseHas('supervisions', [
            'id' => $application->supervision_id,
            'status' => 'terminated',
            'active_assignment' => null,
        ]);
    }

    public function test_rejection_requires_a_reason_and_releases_the_open_role(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $application = $this->submitApplication($student, $lecturer);
        $token = $lecturer->createToken('lecturer')->plainTextToken;

        $this->forgetAuthGuards();
        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$application->getKey().'/decision', [
                'decision' => 'rejected',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('data.error_code', 'VALIDATION_FAILED');

        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$application->getKey().'/decision', [
                'decision' => 'rejected',
                'decision_reason' => 'The topic is outside my expertise.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected')
            ->assertJsonPath('data.decision_reason', 'The topic is outside my expertise.');

        $replacement = $this->submitApplication($student, $lecturer);
        $this->assertSame('submitted', $replacement->status->value);
    }

    public function test_quota_is_checked_again_when_lecturer_accepts(): void
    {
        $lecturer = User::factory()->dosen()->create(['supervision_quota' => 1]);
        $firstStudent = User::factory()->mahasiswa()->create();
        $secondStudent = User::factory()->mahasiswa()->create();
        $first = $this->submitApplication($firstStudent, $lecturer);
        $second = $this->submitApplication($secondStudent, $lecturer, 'pembimbing_2');
        $token = $lecturer->createToken('lecturer')->plainTextToken;

        $this->forgetAuthGuards();
        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$first->getKey().'/decision', ['decision' => 'accepted'])
            ->assertOk();

        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$second->getKey().'/decision', ['decision' => 'accepted'])
            ->assertConflict()
            ->assertJsonPath('data.error_code', 'SUPERVISION_QUOTA_EXCEEDED');
    }

    public function test_same_lecturer_cannot_be_both_pembimbing_one_and_two_for_a_student(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $this->submitApplication($student, $lecturer, 'pembimbing_1');

        $this->withToken($student->createToken('student')->plainTextToken)
            ->postJson('/api/v1/student/supervision-applications', [
                'lecturer_id' => $lecturer->public_uuid,
                'guidance_type' => 'skripsi',
                'role_type' => 'pembimbing_2',
                'thesis_title' => 'Research title',
            ])
            ->assertConflict()
            ->assertJsonPath('data.error_code', 'LECTURER_ALREADY_ASSIGNED_TO_OTHER_ROLE');
    }

    public function test_accepted_supervision_uses_lecturer_default_and_lecturer_can_update_its_threshold(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create(['minimum_sessions' => 10]);
        $application = $this->submitApplication($student, $lecturer);
        $token = $lecturer->createToken('lecturer')->plainTextToken;

        $this->forgetAuthGuards();
        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervision-applications/'.$application->getKey().'/decision', ['decision' => 'accepted'])
            ->assertOk();

        $supervision = Supervision::query()->where('student_id', $student->getKey())->firstOrFail();
        $this->assertSame(10, $supervision->minimum_sessions);

        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/supervisions/'.$supervision->getKey().'/minimum-sessions', ['minimum_sessions' => 12])
            ->assertOk()
            ->assertJsonPath('data.minimum_sessions', 12);
    }

    public function test_unverified_lecturers_are_not_listed_or_eligible_to_accept_applications(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->unverified()->create();

        $this->withToken($student->createToken('student')->plainTextToken)
            ->getJson('/api/v1/student/lecturers')
            ->assertOk()
            ->assertJsonCount(0, 'data.lecturers');

        $this->withToken($student->createToken('student')->plainTextToken)
            ->postJson('/api/v1/student/supervision-applications', [
                'lecturer_id' => $lecturer->public_uuid,
                'guidance_type' => 'skripsi',
                'role_type' => 'pembimbing_1',
                'thesis_title' => 'Research title',
            ])
            ->assertNotFound();
    }

    public function test_lecturer_quota_counts_students_not_assignment_rows(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create(['supervision_quota' => 1]);
        Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
            'role_type' => 'pembimbing_1',
        ]);
        Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
            'role_type' => 'pa',
        ]);

        $this->withToken($student->createToken('student')->plainTextToken)
            ->getJson('/api/v1/student/lecturers')
            ->assertOk()
            ->assertJsonPath('data.lecturers.0.active_students', 1)
            ->assertJsonPath('data.lecturers.0.remaining_quota', 0);
    }

    private function submitApplication(User $student, User $lecturer, string $role = 'pembimbing_1'): SupervisionApplication
    {
        $this->forgetAuthGuards();
        $response = $this->withToken($student->createToken('student')->plainTextToken)
            ->postJson('/api/v1/student/supervision-applications', [
                'lecturer_id' => $lecturer->public_uuid,
                'guidance_type' => 'skripsi',
                'role_type' => $role,
                'thesis_title' => 'Research title',
            ])
            ->assertCreated();

        return SupervisionApplication::query()->findOrFail($response->json('data.id'));
    }
}
