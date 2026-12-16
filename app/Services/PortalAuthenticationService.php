<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class PortalAuthenticationService
{
    public function __construct(private readonly DeviceTokenService $devices) {}

    /**
     * @return array{user: User, token: string}
     */
    public function mobileLogin(string $login, string $password, string $deviceName, ?string $deviceToken = null): array
    {
        $user = User::query()
            ->where('email', $login)
            ->orWhere('identity_number', $login)
            ->first();

        if (! $user instanceof User || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages(['credentials' => 'The provided credentials are invalid.']);
        }

        if (! $user->is_active || $user->portal_role === null) {
            throw ValidationException::withMessages(['credentials' => 'This account is not eligible for portal access.']);
        }

        $token = $user->createToken($deviceName)->plainTextToken;

        if ($deviceToken !== null) {
            $this->devices->register($user, $deviceToken, $deviceName);
        }

        return ['user' => $user, 'token' => $token];
    }

    public function logout(User $user, ?string $deviceToken = null): void
    {
        optional($user->currentAccessToken())->delete();

        if ($deviceToken !== null) {
            $this->devices->revoke($user, $deviceToken);
        }
    }

    public function revokeTokens(User $user): void
    {
        $user->tokens()->delete();
        $this->devices->revokeAll($user);
    }
}
