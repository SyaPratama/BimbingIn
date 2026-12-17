<?php

namespace Database\Factories;

use App\Enums\VerificationStatus;
use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<GuidanceNote> */
class GuidanceNoteFactory extends Factory
{
    protected $model = GuidanceNote::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'session_id' => GuidanceSession::factory(),
            'supervision_id' => Supervision::factory(),
            'discussion_summary' => fake()->paragraph(),
            'next_action_plan' => fake()->paragraph(),
            'lecturer_feedback' => null,
            'verification_status' => VerificationStatus::Draft,
            'submitted_at' => null,
            'verified_at' => null,
            'verified_by' => null,
        ];
    }

    public function configure(): static
    {
        return $this->afterMaking(function (GuidanceNote $note): void {
            $supervisionId = $note->session()->value('supervision_id');

            if (is_string($supervisionId)) {
                $note->supervision_id = $supervisionId;
            }
        });
    }

    public function submitted(): static
    {
        return $this->state([
            'verification_status' => VerificationStatus::Submitted,
            'submitted_at' => now(),
        ]);
    }

    public function verified(?int $verifiedBy = null): static
    {
        return $this->state(function (array $attributes) use ($verifiedBy): array {
            $session = GuidanceSession::query()->find($attributes['session_id']);
            $lecturerId = $session instanceof GuidanceSession
                ? $session->supervision()->value('lecturer_id')
                : null;

            return [
                'verification_status' => VerificationStatus::Verified,
                'submitted_at' => $attributes['submitted_at'] ?? now()->subHour(),
                'verified_at' => now(),
                'verified_by' => $verifiedBy ?? $lecturerId,
            ];
        });
    }

    public function revisionNeeded(string $feedback = 'Please add more detail.'): static
    {
        return $this->state([
            'verification_status' => VerificationStatus::RevisionNeeded,
            'submitted_at' => now(),
            'lecturer_feedback' => $feedback,
        ]);
    }
}
