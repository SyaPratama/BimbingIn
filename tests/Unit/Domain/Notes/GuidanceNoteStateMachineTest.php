<?php

namespace Tests\Unit\Domain\Notes;

use App\Domain\Notes\GuidanceNoteStateMachine;
use App\Domain\Scheduling\SchedulingErrorCode;
use App\Enums\VerificationStatus;
use App\Exceptions\Domain\SchedulingDomainException;
use PHPUnit\Framework\TestCase;

class GuidanceNoteStateMachineTest extends TestCase
{
    public function test_it_allows_only_the_documented_adjacent_transitions(): void
    {
        $machine = new GuidanceNoteStateMachine;

        self::assertTrue($machine->canTransition(VerificationStatus::Draft, VerificationStatus::Submitted));
        self::assertTrue($machine->canTransition(VerificationStatus::Submitted, VerificationStatus::Verified));
        self::assertTrue($machine->canTransition(VerificationStatus::Submitted, VerificationStatus::RevisionNeeded, 'Add the missing decision.'));
        self::assertTrue($machine->canTransition(VerificationStatus::RevisionNeeded, VerificationStatus::Submitted));
    }

    public function test_it_rejects_skipped_and_verified_transitions(): void
    {
        $machine = new GuidanceNoteStateMachine;

        try {
            $machine->assertTransition(VerificationStatus::Draft, VerificationStatus::Verified);
            self::fail('The draft-to-verified transition should be rejected.');
        } catch (SchedulingDomainException $exception) {
            self::assertSame(SchedulingErrorCode::InvalidStateTransition, $exception->error);
        }

        try {
            $machine->assertTransition(VerificationStatus::Verified, VerificationStatus::RevisionNeeded, 'Reopen it.');
            self::fail('A verified note should be immutable.');
        } catch (SchedulingDomainException $exception) {
            self::assertSame(SchedulingErrorCode::NoteVerifiedLocked, $exception->error);
        }
    }

    public function test_revision_request_requires_feedback(): void
    {
        $machine = new GuidanceNoteStateMachine;

        try {
            $machine->assertTransition(VerificationStatus::Submitted, VerificationStatus::RevisionNeeded);
            self::fail('A revision request without feedback should be rejected.');
        } catch (SchedulingDomainException $exception) {
            self::assertSame(SchedulingErrorCode::NoteFeedbackRequired, $exception->error);
        }
    }
}
