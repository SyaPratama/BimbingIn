<?php

namespace Database\Factories;

use App\Enums\GuidanceMode;
use App\Models\LecturerAvailability;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<LecturerAvailability> */
class LecturerAvailabilityFactory extends Factory
{
    protected $model = LecturerAvailability::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'lecturer_id' => User::factory()->dosen(),
            'day_of_week' => fake()->numberBetween(1, 7),
            'start_time' => '09:00:00',
            'end_time' => '12:00:00',
            'max_quota' => 3,
            'default_mode' => GuidanceMode::Offline,
            'default_location' => 'Room 101',
            'is_active' => true,
        ];
    }

    public function online(): static
    {
        return $this->state([
            'default_mode' => GuidanceMode::Online,
            'default_location' => 'https://meet.example.test/session',
        ]);
    }

    public function inactive(): static
    {
        return $this->state(['is_active' => false]);
    }
}
