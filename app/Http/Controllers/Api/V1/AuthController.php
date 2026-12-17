<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\MobileLoginRequest;
use App\Http\Requests\Api\V1\SpaLoginRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Models\User;
use App\Services\PortalAuthenticationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class AuthController
{
    public function mobileLogin(MobileLoginRequest $request, PortalAuthenticationService $authentication): JsonResponse
    {
        try {
            $result = $authentication->mobileLogin(
                $request->string('identity_number')->toString(),
                $request->string('password')->toString(),
                $request->string('device_name')->toString(),
                $request->input('fcm_token'),
            );
        } catch (ValidationException $exception) {
            return ApiResponse::error('UNAUTHENTICATED', 'The provided credentials are invalid.', 401, $exception->errors());
        }

        return ApiResponse::success('Login successful.', [
            'user' => $this->userProfile($result['user']),
            'auth_mode' => 'mobile_bearer',
            'access_token' => $result['access_token'],
            'token_type' => 'Bearer',
            'expires_at' => null,
        ]);
    }

    public function spaLogin(SpaLoginRequest $request, PortalAuthenticationService $authentication): JsonResponse
    {
        try {
            $user = $authentication->spaLogin(
                $request->string('identity_number')->toString(),
                $request->string('password')->toString(),
            );
        } catch (ValidationException $exception) {
            return ApiResponse::error('UNAUTHENTICATED', 'The provided credentials are invalid.', 401, $exception->errors());
        }

        auth('web')->login($user, $request->boolean('remember'));

        return ApiResponse::success('Login successful.', [
            'user' => $this->userProfile($user),
            'auth_mode' => 'spa_cookie',
            'access_token' => null,
            'token_type' => null,
            'expires_at' => null,
        ]);
    }

    public function logout(Request $request, PortalAuthenticationService $authentication): JsonResponse
    {
        $user = $request->user();
        $revokedDeviceCount = $user instanceof User ? $authentication->logout($user) : 0;

        if ($request->hasSession()) {
            auth('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return ApiResponse::success('Logout successful.', [
            'revoked_device_count' => $revokedDeviceCount,
        ]);
    }

    /** @return array<string, mixed> */
    private function userProfile(User $user): array
    {
        return [
            'id' => $user->public_uuid,
            'name' => $user->name,
            'role' => $user->portal_role?->value,
            'identity_number' => $user->identity_number,
            'email' => $user->email,
            'department' => $user->department,
            'is_active' => $user->is_active,
            'password_changed_at' => $user->password_changed_at?->toISOString(),
            'avatar_url' => $user->avatar_path === null ? null : asset('storage/'.$user->avatar_path),
        ];
    }
}
