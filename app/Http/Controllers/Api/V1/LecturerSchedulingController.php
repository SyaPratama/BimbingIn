<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DecideGuidanceSessionRequest;
use App\Http\Requests\Api\V1\UpdateLecturerAvailabilitiesRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Http\Resources\Api\V1\GuidanceSessionResource;
use App\Http\Resources\Api\V1\LecturerAvailabilityResource;
use App\Models\User;
use App\Services\GuidanceSessionBookingService;
use App\Services\LecturerAvailabilityService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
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
