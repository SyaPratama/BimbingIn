<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Models\User;
use App\Services\DashboardAggregateService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

final class DashboardController extends Controller
{
    public function student(Request $request, DashboardAggregateService $dashboard): JsonResponse
    {
        return ApiResponse::success('Student dashboard retrieved.', $dashboard->student($this->user($request)));
    }

    public function lecturer(Request $request, DashboardAggregateService $dashboard): JsonResponse
    {
        return ApiResponse::success('Lecturer dashboard retrieved.', $dashboard->lecturer($this->user($request)));
    }

    public function lecturerStudents(Request $request, DashboardAggregateService $dashboard): JsonResponse
    {
        $students = $dashboard->lecturerDirectory($this->user($request))->values()->all();

        return ApiResponse::success('Supervised students retrieved.', ['students' => $students, 'total' => count($students)]);
    }

    private function user(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, Response::HTTP_UNAUTHORIZED);

        return $user;
    }
}
