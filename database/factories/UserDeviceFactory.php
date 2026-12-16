<?php

namespace Database\Factories;

use App\Models\User;
use App\Models\UserDevice;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<UserDevice> */
class UserDeviceFactory extends Factory
{
    protected $model = UserDevice::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'device_name' => fake()->userAgent(),
            'token' => fake()->unique()->sha256(),
            'last_used_at' => now(),
            'revoked_at' => null,
        ];
    }

    public function revoked(): static
    {
        return $this->state(['revoked_at' => now()]);
    }
}
