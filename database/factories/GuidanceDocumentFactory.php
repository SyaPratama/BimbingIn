<?php

namespace Database\Factories;

use App\Enums\DocumentReviewStatus;
use App\Enums\DocumentStage;
use App\Models\GuidanceDocument;
use App\Models\Supervision;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<GuidanceDocument> */
class GuidanceDocumentFactory extends Factory
{
    protected $model = GuidanceDocument::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'supervision_id' => Supervision::factory(),
            'title' => fake()->sentence(5),
            'stage' => DocumentStage::Bab1,
            'latest_version_number' => 1,
            'review_status' => DocumentReviewStatus::Submitted,
        ];
    }

    public function revisionNeeded(): static
    {
        return $this->state(['review_status' => DocumentReviewStatus::RevisionNeeded]);
    }

    public function approved(): static
    {
        return $this->state(['review_status' => DocumentReviewStatus::Approved]);
    }
}
