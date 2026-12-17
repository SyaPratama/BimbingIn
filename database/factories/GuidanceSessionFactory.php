<?php

namespace Database\Factories;

use App\Enums\GuidanceMode;
use App\Enums\GuidanceSessionStatus;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/** @extends Factory<GuidanceSession> */
class GuidanceSessionFactory extends Factory
{
    protected $model = GuidanceSession::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'supervision_id' => Supervision::factory(),
            'created_by' => null,
            'availability_id' => null,
            'topic' => fake()->sentence(4),
            'agenda_notes' => fake()->optional()->paragraph(),
            'scheduled_at' => now()->addDays(3)->setTime(10, 0),
            'duration_minutes' => 30,
            'mode' => GuidanceMode::Offline,
            'location_or_url' => 'Room 101',
            'status' => GuidanceSessionStatus::Pending,
            'status_reason' => null,
            'decided_by' => null,
            'decided_at' => null,
            'idempotency_key' => Str::uuid()->toString(),
            'idempotency_operation' => 'session_create',
        ];
    }

    public function configure(): static
    {
        return $this->afterMaking(function (GuidanceSession $session): void {
            $studentId = $session->supervision()->value('student_id');

            if (! is_numeric($studentId)) {
                throw new \LogicException('A guidance session factory requires a persisted supervision.');
            }

            $session->created_by = (int) $studentId;
        });
    }

    public function approved(): static
    {
        return $this->state([
            'status' => GuidanceSessionStatus::Approved,
            'decided_at' => now(),
        ]);
    }

    public function rejected(string $reason = 'Schedule unavailable.'): static
    {
        return $this->state([
            'status' => GuidanceSessionStatus::Rejected,
            'status_reason' => $reason,
            'decided_at' => now(),
        ]);
    }
}
