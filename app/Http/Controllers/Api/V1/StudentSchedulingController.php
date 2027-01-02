<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\CancelGuidanceSessionRequest;
use App\Http\Requests\Api\V1\CreateGuidanceSessionRequest;
use App\Http\Requests\Api\V1\StudentAvailabilityRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Http\Resources\Api\V1\GuidanceSessionResource;
use App\Http\Resources\Api\V1\LecturerAvailabilityResource;
use App\Models\GuidanceSession;
use App\Models\LecturerAvailability;
use App\Models\LecturerAvailabilityException;
use App\Models\Supervision;
use App\Models\User;
use App\Services\GuidanceSessionBookingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

final class StudentSchedulingController extends Controller
{
    public function availabilityIndex(StudentAvailabilityRequest $request): JsonResponse
    {
        $student = $this->user($request);
        $supervision = Supervision::query()
            ->whereKey($request->string('supervision_id')->toString())
            ->where('student_id', $student->getKey())
            ->where('status', 'active')
            ->with('lecturer')
            ->first();

        if (! $supervision instanceof Supervision) {
            return ApiResponse::error('SUPERVISION_NOT_FOUND', 'The active supervision was not found.', Response::HTTP_NOT_FOUND);
        }

        $date = Carbon::parse($request->string('date')->toString(), $this->timezone());
        $isException = LecturerAvailabilityException::query()
            ->where('lecturer_id', $supervision->lecturer_id)
            ->whereDate('exception_date', $date->toDateString())
            ->exists();
        if ($isException) {
            return ApiResponse::success('Availabilities retrieved.', []);
        }

        $availabilities = LecturerAvailability::query()
            ->where('lecturer_id', $supervision->lecturer_id)
            ->where('day_of_week', $date->dayOfWeekIso)
            ->where('is_active', true)
            ->with('lecturer')
            ->orderBy('start_time')
            ->get()
            ->each(function (LecturerAvailability $availability) use ($date, $supervision): void {
                $availability->setAttribute('remaining_quota', max(0, $availability->max_quota - $this->bookedCount($availability, $date)));
                $availability->setAttribute('supervision_id', $supervision->getKey());
            });

        return ApiResponse::success('Availabilities retrieved.', LecturerAvailabilityResource::collection($availabilities));
    }

    public function sessionIndex(Request $request): JsonResponse
    {
        $student = $this->user($request);
        $sessions = GuidanceSession::query()
            ->with(['supervision.student', 'supervision.lecturer'])
            ->whereHas('supervision', fn ($query) => $query->where('student_id', $student->getKey()))
            ->orderByDesc('scheduled_at')
            ->get();

        return ApiResponse::success('Sessions retrieved.', GuidanceSessionResource::collection($sessions));
    }

    public function sessionStore(CreateGuidanceSessionRequest $request, GuidanceSessionBookingService $booking): JsonResponse
    {
        $student = $this->user($request);
        $idempotencyKey = $request->header('Idempotency-Key');

        if ($idempotencyKey === null || trim($idempotencyKey) === '') {
            return ApiResponse::error('IDEMPOTENCY_KEY_REQUIRED', 'An Idempotency-Key header is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $session = $booking->create($student, $request->string('supervision_id')->toString(), $request->validated(), $idempotencyKey);
        } catch (SchedulingDomainException $exception) {
            return $this->domainError($exception);
        }

        $session->load(['supervision.student', 'supervision.lecturer']);

        return ApiResponse::success('Session created.', new GuidanceSessionResource($session), Response::HTTP_CREATED);
    }

    public function sessionShow(Request $request, string $sessionId): JsonResponse
    {
        $student = $this->user($request);
        $session = GuidanceSession::query()
            ->with(['supervision.student', 'supervision.lecturer'])
            ->whereKey($sessionId)
            ->whereHas('supervision', fn ($query) => $query->where('student_id', $student->getKey()))
            ->first();

        if (! $session instanceof GuidanceSession) {
            return ApiResponse::error('RESOURCE_NOT_FOUND', 'The guidance session was not found.', Response::HTTP_NOT_FOUND);
        }

        return ApiResponse::success('Session retrieved.', new GuidanceSessionResource($session));
    }

    public function sessionCancel(CancelGuidanceSessionRequest $request, string $sessionId, GuidanceSessionBookingService $booking): JsonResponse
    {
        $student = $this->user($request);
        $ownedSession = GuidanceSession::query()
            ->whereKey($sessionId)
            ->whereHas('supervision', fn ($query) => $query->where('student_id', $student->getKey()))
            ->exists();

        if (! $ownedSession) {
            return ApiResponse::error('RESOURCE_NOT_FOUND', 'The guidance session was not found.', Response::HTTP_NOT_FOUND);
        }

        $idempotencyKey = $request->header('Idempotency-Key');

        if ($idempotencyKey === null || trim($idempotencyKey) === '') {
            return ApiResponse::error('IDEMPOTENCY_KEY_REQUIRED', 'An Idempotency-Key header is required.', Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        try {
            $session = $booking->cancel($student, $sessionId, $request->input('reason'), $idempotencyKey);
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

    private function timezone(): string
    {
        return (string) config('app.timezone', 'UTC');
    }

    private function bookedCount(LecturerAvailability $availability, Carbon $date): int
    {
        if (DB::connection()->getDriverName() === 'pgsql') {
            // RLS hides other students' sessions; the aggregate counter
            // exposes only how many slots are occupied.
            return (int) (DB::table('availability_occupancy')
                ->where('availability_id', $availability->getKey())
                ->where('local_date', $date->toDateString())
                ->value('booked_count') ?? 0);
        }

        return GuidanceSession::query()
            ->withoutGlobalScopes()
            ->where('availability_id', $availability->getKey())
            ->whereDate('scheduled_at', $date->toDateString())
            ->whereIn('status', ['pending', 'approved', 'rescheduled'])
            ->count();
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
