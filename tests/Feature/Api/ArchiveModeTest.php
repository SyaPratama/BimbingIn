<?php

namespace Tests\Feature\Api;

use App\Enums\SupervisionStatus;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ArchiveModeTest extends TestCase
{
    use RefreshDatabase;

    public function test_completed_supervision_blocks_student_mutations_but_allows_reads(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        Supervision::factory()->completed()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
        ]);
        $token = $this->token($student);

        $this->withToken($token)
            ->getJson('/api/v1/student/logbook')
            ->assertOk();

        $this->withToken($token)
            ->postJson('/api/v1/student/sessions/'.fake()->uuid().'/notes', [
                'discussion_summary' => 'Blocked.',
                'next_action_plan' => 'Blocked.',
                'action' => 'draft',
            ])
            ->assertForbidden()
            ->assertJsonPath('data.error_code', 'ARCHIVE_READ_ONLY');

        $this->withToken($token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();
    }

    public function test_active_supervision_does_not_enter_archive_mode(): void
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
            'status' => SupervisionStatus::Active,
        ]);

        $this->withToken($this->token($student))
            ->getJson('/api/v1/student/dashboard')
            ->assertOk()
            ->assertJsonPath('data.has_active_supervision', true);
    }

    private function token(User $user): string
    {
        return $user->createToken('archive-test')->plainTextToken;
    }
}
