<?php

namespace App\Http\Resources\Api\V1;

use App\Models\SupervisionApplication;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SupervisionApplication */
class SupervisionApplicationResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->getRouteKey(),
            'student' => $this->whenLoaded('student', fn (): array => [
                'id' => $this->student->public_uuid,
                'name' => $this->student->name,
            ]),
            'lecturer' => $this->whenLoaded('lecturer', fn (): array => [
                'id' => $this->lecturer->public_uuid,
                'name' => $this->lecturer->name,
            ]),
            'guidance_type' => $this->guidance_type,
            'role_type' => $this->role_type->value,
            'thesis_title' => $this->thesis_title,
            'reason' => $this->reason,
            'status' => $this->status->value,
            'decision_reason' => $this->decision_reason,
            'submitted_at' => $this->submitted_at?->toISOString(),
            'decided_at' => $this->decided_at?->toISOString(),
            'ended_at' => $this->ended_at?->toISOString(),
            'supervision_id' => $this->supervision_id,
        ];
    }
}
