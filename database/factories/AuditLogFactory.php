<?php

namespace Database\Factories;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<AuditLog> */
class AuditLogFactory extends Factory
{
    protected $model = AuditLog::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'actor_id' => User::factory(),
            'auditable_type' => 'guidance_note',
            'auditable_id' => (string) Str::uuid7(),
            'action' => 'updated',
            'old_values' => ['verification_status' => 'submitted'],
            'new_values' => ['verification_status' => 'verified'],
            'ip_address' => fake()->ipv4(),
            'user_agent' => fake()->userAgent(),
        ];
    }
}
