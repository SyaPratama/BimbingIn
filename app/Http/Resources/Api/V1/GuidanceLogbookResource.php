<?php

namespace App\Http\Resources\Api\V1;

use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin GuidanceSession */
class GuidanceLogbookResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $note = $this->relationLoaded('note') ? $this->note : null;

        return [
            'session_id' => $this->getRouteKey(),
            'supervision_id' => $this->supervision_id,
            'topic' => $this->topic,
            'scheduled_at' => $this->scheduled_at->toISOString(),
            'session_status' => $this->status->value,
            'note' => $note instanceof GuidanceNote ? [
                'id' => $note->getRouteKey(),
                'verification_status' => $note->verification_status->value,
                'discussion_summary' => $note->discussion_summary,
                'next_action_plan' => $note->next_action_plan,
                'lecturer_feedback' => $note->lecturer_feedback,
                'submitted_at' => $note->submitted_at?->toISOString(),
                'verified_at' => $note->verified_at?->toISOString(),
            ] : null,
        ];
    }
}
