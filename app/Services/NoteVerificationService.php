<?php

namespace App\Services;

use App\Domain\Notes\GuidanceNoteStateMachine;
use App\Domain\Scheduling\GuidanceSessionStateMachine;
use App\Domain\Scheduling\SchedulingErrorCode;
use App\Enums\GuidanceSessionStatus;
use App\Enums\VerificationStatus;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use App\Notifications\PortalEventNotification;
use App\Scopes\GuidanceNoteScope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

final class NoteVerificationService
{
    public function __construct(
        private readonly GuidanceNoteStateMachine $stateMachine,
        private readonly GuidanceSessionStateMachine $sessionStateMachine,
        private readonly AuditLogService $audit,
        private readonly SchedulingIdempotencyService $idempotency,
    ) {}

    /**
     * Save a student's note as a draft or submit it for lecturer verification.
     *
     * A note can only be created/changed after an approved session starts. A
     * revision-needed note may be edited while retaining that status, and only
     * the explicit submit action moves it back to submitted.
     *
     * @param  array<string, mixed>  $input
     */
    public function saveStudentNote(User $student, GuidanceSession|string $session, array $input): GuidanceNote
    {
        return DB::transaction(function () use ($student, $session, $input): GuidanceNote {
            $actor = $this->lockUser($student);
            $sessionId = $this->resolveKey($session);
            $guidanceSession = $this->lockSession($sessionId);
            $supervision = $this->lockSupervision($guidanceSession);

            $this->assertStudentOwnsSupervision($actor, $supervision);

            $action = $this->action($input['action'] ?? null);
            $discussionSummary = $this->requiredContent($input['discussion_summary'] ?? null, 'discussion_summary');
            $nextActionPlan = $this->requiredContent($input['next_action_plan'] ?? null, 'next_action_plan');
            $note = $this->noteQuery()
                ->where('session_id', $guidanceSession->getKey())
                ->lockForUpdate()
                ->first();

            if ($note instanceof GuidanceNote && $this->noteStatus($note) === VerificationStatus::Verified) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::NoteVerifiedLocked,
                    'A guidance note verified by a lecturer cannot be changed.',
                );
            }

            $this->assertSessionReadyForNote($guidanceSession);

            if (! $note instanceof GuidanceNote) {
                $status = $action === 'submit'
                    ? VerificationStatus::Submitted
                    : VerificationStatus::Draft;
                $before = null;
                $note = GuidanceNote::query()->create([
                    'session_id' => $guidanceSession->getKey(),
                    'supervision_id' => $supervision->getKey(),
                    'discussion_summary' => $discussionSummary,
                    'next_action_plan' => $nextActionPlan,
                    'verification_status' => $status,
                    'submitted_at' => $status === VerificationStatus::Submitted ? now() : null,
                ]);

                $this->audit->record(
                    $actor->getKey(),
                    $note,
                    $status === VerificationStatus::Submitted ? 'note_submitted' : 'note_created',
                    $before,
                    $this->noteSnapshot($note),
                );

                if ($status === VerificationStatus::Submitted) {
                    $supervision->loadMissing('lecturer');
                    $supervision->lecturer->notify(new PortalEventNotification(
                        'guidance_note_submitted',
                        'Catatan bimbingan menunggu verifikasi',
                        $actor->name.' mengirim catatan bimbingan untuk diverifikasi.',
                        'guidance_note',
                        (string) $note->getKey(),
                    ));
                }

                return $note->refresh();
            }

            $current = $this->noteStatus($note);
            if ($current === VerificationStatus::Verified) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::NoteVerifiedLocked,
                    'A guidance note verified by a lecturer cannot be changed.',
                );
            }

            if ($action === 'submit') {
                $this->stateMachine->assertTransition($current, VerificationStatus::Submitted);
            } elseif ($current === VerificationStatus::Submitted) {
                // Submitted notes are immutable until a lecturer requests a revision.
                $this->stateMachine->assertTransition($current, VerificationStatus::Draft);
            }

            $before = $this->noteSnapshot($note);
            $values = [
                'discussion_summary' => $discussionSummary,
                'next_action_plan' => $nextActionPlan,
            ];

            if ($action === 'submit') {
                $values['verification_status'] = VerificationStatus::Submitted;
                $values['submitted_at'] = now();
            }

            // For revision_needed + draft, intentionally preserve revision_needed
            // so a draft save cannot bypass the required resubmission transition.
            $note->forceFill($values)->save();
            $note = $note->refresh();
            $after = $this->noteSnapshot($note);

            if ($before['verification_status'] !== $after['verification_status']) {
                $this->audit->record(
                    $actor->getKey(),
                    $note,
                    'note_submitted',
                    $before,
                    $after,
                );
            }

            if ($action === 'submit') {
                $supervision->loadMissing('lecturer');
                $supervision->lecturer->notify(new PortalEventNotification(
                    'guidance_note_submitted',
                    'Catatan bimbingan menunggu verifikasi',
                    $actor->name.' mengirim catatan bimbingan untuk diverifikasi.',
                    'guidance_note',
                    (string) $note->getKey(),
                ));
            }

            return $note;
        });
    }

    /**
     * Compatibility helper for callers whose operation is always a submit.
     *
     * @param  array<string, mixed>  $input
     */
    public function submitStudentNote(User $student, GuidanceSession|string $session, array $input): GuidanceNote
    {
        return $this->saveStudentNote($student, $session, [...$input, 'action' => 'submit']);
    }

    /**
     * Verify a submitted note or request a revision.
     *
     * The idempotency record uses the note's session foreign key because the
     * existing scheduling idempotency table is actor/operation/key scoped. The
     * request hash still includes the note UUID and decision, preventing key
     * reuse for another note or payload.
     *
     * @param  array<string, mixed>  $input
     */
    public function verifyNote(
        User $lecturer,
        GuidanceNote|string $note,
        VerificationStatus|string $decision,
        array $input,
        string $idempotencyKey,
    ): GuidanceNote {
        return DB::transaction(function () use ($lecturer, $note, $decision, $input, $idempotencyKey): GuidanceNote {
            $this->idempotency->assertKey($idempotencyKey);
            $actor = $this->lockUser($lecturer);
            $noteId = $this->resolveKey($note);
            $target = $this->verificationStatus($decision);
            $feedback = $this->optionalFeedback($input['lecturer_feedback'] ?? null);
            $payload = [
                'note_id' => $noteId,
                'decision' => $target->value,
                'lecturer_feedback' => $feedback,
            ];

            $existing = $this->idempotency->find($actor, 'note_verify', $idempotencyKey, true);
            if ($existing !== null) {
                $this->assertIdempotencyPayload($existing->request_hash, $payload);
                $replayed = $this->noteQuery()
                    ->where('session_id', $existing->guidance_session_id)
                    ->first();

                if (! $replayed instanceof GuidanceNote) {
                    throw new SchedulingDomainException(
                        SchedulingErrorCode::ResourceNotFound,
                        'The idempotent guidance note result was not found.',
                    );
                }

                return $replayed;
            }

            // Resolve the relationship before locking so session and note rows
            // are consistently locked in that order for all note mutations.
            $unlockedNote = $this->noteQuery()->whereKey($noteId)->first();
            if (! $unlockedNote instanceof GuidanceNote) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::ResourceNotFound,
                    'The guidance note was not found.',
                );
            }

            $guidanceSession = $this->lockSession((string) $unlockedNote->session_id);
            $supervision = $this->lockSupervision($guidanceSession);
            $lockedNote = $this->noteQuery()->whereKey($noteId)->lockForUpdate()->first();
            if (! $lockedNote instanceof GuidanceNote) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::ResourceNotFound,
                    'The guidance note was not found.',
                );
            }

            $this->assertLecturerOwnsSupervision($actor, $supervision);
            $this->assertSessionReadyForNote($guidanceSession);

            if ((string) $lockedNote->supervision_id !== (string) $supervision->getKey()) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::NoteAccessDenied,
                    'The guidance note is not attached to its session supervision.',
                );
            }

            $current = $this->noteStatus($lockedNote);
            $this->stateMachine->assertTransition($current, $target, $feedback);
            $before = $this->noteSnapshot($lockedNote);
            $values = [
                'verification_status' => $target,
                'lecturer_feedback' => $target === VerificationStatus::RevisionNeeded ? $feedback : null,
            ];

            if ($target === VerificationStatus::Verified) {
                $values['verified_at'] = now();
                $values['verified_by'] = $actor->getKey();
            } else {
                $values['verified_at'] = null;
                $values['verified_by'] = null;
            }

            $lockedNote->forceFill($values)->save();
            $lockedNote = $lockedNote->refresh();

            $this->audit->record(
                $actor->getKey(),
                $lockedNote,
                $target === VerificationStatus::Verified ? 'note_verified' : 'note_revision_needed',
                $before,
                $this->noteSnapshot($lockedNote),
            );
            $supervision->loadMissing('student');
            $supervision->student->notify(new PortalEventNotification(
                $target === VerificationStatus::Verified ? 'guidance_note_verified' : 'guidance_note_revision_needed',
                $target === VerificationStatus::Verified ? 'Catatan bimbingan diverifikasi' : 'Revisi catatan bimbingan diperlukan',
                $target === VerificationStatus::Verified
                    ? 'Dosen telah memverifikasi catatan bimbingan Anda.'
                    : 'Dosen meminta revisi catatan bimbingan Anda.',
                'guidance_note',
                (string) $lockedNote->getKey(),
            ));

            if ($target === VerificationStatus::Verified) {
                $this->completeSessionAfterVerification($actor, $guidanceSession);
            }

            $this->idempotency->remember(
                $actor,
                'note_verify',
                $idempotencyKey,
                $payload,
                $guidanceSession,
            );

            return $lockedNote;
        });
    }

    /**
     * Unlock a verified note with a recorded reason so the student can revise
     * and resubmit it. Reopens a completed session back to approved if needed.
     */
    public function unlockNote(
        User $lecturer,
        GuidanceNote|string $note,
        string $reason,
        string $idempotencyKey,
    ): GuidanceNote {
        return DB::transaction(function () use ($lecturer, $note, $reason, $idempotencyKey): GuidanceNote {
            $this->idempotency->assertKey($idempotencyKey);
            $trimmedReason = trim($reason);
            if ($trimmedReason === '') {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::NoteFeedbackRequired,
                    'A reason is required to unlock a verified guidance note.',
                );
            }

            $actor = $this->lockUser($lecturer);
            $noteId = $this->resolveKey($note);
            $payload = [
                'note_id' => $noteId,
                'action' => 'unlock',
                'reason' => $trimmedReason,
            ];

            $existing = $this->idempotency->find($actor, 'note_unlock', $idempotencyKey, true);
            if ($existing !== null) {
                $this->assertIdempotencyPayload($existing->request_hash, $payload);
                $replayed = $this->noteQuery()
                    ->where('session_id', $existing->guidance_session_id)
                    ->first();

                if (! $replayed instanceof GuidanceNote) {
                    throw new SchedulingDomainException(
                        SchedulingErrorCode::ResourceNotFound,
                        'The idempotent guidance note result was not found.',
                    );
                }

                return $replayed;
            }

            $unlockedNote = $this->noteQuery()->whereKey($noteId)->first();
            if (! $unlockedNote instanceof GuidanceNote) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::ResourceNotFound,
                    'The guidance note was not found.',
                );
            }

            $guidanceSession = $this->lockSession((string) $unlockedNote->session_id);
            $supervision = $this->lockSupervision($guidanceSession);
            $lockedNote = $this->noteQuery()->whereKey($noteId)->lockForUpdate()->first();
            if (! $lockedNote instanceof GuidanceNote) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::ResourceNotFound,
                    'The guidance note was not found.',
                );
            }

            $this->assertLecturerOwnsSupervision($actor, $supervision);

            if ($this->noteStatus($lockedNote) !== VerificationStatus::Verified) {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::InvalidStateTransition,
                    'Only a verified guidance note can be unlocked.',
                );
            }

            $before = $this->noteSnapshot($lockedNote);
            $lockedNote->forceFill([
                'verification_status' => VerificationStatus::RevisionNeeded,
                'lecturer_feedback' => $trimmedReason,
                'verified_at' => null,
                'verified_by' => null,
            ])->save();
            $lockedNote = $lockedNote->refresh();

            $this->audit->record(
                $actor->getKey(),
                $lockedNote,
                'note_unlocked',
                $before,
                [
                    ...$this->noteSnapshot($lockedNote),
                    'unlock_reason' => $trimmedReason,
                ],
            );

            if ($guidanceSession->status === GuidanceSessionStatus::Completed) {
                $sessionBefore = ['status' => $guidanceSession->status->value];
                $guidanceSession->forceFill([
                    'status' => GuidanceSessionStatus::Approved,
                ])->save();
                $this->audit->record(
                    $actor->getKey(),
                    $guidanceSession,
                    'session_reopened_after_note_unlock',
                    $sessionBefore,
                    ['status' => GuidanceSessionStatus::Approved->value, 'reason' => $trimmedReason],
                );
            }

            $supervision->loadMissing('student');
            $supervision->student->notify(new PortalEventNotification(
                'guidance_note_unlocked',
                'Catatan bimbingan dibuka kembali',
                'Dosen membuka kunci catatan bimbingan untuk diperbaiki. Alasan: '.$trimmedReason,
                'guidance_note',
                (string) $lockedNote->getKey(),
            ));

            $this->idempotency->remember(
                $actor,
                'note_unlock',
                $idempotencyKey,
                $payload,
                $guidanceSession,
            );

            return $lockedNote;
        });
    }

    /**
     * Convenience form accepting the decision in the input payload.
     *
     * @param  array<string, mixed>  $input
     */
    public function verifyStudentNote(User $lecturer, GuidanceNote|string $note, array $input, string $idempotencyKey): GuidanceNote
    {
        $decision = $input['decision'] ?? null;
        if (! is_string($decision) && ! $decision instanceof VerificationStatus) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                'A guidance note verification decision is required.',
            );
        }

        return $this->verifyNote($lecturer, $note, $decision, $input, $idempotencyKey);
    }

    /** @param array<string, mixed> $input */
    public function verify(User $lecturer, GuidanceNote|string $note, array $input, string $idempotencyKey): GuidanceNote
    {
        return $this->verifyStudentNote($lecturer, $note, $input, $idempotencyKey);
    }

    /**
     * Verify several notes in one transaction. Notes outside the lecturer scope or
     * in an illegal state are skipped instead of aborting the whole batch.
     *
     * @param  list<string>  $noteIds
     * @return array{requested: int, verified: int, revision_needed: int, skipped: int, skipped_note_ids: list<string>}
     */
    public function verifyBatch(User $lecturer, array $noteIds, VerificationStatus|string $decision, string $idempotencyKey, ?string $lecturerFeedback = null): array
    {
        $target = $this->verificationStatus($decision);

        if (! in_array($target, [VerificationStatus::Verified, VerificationStatus::RevisionNeeded], true)) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                'A batch decision must be verified or revision_needed.',
            );
        }

        $result = [
            'requested' => count($noteIds),
            'verified' => 0,
            'revision_needed' => 0,
            'skipped' => 0,
            'skipped_note_ids' => [],
        ];

        foreach ($noteIds as $index => $noteId) {
            try {
                $this->verifyNote(
                    $lecturer,
                    $noteId,
                    $target,
                    ['lecturer_feedback' => $lecturerFeedback],
                    $idempotencyKey.':'.$index.':'.$noteId,
                );
            } catch (SchedulingDomainException) {
                $result['skipped']++;
                $result['skipped_note_ids'][] = $noteId;

                continue;
            }

            if ($target === VerificationStatus::Verified) {
                $result['verified']++;
            } else {
                $result['revision_needed']++;
            }
        }

        return $result;
    }

    /** @return Builder<GuidanceNote> */
    private function noteQuery(): Builder
    {
        // The service receives and verifies the actor explicitly. Its direct callers
        // may run outside an HTTP auth context, so the global read scope is removed
        // only for these ownership-checked, row-locked operations.
        return GuidanceNote::query()->withoutGlobalScope(GuidanceNoteScope::class);
    }

    private function lockUser(User $user): User
    {
        $actor = User::query()->whereKey($user->getKey())->lockForUpdate()->first();
        if (! $actor instanceof User) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::ResourceNotFound,
                'The authenticated user was not found.',
            );
        }

        return $actor;
    }

    private function lockSession(string $sessionId): GuidanceSession
    {
        $guidanceSession = GuidanceSession::query()->whereKey($sessionId)->lockForUpdate()->first();
        if (! $guidanceSession instanceof GuidanceSession) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::ResourceNotFound,
                'The guidance session was not found.',
            );
        }

        return $guidanceSession;
    }

    private function lockSupervision(GuidanceSession $session): Supervision
    {
        $supervision = Supervision::query()
            ->withoutGlobalScopes()
            ->whereKey($session->supervision_id)
            ->lockForUpdate()
            ->first();

        if (! $supervision instanceof Supervision) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::ResourceNotFound,
                'The supervision was not found.',
            );
        }

        return $supervision;
    }

    private function assertStudentOwnsSupervision(User $student, Supervision $supervision): void
    {
        if ((int) $supervision->student_id !== (int) $student->getKey()) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::NoteAccessDenied,
                'The guidance session does not belong to this student.',
            );
        }
    }

    private function assertLecturerOwnsSupervision(User $lecturer, Supervision $supervision): void
    {
        if ((int) $supervision->lecturer_id !== (int) $lecturer->getKey()) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::NoteAccessDenied,
                'The guidance note does not belong to this lecturer.',
            );
        }
    }

    private function assertSessionReadyForNote(GuidanceSession $session): void
    {
        $status = $session->status;

        if ($status !== GuidanceSessionStatus::Approved) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::NoteSessionNotApproved,
                'Guidance notes can only be saved for approved sessions.',
            );
        }

        if ($session->scheduled_at > now()) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::NoteSessionNotStarted,
                'Guidance notes can only be saved after the session has started.',
            );
        }
    }

    private function action(mixed $action): string
    {
        if (! is_string($action) || ! in_array($action, ['draft', 'submit'], true)) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                'A guidance note action must be draft or submit.',
            );
        }

        return $action;
    }

    private function requiredContent(mixed $value, string $field): string
    {
        if (! is_string($value) || trim($value) === '') {
            throw new SchedulingDomainException(
                SchedulingErrorCode::NoteContentRequired,
                sprintf('The %s field is required.', $field),
            );
        }

        return $value;
    }

    private function optionalFeedback(mixed $feedback): ?string
    {
        if ($feedback === null) {
            return null;
        }

        if (! is_string($feedback) || trim($feedback) === '') {
            return null;
        }

        return $feedback;
    }

    private function noteStatus(GuidanceNote $note): VerificationStatus
    {
        return $note->verification_status;
    }

    private function verificationStatus(VerificationStatus|string $status): VerificationStatus
    {
        if ($status instanceof VerificationStatus) {
            return $status;
        }

        $parsed = VerificationStatus::tryFrom($status);
        if ($parsed === null) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::InvalidStateTransition,
                sprintf('Unknown guidance note status [%s].', $status),
            );
        }

        return $parsed;
    }

    /** @return array<string, mixed> */
    private function noteSnapshot(GuidanceNote $note): array
    {
        return [
            'verification_status' => $this->noteStatus($note)->value,
            'lecturer_feedback' => $note->lecturer_feedback,
            'submitted_at' => $note->submitted_at?->toISOString(),
            'verified_at' => $note->verified_at?->toISOString(),
            'verified_by' => $note->verified_by,
        ];
    }

    private function completeSessionAfterVerification(User $actor, GuidanceSession $session): void
    {
        $status = $session->status;
        if ($status !== GuidanceSessionStatus::Approved) {
            return;
        }

        $before = ['status' => $status->value, 'status_reason' => $session->status_reason];
        $this->sessionStateMachine->assertTransition($status, GuidanceSessionStatus::Completed);
        $session->forceFill([
            'status' => GuidanceSessionStatus::Completed,
            'decided_by' => $actor->getKey(),
            'decided_at' => now(),
        ])->save();
        $this->audit->record(
            $actor->getKey(),
            $session,
            'session_completed_after_note_verification',
            $before,
            ['status' => GuidanceSessionStatus::Completed->value, 'status_reason' => $session->status_reason],
        );
    }

    /** @param array<string, mixed> $payload */
    private function assertIdempotencyPayload(string $storedHash, array $payload): void
    {
        if (! hash_equals($storedHash, $this->idempotency->requestHash($payload))) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::IdempotencyKeyReused,
                'The idempotency key was already used with a different request payload.',
            );
        }
    }

    private function resolveKey(Model|string $model): string
    {
        if (is_string($model)) {
            if (trim($model) === '') {
                throw new SchedulingDomainException(
                    SchedulingErrorCode::ResourceNotFound,
                    'The requested resource was not found.',
                );
            }

            return $model;
        }

        $key = $model->getKey();
        if (! is_string($key) || trim($key) === '') {
            throw new SchedulingDomainException(
                SchedulingErrorCode::ResourceNotFound,
                'The requested resource was not found.',
            );
        }

        return $key;
    }
}
