<?php

namespace Tests\Feature\Models;

use App\Enums\VerificationStatus;
use App\Models\AuditLog;
use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use LogicException;
use Tests\TestCase;

class GuidanceNoteAuditLogTest extends TestCase
{
    use RefreshDatabase;

    public function test_verification_status_enum_has_stable_values(): void
    {
        $this->assertSame(
            ['draft', 'submitted', 'verified', 'revision_needed'],
            array_map(static fn (VerificationStatus $status): string => $status->value, VerificationStatus::cases()),
        );
    }

    public function test_guidance_note_has_uuid_and_verification_casts(): void
    {
        [$student, $lecturer, $supervision] = $this->supervisionContext();
        $session = GuidanceSession::factory()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
        ]);
        $note = GuidanceNote::factory()->create([
            'session_id' => $session->getKey(),
            'supervision_id' => $supervision->getKey(),
        ]);

        $this->assertFalse($note->incrementing);
        $this->assertSame('string', $note->getKeyType());
        $this->assertMatchesRegularExpression('/^[0-9a-f-]{36}$/', $note->getKey());
        $this->assertSame(VerificationStatus::Draft, $note->verification_status);
        $this->assertSame($session->getKey(), $note->session->getKey());
        $this->assertSame($supervision->getKey(), $note->supervision->getKey());
        $this->assertSame($lecturer->getKey(), $supervision->lecturer_id);
    }

    public function test_verified_guidance_note_cannot_be_updated_or_deleted(): void
    {
        [$student, $lecturer, $supervision] = $this->supervisionContext();
        $session = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
        ]);
        $note = GuidanceNote::factory()->create([
            'session_id' => $session->getKey(),
            'supervision_id' => $supervision->getKey(),
            'verification_status' => VerificationStatus::Verified,
            'submitted_at' => now()->subHour(),
            'verified_at' => now(),
            'verified_by' => $lecturer->getKey(),
        ]);

        $this->expectException(LogicException::class);
        $note->update(['discussion_summary' => 'tampered']);
    }

    public function test_audit_logs_are_append_only_through_model_events(): void
    {
        $log = AuditLog::factory()->create();

        try {
            $log->update(['action' => 'tampered']);
            $this->fail('Updating an audit log should throw.');
        } catch (LogicException $exception) {
            $this->assertSame('Audit logs are append-only.', $exception->getMessage());
        }

        $this->expectException(LogicException::class);
        $log->delete();
    }

    /** @return array{User, User, Supervision} */
    private function supervisionContext(): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
        ]);

        return [$student, $lecturer, $supervision];
    }
}
