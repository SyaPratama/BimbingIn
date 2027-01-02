<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Enums\VerificationStatus;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\BatchVerifyGuidanceNotesRequest;
use App\Http\Requests\Api\V1\SaveGuidanceNoteRequest;
use App\Http\Requests\Api\V1\UnlockGuidanceNoteRequest;
use App\Http\Requests\Api\V1\VerifyGuidanceNoteRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Http\Resources\Api\V1\GuidanceLogbookResource;
use App\Http\Resources\Api\V1\GuidanceNoteResource;
use App\Models\GuidanceSession;
use App\Models\User;
use App\Services\LogbookExportService;
use App\Services\NoteVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

final class NotesController extends Controller
{
    public function studentSave(SaveGuidanceNoteRequest $request, string $sessionId, NoteVerificationService $notes): JsonResponse
    {
        $student = $this->user($request);

        try {
            $note = $notes->saveStudentNote($student, $sessionId, $request->validated());
        } catch (SchedulingDomainException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Guidance note saved.', new GuidanceNoteResource($note));
    }

    public function studentLogbook(Request $request): JsonResponse
    {
        $student = $this->user($request);
        $sessions = GuidanceSession::query()
            ->with('note')
            ->whereHas('supervision', fn ($query) => $query->where('student_id', $student->getKey()))
            ->orderByDesc('scheduled_at')
            ->get();

        return ApiResponse::success('Logbook retrieved.', GuidanceLogbookResource::collection($sessions));
    }

    public function studentLogbookExport(Request $request, LogbookExportService $export): Response
    {
        return $export->studentPdf($this->user($request));
    }

    public function lecturerVerify(VerifyGuidanceNoteRequest $request, string $noteId, NoteVerificationService $notes): JsonResponse
    {
        $lecturer = $this->user($request);
        $idempotencyKey = $request->header('Idempotency-Key');

        if ($idempotencyKey === null || trim($idempotencyKey) === '') {
            return ApiResponse::error('IDEMPOTENCY_KEY_REQUIRED', 'An Idempotency-Key header is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $decision = VerificationStatus::from($request->string('decision')->toString());

        try {
            $note = $notes->verifyNote($lecturer, $noteId, $decision, $request->validated(), $idempotencyKey);
        } catch (SchedulingDomainException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Guidance note verified.', new GuidanceNoteResource($note));
    }

    public function lecturerUnlock(UnlockGuidanceNoteRequest $request, string $noteId, NoteVerificationService $notes): JsonResponse
    {
        $lecturer = $this->user($request);
        $idempotencyKey = $request->header('Idempotency-Key');

        if ($idempotencyKey === null || trim($idempotencyKey) === '') {
            return ApiResponse::error('IDEMPOTENCY_KEY_REQUIRED', 'An Idempotency-Key header is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $note = $notes->unlockNote(
                $lecturer,
                $noteId,
                $request->string('reason')->toString(),
                $idempotencyKey,
            );
        } catch (SchedulingDomainException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Guidance note unlocked.', new GuidanceNoteResource($note));
    }

    public function lecturerBatchVerify(BatchVerifyGuidanceNotesRequest $request, NoteVerificationService $notes): JsonResponse
    {
        $lecturer = $this->user($request);
        $idempotencyKey = $request->header('Idempotency-Key');

        if ($idempotencyKey === null || trim($idempotencyKey) === '') {
            return ApiResponse::error('IDEMPOTENCY_KEY_REQUIRED', 'An Idempotency-Key header is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $feedback = $request->input('lecturer_feedback');

        try {
            $result = $notes->verifyBatch(
                $lecturer,
                array_values($request->validated('note_ids')),
                VerificationStatus::from($request->string('decision')->toString()),
                $idempotencyKey,
                is_string($feedback) ? $feedback : null,
            );
        } catch (SchedulingDomainException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Batch verification completed.', $result);
    }

    public function lecturerLogbook(Request $request): JsonResponse
    {
        $lecturer = $this->user($request);
        $query = GuidanceSession::query()
            ->with('note')
            ->whereHas('supervision', fn ($builder) => $builder->where('lecturer_id', $lecturer->getKey()))
            ->orderByDesc('scheduled_at');

        $verificationStatus = $request->query('verification_status');

        if (is_string($verificationStatus) && $verificationStatus !== '') {
            $query->whereHas('note', fn ($builder) => $builder->where('verification_status', $verificationStatus));
        }

        return ApiResponse::success('Logbook retrieved.', GuidanceLogbookResource::collection($query->get()));
    }

    public function lecturerLogbookExport(Request $request, LogbookExportService $export): Response|BinaryFileResponse
    {
        $lecturer = $this->user($request);
        $format = $request->query('format', 'pdf');

        return $format === 'xlsx' ? $export->xlsx($lecturer) : $export->pdf($lecturer);
    }

    private function user(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, Response::HTTP_UNAUTHORIZED);

        return $user;
    }

    private function domainError(SchedulingDomainException $exception): JsonResponse
    {
        $status = match ($exception->error) {
            SchedulingErrorCode::ResourceNotFound => Response::HTTP_NOT_FOUND,
            SchedulingErrorCode::NoteAccessDenied,
            SchedulingErrorCode::NoteSessionNotApproved,
            SchedulingErrorCode::NoteSessionNotStarted,
            SchedulingErrorCode::NoteVerifiedLocked => Response::HTTP_FORBIDDEN,
            SchedulingErrorCode::IdempotencyKeyRequired => Response::HTTP_UNPROCESSABLE_ENTITY,
            default => Response::HTTP_CONFLICT,
        };

        return ApiResponse::error($exception->getErrorCode(), $exception->getMessage(), $status);
    }
}
