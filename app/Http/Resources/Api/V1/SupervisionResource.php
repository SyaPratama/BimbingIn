<?php

namespace App\Http\Resources\Api\V1;

use App\Models\Supervision;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Supervision */
class SupervisionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->getRouteKey(),
            'student' => [
                'id' => $this->student->public_uuid,
                'name' => $this->student->name,
                'role' => $this->student->portal_role?->value,
            ],
            'lecturer' => [
                'id' => $this->lecturer->public_uuid,
                'name' => $this->lecturer->name,
                'role' => $this->lecturer->portal_role?->value,
            ],
            'role_type' => $this->role_type->value,
            'guidance_type' => $this->guidance_type,
            'minimum_sessions' => $this->minimum_sessions,
            'thesis_title' => $this->thesis_title,
            'academic_period' => $this->academic_period,
            'status' => $this->status->value,
        ];
    }
}
