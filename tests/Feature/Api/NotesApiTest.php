<?php

namespace Tests\Feature\Api;

use App\Enums\GuidanceSessionStatus;
use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class NotesApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_save_draft_and_submit_note_for_owned_session(): void
    {
        [$student, , $session] = $this->context();
        $token = $this->token($student);

        $draft = $this->withToken($token)->postJson('/api/v1/student/sessions/'.$session->getKey().'/notes', [
            'discussion_summary' => 'Reviewed chapter one.',
            'next_action_plan' => 'Fix the citation.',
            'action' => 'draft',
        ]);
        $submit = $this->withToken($token)->postJson('/api/v1/student/sessions/'.$session->getKey().'/notes', [
            'discussion_summary' => 'Reviewed chapter one.',
            'next_action_plan' => 'Fix the citation.',
            'action' => 'submit',
        ]);

        $draft->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.verification_status', 'draft')
            ->assertJsonPath('data.submitted_at', null);
        $submit->assertOk()
            ->assertJsonPath('data.id', $draft->json('data.id'))
            ->assertJsonPath('data.verification_status', 'submitted');
        $this->assertDatabaseCount('guidance_notes', 1);
    }

    public function test_student_cannot_save_note_for_another_students_session(): void
    {
        [$student] = $this->context();
        [, , $otherSession] = $this->context();

        $this->withToken($this->token($student))
            ->postJson('/api/v1/student/sessions/'.$otherSession->getKey().'/notes', [
                'discussion_summary' => 'IDOR.',
                'next_action_plan' => 'IDOR.',
                'action' => 'draft',
            ])
            ->assertForbidden()
            ->assertJsonPath('data.error_code', 'NOTE_ACCESS_DENIED');
    }

    public function test_lecturer_can_verify_submitted_note_and_replay_idempotently(): void
    {
        [$student, $lecturer, $session] = $this->context();
        $note = $this->submittedNote($session);
        $headers = ['Authorization' => 'Bearer '.$this->token($lecturer), 'Idempotency-Key' => 'api-note-verify'];

        $first = $this->withHeaders($headers)->patchJson('/api/v1/lecturer/notes/'.$note->getKey().'/verify', [
            'decision' => 'verified',
        ]);
        $replay = $this->withHeaders($headers)->patchJson('/api/v1/lecturer/notes/'.$note->getKey().'/verify', [
            'decision' => 'verified',
        ]);

        $first->assertOk()
            ->assertJsonPath('data.verification_status', 'verified');
        $replay->assertOk()
            ->assertJsonPath('data.id', $first->json('data.id'));
        $this->assertDatabaseCount('scheduling_idempotencies', 1);
    }

    public function test_verify_requires_idempotency_and_feedback_for_revision(): void
    {
        [$student, $lecturer, $session] = $this->context();
        $note = $this->submittedNote($session);
        $token = $this->token($lecturer);

        $this->withToken($token)
            ->patchJson('/api/v1/lecturer/notes/'.$note->getKey().'/verify', ['decision' => 'verified'])
            ->assertStatus(422)
            ->assertJsonPath('data.error_code', 'IDEMPOTENCY_KEY_REQUIRED');

        $this->withToken($token)
            ->withHeader('Idempotency-Key', 'missing-feedback')
            ->patchJson('/api/v1/lecturer/notes/'.$note->getKey().'/verify', ['decision' => 'revision_needed'])
            ->assertStatus(409)
            ->assertJsonPath('data.error_code', 'NOTE_FEEDBACK_REQUIRED');
    }

    public function test_wrong_lecturer_cannot_verify_note(): void
    {
        [$student, , $session] = $this->context();
        $otherLecturer = User::factory()->dosen()->create();
        $note = $this->submittedNote($session);

        $this->withToken($this->token($otherLecturer))
            ->withHeader('Idempotency-Key', 'foreign-verify')
            ->patchJson('/api/v1/lecturer/notes/'.$note->getKey().'/verify', ['decision' => 'verified'])
            ->assertForbidden()
            ->assertJsonPath('data.error_code', 'NOTE_ACCESS_DENIED');
    }

    public function test_lecturer_batch_verify_processes_owned_notes_and_skips_foreign_notes(): void
    {
        [$student, $lecturer, $session] = $this->context();
        $ownNote = $this->submittedNote($session);
        [, , $otherSession] = $this->context();
        $foreignNote = $this->submittedNote($otherSession);

        $this->withToken($this->token($lecturer))
            ->withHeader('Idempotency-Key', 'batch-key')
            ->postJson('/api/v1/lecturer/logbook/batch-verify', [
                'note_ids' => [$ownNote->getKey(), $foreignNote->getKey()],
                'decision' => 'verified',
            ])
            ->assertOk()
            ->assertJsonPath('data.requested', 2)
            ->assertJsonPath('data.verified', 1)
            ->assertJsonPath('data.skipped', 1)
            ->assertJsonPath('data.skipped_note_ids.0', $foreignNote->getKey());

        $this->assertSame('verified', $ownNote->refresh()->verification_status->value);
    }

    public function test_batch_verify_can_request_revisions_with_feedback(): void
    {
        [$student, $lecturer, $session] = $this->context();
        $note = $this->submittedNote($session);

        $this->withToken($this->token($lecturer))
            ->withHeader('Idempotency-Key', 'batch-revision-key')
            ->postJson('/api/v1/lecturer/logbook/batch-verify', [
                'note_ids' => [$note->getKey()],
                'decision' => 'revision_needed',
                'lecturer_feedback' => 'Add the missing method.',
            ])
            ->assertOk()
            ->assertJsonPath('data.revision_needed', 1)
            ->assertJsonPath('data.skipped', 0);

        $this->assertSame('revision_needed', $note->refresh()->verification_status->value);
        $this->assertSame('Add the missing method.', $note->lecturer_feedback);
    }

    public function test_batch_revision_requires_feedback(): void
    {
        [$student, $lecturer, $session] = $this->context();
        $note = $this->submittedNote($session);

        $this->withToken($this->token($lecturer))
            ->withHeader('Idempotency-Key', 'batch-revision-missing')
            ->postJson('/api/v1/lecturer/logbook/batch-verify', [
                'note_ids' => [$note->getKey()],
                'decision' => 'revision_needed',
            ])
            ->assertStatus(422)
            ->assertJsonPath('data.error_code', 'VALIDATION_FAILED');
    }

    public function test_batch_verify_requires_idempotency_key(): void
    {
        [$student, $lecturer, $session] = $this->context();
        $note = $this->submittedNote($session);

        $this->withToken($this->token($lecturer))
            ->postJson('/api/v1/lecturer/logbook/batch-verify', [
                'note_ids' => [$note->getKey()],
                'decision' => 'verified',
            ])
            ->assertStatus(422)
            ->assertJsonPath('data.error_code', 'IDEMPOTENCY_KEY_REQUIRED');
    }

    public function test_student_logbook_is_scoped_to_own_sessions(): void
    {
        [$student, , $session] = $this->context();
        [, , $otherSession] = $this->context();
        $this->submittedNote($session);
        $this->submittedNote($otherSession);

        $this->withToken($this->token($student))
            ->getJson('/api/v1/student/logbook')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.session_id', $session->getKey())
            ->assertJsonPath('data.0.note.verification_status', 'submitted');
    }

    public function test_lecturer_logbook_is_scoped_and_filterable(): void
    {
        [$student, $lecturer, $session] = $this->context();
        [$otherStudent, , $otherSession] = $this->context();
        $this->submittedNote($session);
        $this->submittedNote($otherSession);

        $this->withToken($this->token($lecturer))
            ->getJson('/api/v1/lecturer/logbook?verification_status=submitted')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.session_id', $session->getKey());

        $this->assertNotSame($session->getKey(), $otherSession->getKey());
    }

    public function test_lecturer_can_unlock_a_verified_note_with_reason_and_reopen_completed_session(): void
    {
        [$student, $lecturer, $session] = $this->context();
        $note = $this->submittedNote($session);
        $token = $this->token($lecturer);

        $this->withToken($token)
            ->withHeader('Idempotency-Key', 'verify-before-unlock')
            ->patchJson('/api/v1/lecturer/notes/'.$note->getKey().'/verify', ['decision' => 'verified'])
            ->assertOk();
        $this->assertSame(GuidanceSessionStatus::Completed, $session->refresh()->status);

        $this->withToken($token)
            ->withHeader('Idempotency-Key', 'unlock-no-reason')
            ->patchJson('/api/v1/lecturer/notes/'.$note->getKey().'/unlock', ['reason' => ''])
            ->assertStatus(422);

        $unlocked = $this->withToken($token)
            ->withHeader('Idempotency-Key', 'unlock-with-reason')
            ->patchJson('/api/v1/lecturer/notes/'.$note->getKey().'/unlock', [
                'reason' => 'Perlu melengkapi hasil uji.',
            ]);

        $unlocked->assertOk()
            ->assertJsonPath('data.verification_status', 'revision_needed')
            ->assertJsonPath('data.lecturer_feedback', 'Perlu melengkapi hasil uji.')
            ->assertJsonPath('data.verified_at', null);
        $this->assertSame(GuidanceSessionStatus::Approved, $session->refresh()->status);
        $this->assertDatabaseHas('audit_logs', [
            'auditable_id' => $note->getKey(),
            'action' => 'note_unlocked',
        ]);
        $this->assertDatabaseHas('audit_logs', [
            'auditable_id' => $session->getKey(),
            'action' => 'session_reopened_after_note_unlock',
        ]);
        $this->assertSame(2, $student->notifications()->count());
    }

    /** @return array{0: User, 1: User, 2: GuidanceSession} */
    private function context(): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
        ]);
        $session = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
            'scheduled_at' => Carbon::now()->subHour(),
            'status' => GuidanceSessionStatus::Approved,
        ]);

        return [$student, $lecturer, $session];
    }

    private function submittedNote(GuidanceSession $session): GuidanceNote
    {
        return GuidanceNote::factory()->submitted()->create([
            'session_id' => $session->getKey(),
            'supervision_id' => $session->supervision_id,
        ]);
    }

    private function token(User $user): string
    {
        return $user->createToken('notes-test')->plainTextToken;
    }
}
