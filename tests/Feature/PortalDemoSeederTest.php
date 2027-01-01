<?php

namespace Tests\Feature;

use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\User;
use App\Scopes\GuidanceNoteScope;
use Database\Seeders\PortalDemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PortalDemoSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_student_has_a_submitted_note_ready_for_lecturer_verification(): void
    {
        $this->seed(PortalDemoSeeder::class);

        $student = User::query()->where('email', 'mahasiswa.demo@example.test')->firstOrFail();
        $lecturer = User::query()->where('email', 'dosen.demo@example.test')->firstOrFail();

        $session = GuidanceSession::query()
            ->where('created_by', $student->getKey())
            ->where('status', 'approved')
            ->firstOrFail();

        $this->assertLessThanOrEqual(now()->getTimestamp(), $session->scheduled_at->getTimestamp());

        $note = GuidanceNote::query()
            ->withoutGlobalScope(GuidanceNoteScope::class)
            ->where('session_id', $session->getKey())
            ->firstOrFail();

        $this->assertSame('submitted', $note->verification_status->value);
        $this->assertNotNull($note->submitted_at);

        $token = $lecturer->createToken('seeder-test')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/lecturer/logbook?verification_status=submitted')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.note.id', $note->getKey())
            ->assertJsonPath('data.0.note.verification_status', 'submitted');
    }
}
