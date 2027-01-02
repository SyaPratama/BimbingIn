<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\UpdateSupervisionRequirementRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Http\Resources\Api\V1\SupervisionResource;
use App\Models\Supervision;
use App\Models\User;
use App\Services\AuditLogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class SupervisionController
{
    public function studentIndex(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        return ApiResponse::success('Supervisions retrieved.', SupervisionResource::collection(
            Supervision::query()->where('student_id', $user->id)->get(),
        ));
    }

    public function lecturerIndex(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);

        return ApiResponse::success('Supervisions retrieved.', SupervisionResource::collection(
            Supervision::query()->where('lecturer_id', $user->id)->get(),
        ));
    }

    public function updateMinimumSessions(
        UpdateSupervisionRequirementRequest $request,
        string $supervisionId,
        AuditLogService $audit,
    ): JsonResponse {
        $user = $request->user();
        abort_unless($user instanceof User, Response::HTTP_UNAUTHORIZED);

        $supervision = DB::transaction(function () use ($supervisionId, $request, $user, $audit): ?Supervision {
            $supervision = Supervision::query()->whereKey($supervisionId)->lockForUpdate()->first();

            if (! $supervision instanceof Supervision || $supervision->lecturer_id !== $user->getKey()) {
                return null;
            }

            if ($supervision->status->isReadOnly()) {
                return null;
            }

            $before = ['minimum_sessions' => $supervision->minimum_sessions];
            $supervision->minimum_sessions = $request->integer('minimum_sessions');
            $supervision->save();
            $audit->record($user->getKey(), $supervision, 'minimum_session_requirement_updated', $before, [
                'minimum_sessions' => $supervision->minimum_sessions,
            ], $request);

            return $supervision->refresh();
        });

        if (! $supervision instanceof Supervision) {
            return ApiResponse::error('RESOURCE_NOT_FOUND', 'The active supervision was not found.', Response::HTTP_NOT_FOUND);
        }

        return ApiResponse::success('Minimum session requirement updated.', new SupervisionResource($supervision));
    }
}
