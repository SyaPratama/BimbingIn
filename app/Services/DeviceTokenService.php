<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserDevice;
use Illuminate\Support\Carbon;

class DeviceTokenService
{
    public function register(User $user, string $token, ?string $deviceName = null): UserDevice
    {
        return UserDevice::query()->updateOrCreate(
            ['token' => $token],
            [
                'user_id' => $user->getKey(),
                'device_name' => $deviceName,
                'last_used_at' => Carbon::now(),
                'revoked_at' => null,
            ],
        );
    }

    public function touch(UserDevice $device): UserDevice
    {
        $device->forceFill(['last_used_at' => Carbon::now()])->save();

        return $device;
    }

    public function revoke(User $user, string $token): int
    {
        return $user->devices()->where('token', $token)->update([
            'revoked_at' => Carbon::now(),
        ]);
    }

    public function revokeByTokenOrDeviceName(User $user, ?string $token, ?string $deviceName): int
    {
        if ($token === null && $deviceName === null) {
            return 0;
        }

        return $user->devices()
            ->whereNull('revoked_at')
            ->where(function ($query) use ($token, $deviceName): void {
                if ($token !== null) {
                    $query->where('token', $token);
                }

                if ($deviceName !== null) {
                    $query->orWhere('device_name', $deviceName);
                }
            })
            ->update(['revoked_at' => Carbon::now()]);
    }

    public function revokeAll(User $user): int
    {
        return $user->devices()->whereNull('revoked_at')->update([
            'revoked_at' => Carbon::now(),
        ]);
    }
}
