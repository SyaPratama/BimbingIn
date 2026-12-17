<?php

namespace Tests\Feature\Services;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Enums\GuidanceSessionStatus;
use App\Enums\VerificationStatus;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use App\Services\NoteVerificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NoteVerificationServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_save_a_draft_after_an_approved_session_starts(): void
    {
        [$student, $lecturer, $session] = $this->sessionContext();

        $note = app(NoteVerificationService::class)->saveStudentNote($student, $session, [
            'discussion_summary' => 'Reviewed chapter one.',
            'next_action_plan' => 'Revise the problem statement.',
            'action' => 'draft',
        ]);

        $this->assertSame(VerificationStatus::Draft, $note->verification_status);
        $this->assertNull($note->submitted_at);
        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $student->id,
            'action' => 'note_created',
            'auditable_id' => $note->getKey(),
        ]);
    }

    public function test_student_cannot_save_before_session_start_or_for_unapproved_session(): void
    {
        [$student, $lecturer, $futureSession] = $this->sessionContext(now()->addHour(), GuidanceSessionStatus::Approved);
        $service = app(NoteVerificationService::class);

        try {
            $service->saveStudentNote($student, $futureSession, $this->noteInput('draft'));
            self::fail('A future session should not accept a note.');
        } catch (SchedulingDomainException $exception) {
            self::assertSame(SchedulingErrorCode::NoteSessionNotStarted, $exception->error);
        }

        $unapprovedSession = GuidanceSession::factory()->create([
            'supervision_id' => $futureSession->supervision_id,
            'created_by' => $student->id,
            'scheduled_at' => now()->subHour(),
            'status' => GuidanceSessionStatus::Pending,
        ]);

        try {
            $service->saveStudentNote($student, $unapprovedSession, $this->noteInput('draft'));
            self::fail('An unapproved session should not accept a note.');
        } catch (SchedulingDomainException $exception) {
            self::assertSame(SchedulingErrorCode::NoteSessionNotApproved, $exception->error);
        }
    }

    public function test_submit_verify_and_revision_transitions_are_audited(): void
    {
        [$student, $lecturer, $session] = $this->sessionContext();
        $service = app(NoteVerificationService::class);

        $draft = $service->saveStudentNote($student, $session, $this->noteInput('draft'));
        $submitted = $service->saveStudentNote($student, $session, $this->noteInput('submit'));

        $this->assertSame($draft->getKey(), $submitted->getKey());
        $this->assertSame(VerificationStatus::Submitted, $submitted->verification_status);

        $revision = $service->verifyNote(
            $lecturer,
            $submitted,
            VerificationStatus::RevisionNeeded,
            ['lecturer_feedback' => 'Please explain the chosen method.'],
            'verify-revision-key',
        );

        $this->assertSame(VerificationStatus::RevisionNeeded, $revision->verification_status);
        $this->assertSame('Please explain the chosen method.', $revision->lecturer_feedback);
        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $lecturer->id,
            'action' => 'note_revision_needed',
            'auditable_id' => $revision->getKey(),
        ]);

        $resubmitted = $service->saveStudentNote($student, $session, $this->noteInput('submit'));
        $this->assertSame(VerificationStatus::Submitted, $resubmitted->verification_status);
    }

    public function test_verification_is_idempotent_completes_session_and_locks_note(): void
    {
        [$student, $lecturer, $session] = $this->sessionContext();
        $service = app(NoteVerificationService::class);
        $submitted = $service->submitStudentNote($student, $session, $this->noteInput('submit'));

        $verified = $service->verifyNote(
            $lecturer,
            $submitted,
            VerificationStatus::Verified,
            [],
            'verify-final-key',
        );
        $replayed = $service->verifyNote(
            $lecturer,
            $submitted,
            VerificationStatus::Verified,
            [],
            'verify-final-key',
        );

        $this->assertSame($verified->getKey(), $replayed->getKey());
        $this->assertSame(VerificationStatus::Verified, $verified->verification_status);
        $this->assertSame(GuidanceSessionStatus::Completed, $session->refresh()->status);
        $this->assertDatabaseCount('scheduling_idempotencies', 1);
        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $lecturer->id,
            'action' => 'note_verified',
            'auditable_id' => $verified->getKey(),
        ]);

        try {
            $service->saveStudentNote($student, $session, $this->noteInput('submit'));
            self::fail('A verified note should be immutable.');
        } catch (SchedulingDomainException $exception) {
            self::assertSame(SchedulingErrorCode::NoteVerifiedLocked, $exception->error);
        }
    }

    public function test_wrong_lecturer_and_idempotency_payload_reuse_are_rejected(): void
    {
        [$student, $lecturer, $session] = $this->sessionContext();
        $otherLecturer = User::factory()->dosen()->create();
        $service = app(NoteVerificationService::class);
        $submitted = $service->submitStudentNote($student, $session, $this->noteInput('submit'));

        try {
            $service->verifyNote($otherLecturer, $submitted, VerificationStatus::Verified, [], 'wrong-lecturer-key');
            self::fail('A lecturer outside the supervision should not verify a note.');
        } catch (SchedulingDomainException $exception) {
            self::assertSame(SchedulingErrorCode::NoteAccessDenied, $exception->error);
        }

        $service->verifyNote(
            $lecturer,
            $submitted,
            VerificationStatus::RevisionNeeded,
            ['lecturer_feedback' => 'Add a citation.'],
            'payload-reuse-key',
        );

        try {
            $service->verifyNote($lecturer, $submitted, VerificationStatus::RevisionNeeded, ['lecturer_feedback' => 'Different feedback.'], 'payload-reuse-key');
            self::fail('An idempotency key must not be reused for a different payload.');
        } catch (SchedulingDomainException $exception) {
            self::assertSame(SchedulingErrorCode::IdempotencyKeyReused, $exception->error);
        }
    }

    /** @return array{0: User, 1: User, 2: GuidanceSession} */
    private function sessionContext(?\DateTimeInterface $scheduledAt = null, GuidanceSessionStatus $status = GuidanceSessionStatus::Approved): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->id,
            'lecturer_id' => $lecturer->id,
        ]);
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->id,
            'scheduled_at' => $scheduledAt ?? now()->subHour(),
            'status' => $status,
        ]);

        return [$student, $lecturer, $session];
    }

    /** @return array<string, mixed> */
    private function noteInput(string $action): array
    {
        return [
            'discussion_summary' => 'Reviewed chapter one.',
            'next_action_plan' => 'Revise the problem statement.',
            'action' => $action,
        ];
    }
}
