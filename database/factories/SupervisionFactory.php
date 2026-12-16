<?php

namespace Database\Factories;

use App\Enums\SupervisionRole;
use App\Enums\SupervisionStatus;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Supervision> */
class SupervisionFactory extends Factory
{
    protected $model = Supervision::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'student_id' => User::factory()->mahasiswa(),
            'lecturer_id' => User::factory()->dosen(),
            'role_type' => SupervisionRole::Pembimbing1,
            'thesis_title' => fake()->sentence(6),
            'status' => SupervisionStatus::Active,
            'academic_period' => now()->format('Y').'/'.(now()->year + 1),
        ];
    }

    public function secondSupervisor(): static
    {
        return $this->state(['role_type' => SupervisionRole::Pembimbing2]);
    }

    public function completed(): static
    {
        return $this->state(['status' => SupervisionStatus::Completed]);
    }

    public function terminated(): static
    {
        return $this->state(['status' => SupervisionStatus::Terminated]);
    }
}
