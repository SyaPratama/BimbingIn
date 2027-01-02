<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DecideGuidanceSessionRequest;
use App\Http\Requests\Api\V1\LecturerCancelGuidanceSessionRequest;
use App\Http\Requests\Api\V1\StoreLecturerAvailabilityExceptionRequest;
use App\Http\Requests\Api\V1\UpdateLecturerAvailabilitiesRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Http\Resources\Api\V1\GuidanceSessionResource;
use App\Http\Resources\Api\V1\LecturerAvailabilityResource;
use App\Models\LecturerAvailabilityException;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\GuidanceSessionBookingService;
use App\Services\LecturerAvailabilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

final class LecturerSchedulingController extends Controller
{
    public function availabilityUpdate(UpdateLecturerAvailabilitiesRequest $request, LecturerAvailabilityService $availabilityService): JsonResponse
    {
        $lecturer = $this->user($request);

        try {
            $availabilities = $availabilityService->replace($lecturer, $request->validated('availabilities'));
        } catch (SchedulingDomainException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Availabilities updated.', LecturerAvailabilityResource::collection($availabilities));
    }

    public function availabilityExceptionStore(
        StoreLecturerAvailabilityExceptionRequest $request,
        AuditLogService $audit,
    ): JsonResponse {
        $lecturer = $this->user($request);
        $exception = DB::transaction(function () use ($request, $lecturer, $audit): LecturerAvailabilityException {
            User::query()->whereKey($lecturer->getKey())->lockForUpdate()->firstOrFail();
            $exception = LecturerAvailabilityException::query()->firstOrNew([
                'lecturer_id' => $lecturer->getKey(),
                'exception_date' => $request->validated('exception_date'),
            ]);
            $before = $exception->exists ? ['reason' => $exception->reason] : null;
            $exception->reason = $request->validated('reason');
            $exception->save();
            $audit->record($lecturer->getKey(), $exception, 'availability_exception_saved', $before, [
                'exception_date' => $exception->exception_date->toDateString(),
                'reason' => $exception->reason,
            ], $request);

            return $exception;
        });

        return ApiResponse::success('Availability exception saved.', [
            'id' => $exception->getKey(),
            'exception_date' => $exception->exception_date->toDateString(),
            'reason' => $exception->reason,
        ], Response::HTTP_CREATED);
    }

    public function availabilityExceptionIndex(Request $request): JsonResponse
    {
        $lecturer = $this->user($request);
        $exceptions = LecturerAvailabilityException::query()
            ->where('lecturer_id', $lecturer->getKey())
            ->whereDate('exception_date', '>=', now()->toDateString())
            ->orderBy('exception_date')
            ->get()
            ->map(fn (LecturerAvailabilityException $exception): array => [
                'id' => $exception->getRouteKey(),
                'exception_date' => $exception->exception_date->toDateString(),
                'reason' => $exception->reason,
            ])
            ->values()
            ->all();

        return ApiResponse::success('Availability exceptions retrieved.', ['exceptions' => $exceptions]);
    }

    public function availabilityExceptionDestroy(Request $request, string $exceptionId, AuditLogService $audit): JsonResponse
    {
        $lecturer = $this->user($request);
        $deleted = DB::transaction(function () use ($exceptionId, $lecturer, $request, $audit): bool {
            $exception = LecturerAvailabilityException::query()
                ->whereKey($exceptionId)
                ->where('lecturer_id', $lecturer->getKey())
                ->lockForUpdate()
                ->first();

            if (! $exception instanceof LecturerAvailabilityException) {
                return false;
            }

            $audit->record($lecturer->getKey(), $exception, 'availability_exception_deleted', [
                'exception_date' => $exception->exception_date->toDateString(),
                'reason' => $exception->reason,
            ], null, $request);
            $exception->delete();

            return true;
        });

        if (! $deleted) {
            return ApiResponse::error('RESOURCE_NOT_FOUND', 'The availability exception was not found.', Response::HTTP_NOT_FOUND);
        }

        return ApiResponse::success('Availability exception deleted.', []);
    }

    public function sessionDecide(DecideGuidanceSessionRequest $request, string $sessionId, GuidanceSessionBookingService $booking): JsonResponse
    {
        $lecturer = $this->user($request);
        $idempotencyKey = $request->header('Idempotency-Key');

        if ($idempotencyKey === null || trim($idempotencyKey) === '') {
            return ApiResponse::error('IDEMPOTENCY_KEY_REQUIRED', 'An Idempotency-Key header is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $session = $booking->decide(
                $lecturer,
                $sessionId,
                $request->string('decision')->toString(),
                $request->validated(),
                $idempotencyKey,
            );
        } catch (SchedulingDomainException $exception) {
            return $this->domainError($exception);
        }

        $session->load(['supervision.student', 'supervision.lecturer']);

        return ApiResponse::success('Session decision saved.', new GuidanceSessionResource($session));
    }

    public function sessionCancel(
        LecturerCancelGuidanceSessionRequest $request,
        string $sessionId,
        GuidanceSessionBookingService $booking,
    ): JsonResponse {
        $lecturer = $this->user($request);
        $idempotencyKey = $request->header('Idempotency-Key');

        if ($idempotencyKey === null || trim($idempotencyKey) === '') {
            return ApiResponse::error('IDEMPOTENCY_KEY_REQUIRED', 'An Idempotency-Key header is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $session = $booking->cancelByLecturer(
                $lecturer,
                $sessionId,
                $request->string('reason')->toString(),
                $idempotencyKey,
            );
        } catch (SchedulingDomainException $exception) {
            return $this->domainError($exception);
        }

        $session->load(['supervision.student', 'supervision.lecturer']);

        return ApiResponse::success('Session cancelled.', new GuidanceSessionResource($session));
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
            SchedulingErrorCode::SupervisionInactive => Response::HTTP_FORBIDDEN,
            SchedulingErrorCode::IdempotencyKeyRequired => Response::HTTP_UNPROCESSABLE_ENTITY,
            default => Response::HTTP_CONFLICT,
        };

        return ApiResponse::error($exception->getErrorCode(), $exception->getMessage(), $status);
    }
}
