<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\Api\V1\ApiResponse;
use App\Http\Resources\Api\V1\SupervisionResource;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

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
}
