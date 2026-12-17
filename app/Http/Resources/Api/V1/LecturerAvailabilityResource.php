<?php

namespace App\Http\Resources\Api\V1;

use App\Models\LecturerAvailability;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin LecturerAvailability */
class LecturerAvailabilityResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->getRouteKey(),
            'supervision_id' => $this->getAttribute('supervision_id'),
            'lecturer' => $this->when($this->relationLoaded('lecturer'), [
                'id' => $this->lecturer->public_uuid,
                'name' => $this->lecturer->name,
            ]),
            'day_of_week' => $this->day_of_week,
            'start_time' => $this->start_time,
            'end_time' => $this->end_time,
            'max_quota' => $this->max_quota,
            'remaining_quota' => $this->getAttribute('remaining_quota'),
            'default_mode' => $this->default_mode->value,
            'default_location' => $this->default_location,
            'is_active' => $this->is_active,
        ];
    }
}
