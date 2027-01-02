<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Supervision\SupervisionApplicationErrorCode;
use App\Exceptions\Domain\SupervisionApplicationException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\DecideSupervisionApplicationRequest;
use App\Http\Requests\Api\V1\EndSupervisionRequest;
use App\Http\Requests\Api\V1\StoreSupervisionApplicationRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Http\Resources\Api\V1\SupervisionApplicationResource;
use App\Models\User;
use App\Services\SupervisionApplicationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class SupervisionApplicationController extends Controller
{
    public function lecturers(Request $request, SupervisionApplicationService $applications): JsonResponse
    {
        $query = $request->query('search');

        return ApiResponse::success('Lecturers retrieved.', [
            'lecturers' => $applications->lecturerDirectory([
                'search' => is_string($query) ? trim($query) : '',
            ])->map(fn (User $lecturer): array => [
                'id' => $lecturer->public_uuid,
                'name' => $lecturer->name,
                'department' => $lecturer->department,
                'expertise' => $lecturer->expertise,
                'supervision_quota' => $lecturer->supervision_quota,
                'active_students' => $lecturer->active_student_count,
                'remaining_quota' => $lecturer->remaining_supervision_quota,
                'can_accept_application' => $lecturer->remaining_supervision_quota > 0,
            ])->values()->all(),
        ]);
    }

    public function studentIndex(Request $request, SupervisionApplicationService $applications): JsonResponse
    {
        return ApiResponse::success(
            'Supervision applications retrieved.',
            SupervisionApplicationResource::collection($applications->studentApplications($this->user($request))),
        );
    }

    public function studentStore(StoreSupervisionApplicationRequest $request, SupervisionApplicationService $applications): JsonResponse
    {
        $validated = $request->validated();

        try {
            $application = $applications->apply(
                $this->user($request),
                $request->string('lecturer_id')->toString(),
                [
                    'guidance_type' => (string) $validated['guidance_type'],
                    'role_type' => (string) $validated['role_type'],
                    'thesis_title' => isset($validated['thesis_title']) && is_string($validated['thesis_title']) ? $validated['thesis_title'] : null,
                    'reason' => isset($validated['reason']) && is_string($validated['reason']) ? $validated['reason'] : null,
                ],
            );
        } catch (SupervisionApplicationException $exception) {
            return $this->domainError($exception);
        }

        $application->load('lecturer');

        return ApiResponse::success(
            'Supervision application submitted.',
            new SupervisionApplicationResource($application),
            Response::HTTP_CREATED,
        );
    }

    public function studentCancel(Request $request, string $applicationId, SupervisionApplicationService $applications): JsonResponse
    {
        try {
            $application = $applications->cancel($this->user($request), $applicationId);
        } catch (SupervisionApplicationException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Supervision application cancelled.', new SupervisionApplicationResource($application));
    }

    public function lecturerIndex(Request $request, SupervisionApplicationService $applications): JsonResponse
    {
        return ApiResponse::success(
            'Supervision applications retrieved.',
            SupervisionApplicationResource::collection($applications->lecturerApplications($this->user($request))),
        );
    }

    public function lecturerDecide(
        DecideSupervisionApplicationRequest $request,
        string $applicationId,
        SupervisionApplicationService $applications,
    ): JsonResponse {
        $validated = $request->validated();

        try {
            $application = $applications->decide($this->user($request), $applicationId, [
                'decision' => (string) $validated['decision'],
                'decision_reason' => isset($validated['decision_reason']) && is_string($validated['decision_reason']) ? $validated['decision_reason'] : null,
            ]);
        } catch (SupervisionApplicationException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Supervision application decided.', new SupervisionApplicationResource($application));
    }

    public function end(
        EndSupervisionRequest $request,
        string $applicationId,
        SupervisionApplicationService $applications,
    ): JsonResponse {
        try {
            $application = $applications->terminate(
                $this->user($request),
                $applicationId,
                $request->string('reason')->toString(),
            );
        } catch (SupervisionApplicationException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Supervision ended.', new SupervisionApplicationResource($application));
    }

    private function user(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, Response::HTTP_UNAUTHORIZED);

        return $user;
    }

    private function domainError(SupervisionApplicationException $exception): JsonResponse
    {
        $status = match ($exception->error) {
            SupervisionApplicationErrorCode::ResourceNotFound,
            SupervisionApplicationErrorCode::LecturerUnavailable => Response::HTTP_NOT_FOUND,
            SupervisionApplicationErrorCode::InvalidTransition,
            SupervisionApplicationErrorCode::ReasonRequired => Response::HTTP_UNPROCESSABLE_ENTITY,
            default => Response::HTTP_CONFLICT,
        };

        return ApiResponse::error($exception->getErrorCode(), $exception->getMessage(), $status);
    }
}
