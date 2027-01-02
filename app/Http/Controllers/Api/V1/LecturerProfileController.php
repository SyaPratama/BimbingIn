<?php

namespace App\Http\Controllers\Api\V1;

use App\Exceptions\Domain\SupervisionApplicationException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\UpdateLecturerProfileRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Models\User;
use App\Services\SupervisionApplicationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class LecturerProfileController extends Controller
{
    public function update(
        UpdateLecturerProfileRequest $request,
        SupervisionApplicationService $applications,
    ): JsonResponse {
        $user = $request->user();
        abort_unless($user instanceof User, Response::HTTP_UNAUTHORIZED);

        try {
            $lecturer = $applications->updateLecturerProfile($user, $request->validated());
        } catch (SupervisionApplicationException $exception) {
            return ApiResponse::error($exception->getErrorCode(), $exception->getMessage(), Response::HTTP_CONFLICT);
        }

        return ApiResponse::success('Lecturer profile updated.', [
            'id' => $lecturer->public_uuid,
            'name' => $lecturer->name,
            'department' => $lecturer->department,
            'expertise' => $lecturer->expertise,
            'supervision_quota' => $lecturer->supervision_quota,
            'minimum_sessions' => $lecturer->minimum_sessions,
        ]);
    }
}
