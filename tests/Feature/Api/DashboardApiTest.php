<?php

namespace Tests\Feature\Api;

use App\Enums\DocumentReviewStatus;
use App\Enums\GuidanceSessionStatus;
use App\Enums\SupervisionRole;
use App\Enums\SupervisionStatus;
use App\Enums\VerificationStatus;
use App\Models\GuidanceDocument;
use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class DashboardApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_without_active_supervision_gets_empty_state(): void
    {
        $student = User::factory()->mahasiswa()->create();

        $this->withToken($this->token($student))
            ->getJson('/api/v1/student/dashboard')
            ->assertOk()
            ->assertJsonPath('data.has_active_supervision', false)
            ->assertJsonPath('data.empty_state', 'NO_SUPERVISOR_ASSIGNED')
            ->assertJsonPath('data.nearest_session', null)
            ->assertJsonPath('data.badges.pending_schedules', 0);
    }

    public function test_student_dashboard_summarizes_nearest_session_verified_notes_and_latest_document(): void
    {
        [$student, $lecturer, $supervision] = $this->supervision();
        $nearest = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => Carbon::now()->addDay(),
        ]);
        GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => Carbon::now()->addDays(3),
        ]);
        $session = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => Carbon::now()->subDay(),
        ]);
        GuidanceNote::factory()->create([
            'session_id' => $session->getKey(),
            'supervision_id' => $supervision->getKey(),
            'verification_status' => VerificationStatus::Verified,
            'submitted_at' => now()->subDay(),
            'verified_at' => now(),
            'verified_by' => $lecturer->getKey(),
        ]);
        $document = GuidanceDocument::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'review_status' => DocumentReviewStatus::RevisionNeeded,
        ]);

        $response = $this->withToken($this->token($student))->getJson('/api/v1/student/dashboard');

        $response->assertOk()
            ->assertJsonPath('data.has_active_supervision', true)
            ->assertJsonPath('data.empty_state', null)
            ->assertJsonPath('data.nearest_session.id', $nearest->getKey())
            ->assertJsonPath('data.verified_sessions_by_lecturer.0.lecturer_name', $lecturer->name)
            ->assertJsonPath('data.verified_sessions_by_lecturer.0.verified_count', 1)
            ->assertJsonPath('data.latest_document.id', $document->getKey())
            ->assertJsonPath('data.latest_document.review_status', 'revision_needed');
    }

    public function test_lecturer_dashboard_and_directory_are_isolated(): void
    {
        // Pin the clock so "+2 hours" never crosses midnight into tomorrow.
        $this->travelTo(Carbon::today()->setTime(9, 0));

        [$student, $lecturer, $supervision] = $this->supervision();
        $otherStudent = User::factory()->mahasiswa()->create();
        $otherLecturer = User::factory()->dosen()->create();
        $otherSupervision = Supervision::factory()->create([
            'student_id' => $otherStudent->getKey(),
            'lecturer_id' => $otherLecturer->getKey(),
        ]);

        $today = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => Carbon::now()->addHours(2),
        ]);
        GuidanceSession::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => Carbon::now()->addDays(2),
            'status' => GuidanceSessionStatus::Pending,
        ]);
        GuidanceNote::factory()->submitted()->create([
            'session_id' => GuidanceSession::factory()->approved()->create([
                'supervision_id' => $supervision->getKey(),
                'created_by' => $student->getKey(),
                'scheduled_at' => Carbon::now()->subDays(20),
            ])->getKey(),
            'supervision_id' => $supervision->getKey(),
        ]);
        GuidanceDocument::factory()->create([
            'supervision_id' => $supervision->getKey(),
        ]);
        GuidanceSession::factory()->approved()->create([
            'supervision_id' => $otherSupervision->getKey(),
            'created_by' => $otherStudent->getKey(),
            'scheduled_at' => Carbon::now()->addHours(1),
        ]);

        $this->withToken($this->token($lecturer))
            ->getJson('/api/v1/lecturer/dashboard')
            ->assertOk()
            ->assertJsonPath('data.active_students', 1)
            ->assertJsonPath('data.pending_sessions', 1)
            ->assertJsonPath('data.submitted_notes', 1)
            ->assertJsonPath('data.pending_documents', 1)
            ->assertJsonPath('data.today_agenda.0.id', $today->getKey())
            ->assertJsonPath('data.badges.pending_schedules', 1)
            ->assertJsonPath('data.badges.unverified_notes', 1)
            ->assertJsonPath('data.badges.pending_documents', 1);

        $this->withToken($this->token($lecturer))
            ->getJson('/api/v1/lecturer/students')
            ->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonCount(1, 'data.students')
            ->assertJsonPath('data.students.0.student.id', $student->public_uuid)
            ->assertJsonPath('data.students.0.role_type', SupervisionRole::Pembimbing1->value)
            ->assertJsonPath('data.students.0.is_passive', true);
    }

    /** @return array{0: User, 1: User, 2: Supervision} */
    private function supervision(): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
            'status' => SupervisionStatus::Active,
        ]);

        return [$student, $lecturer, $supervision];
    }

    private function token(User $user): string
    {
        return $user->createToken('dashboard-test')->plainTextToken;
    }
}
