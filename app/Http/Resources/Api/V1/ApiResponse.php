<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\JsonResponse;

final class ApiResponse
{
    /**
     * @param  array<string, mixed>|object|null  $data
     * @param  array<string, mixed>  $meta
     */
    public static function success(string $message, array|object|null $data = null, int $status = 200, array $meta = []): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => $data,
            'meta' => ['timestamp' => now()->toISOString(), ...$meta],
        ], $status);
    }

    /** @param array<string, mixed> $errors */
    public static function error(string $code, string $message, int $status, array $errors = []): JsonResponse
    {
        return response()->json([
            'success' => false,
            'message' => $message,
            'data' => ['error_code' => $code, 'errors' => $errors],
            'meta' => ['timestamp' => now()->toISOString()],
        ], $status);
    }
}
