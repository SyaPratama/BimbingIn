<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\Api\V1\ApiResponse;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Symfony\Component\HttpFoundation\Response;

final class NotificationsController
{
    public function index(Request $request): JsonResponse
    {
        $user = $this->user($request);
        $perPage = max(1, min(100, $request->integer('per_page', 20)));
        $notifications = $user->notifications()->latest()->paginate($perPage);

        return ApiResponse::success(
            'Notifications retrieved.',
            [
                'notifications' => $notifications->getCollection()->map(fn (DatabaseNotification $notification): array => [
                    'id' => $notification->getRouteKey(),
                    'event' => $notification->data['event'] ?? null,
                    'title' => $notification->data['title'] ?? null,
                    'message' => $notification->data['message'] ?? null,
                    'resource_type' => $notification->data['resource_type'] ?? null,
                    'resource_id' => $notification->data['resource_id'] ?? null,
                    'read_at' => $notification->read_at?->toISOString(),
                    'created_at' => $notification->created_at?->toISOString(),
                ])->values()->all(),
            ],
            Response::HTTP_OK,
            [
                'pagination' => [
                    'current_page' => $notifications->currentPage(),
                    'per_page' => $notifications->perPage(),
                    'total' => $notifications->total(),
                    'last_page' => $notifications->lastPage(),
                ],
            ],
        );
    }

    public function markAsRead(Request $request, string $notificationId): JsonResponse
    {
        $notification = $this->user($request)->notifications()->whereKey($notificationId)->first();

        if (! $notification instanceof DatabaseNotification) {
            return ApiResponse::error('RESOURCE_NOT_FOUND', 'The notification was not found.', Response::HTTP_NOT_FOUND);
        }

        $notification->markAsRead();

        return ApiResponse::success('Notification marked as read.', []);
    }

    public function markAllAsRead(Request $request): JsonResponse
    {
        $this->user($request)->unreadNotifications()->update(['read_at' => now()]);

        return ApiResponse::success('Notifications marked as read.', []);
    }

    private function user(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, Response::HTTP_UNAUTHORIZED);

        return $user;
    }
}
