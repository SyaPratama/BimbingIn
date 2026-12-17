<?php

namespace App\Http\Middleware;

use App\Enums\PortalRole;
use App\Enums\SupervisionStatus;
use App\Models\Supervision;
use App\Models\User;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * HF-01: a student whose supervisions are completed enters read-only archive mode.
 */
class EnsureArchiveReadOnly
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user instanceof User || $user->portal_role !== PortalRole::Mahasiswa) {
            return $next($request);
        }

        if (! in_array($request->method(), ['POST', 'PATCH', 'PUT', 'DELETE'], true)
            || $request->is('api/v1/auth/logout')) {
            return $next($request);
        }

        $hasActive = Supervision::query()
            ->withoutGlobalScopes()
            ->where('student_id', $user->getKey())
            ->where('status', SupervisionStatus::Active->value)
            ->exists();

        $hasArchive = Supervision::query()
            ->withoutGlobalScopes()
            ->where('student_id', $user->getKey())
            ->whereIn('status', [SupervisionStatus::Completed->value, SupervisionStatus::Terminated->value])
            ->exists();

        if (! $hasActive && $hasArchive) {
            return $this->error(
                Response::HTTP_FORBIDDEN,
                'ARCHIVE_READ_ONLY',
                'This account is in read-only archive mode.',
            );
        }

        return $next($request);
    }

    private function error(int $status, string $code, string $message): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'data' => [
                'error_code' => $code,
                'errors' => [],
            ],
            'meta' => ['timestamp' => now()->toISOString()],
        ], $status);
    }
}
