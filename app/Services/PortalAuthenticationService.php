<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class PortalAuthenticationService
{
    public function __construct(private readonly DeviceTokenService $devices) {}

    /**
     * @return array{user: User, access_token: string}
     */
    public function mobileLogin(string $identityNumber, string $password, string $deviceName, ?string $fcmToken = null): array
    {
        $user = $this->authenticateCredentials($identityNumber, $password);
        $accessToken = $user->createToken($deviceName)->plainTextToken;

        if ($fcmToken !== null) {
            $this->devices->register($user, $fcmToken, $deviceName);
        }

        return ['user' => $user, 'access_token' => $accessToken];
    }

    public function spaLogin(string $identityNumber, string $password): User
    {
        return $this->authenticateCredentials($identityNumber, $password);
    }

    public function logout(User $user, ?string $fcmToken = null): int
    {
        /** @var mixed $accessToken */
        $accessToken = $user->currentAccessToken();
        $deviceName = null;

        if ($accessToken instanceof PersonalAccessToken) {
            $deviceName = $accessToken->getAttribute('name');
            $accessToken->delete();
        }

        return $this->devices->revokeByTokenOrDeviceName($user, $fcmToken, $deviceName);
    }

    private function authenticateCredentials(string $identityNumber, string $password): User
    {
        $user = User::query()
            ->where('email', $identityNumber)
            ->orWhere('identity_number', $identityNumber)
            ->first();

        if (! $user instanceof User || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages(['credentials' => 'The provided credentials are invalid.']);
        }

        if (! $user->is_active || $user->portal_role === null || $user->identity_number === null) {
            throw ValidationException::withMessages(['credentials' => 'This account is not eligible for portal access.']);
        }

        return $user;
    }

    public function revokeTokens(User $user): void
    {
        $user->tokens()->delete();
        $this->devices->revokeAll($user);
    }
}
