<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureActiveAccount
{
    /**
     * Reject unauthenticated and disabled accounts on the portal API only.
     *
     * The existing web/Fortify pipeline deliberately remains untouched. The
     * API authentication middleware normally handles the first branch, but
     * keeping it here makes the portal middleware safe when used on its own.
     *
     * @param  Closure(Request): Response  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $this->isPortalRequest($request)) {
            return $next($request);
        }

        $user = $request->user();

        if ($user === null) {
            return $this->error(
                Response::HTTP_UNAUTHORIZED,
                'UNAUTHENTICATED',
                'Authentication is required.',
            );
        }

        if (! (bool) $user->getAttribute('is_active')) {
            return $this->error(
                Response::HTTP_FORBIDDEN,
                'ACCOUNT_INACTIVE',
                'This account is inactive.',
            );
        }

        return $next($request);
    }

    private function isPortalRequest(Request $request): bool
    {
        return $request->is('api/*');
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
