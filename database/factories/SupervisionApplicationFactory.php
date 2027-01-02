<?php

namespace Database\Factories;

use App\Enums\SupervisionApplicationStatus;
use App\Enums\SupervisionRole;
use App\Models\SupervisionApplication;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<SupervisionApplication> */
class SupervisionApplicationFactory extends Factory
{
    protected $model = SupervisionApplication::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'student_id' => User::factory()->mahasiswa(),
            'lecturer_id' => User::factory()->dosen(),
            'guidance_type' => 'skripsi',
            'role_type' => SupervisionRole::Pembimbing1,
            'thesis_title' => fake()->sentence(6),
            'status' => SupervisionApplicationStatus::Submitted,
            'submitted_at' => now(),
            'active_slot' => 1,
        ];
    }
}
