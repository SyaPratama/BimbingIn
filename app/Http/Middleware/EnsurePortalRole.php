<?php

namespace App\Http\Middleware;

use App\Enums\PortalRole;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePortalRole
{
    /**
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if ($user === null) {
            return $this->error(Response::HTTP_UNAUTHORIZED, 'UNAUTHENTICATED', 'Authentication is required.');
        }

        $role = $user->portal_role;
        $allowed = array_map(
            static fn (string $value): ?PortalRole => PortalRole::tryFrom($value),
            $roles,
        );

        if (! $role instanceof PortalRole || ($allowed !== [] && ! in_array($role, $allowed, true))) {
            return $this->error(Response::HTTP_FORBIDDEN, 'PORTAL_ROLE_FORBIDDEN', 'This portal role is not allowed.');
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
