<?php

namespace App\Http\Resources\Api\V1;

use App\Models\GuidanceNote;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin GuidanceNote */
class GuidanceNoteResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->getRouteKey(),
            'session_id' => $this->session_id,
            'supervision_id' => $this->supervision_id,
            'discussion_summary' => $this->discussion_summary,
            'next_action_plan' => $this->next_action_plan,
            'lecturer_feedback' => $this->lecturer_feedback,
            'verification_status' => $this->verification_status->value,
            'submitted_at' => $this->submitted_at?->toISOString(),
            'verified_at' => $this->verified_at?->toISOString(),
        ];
    }
}
