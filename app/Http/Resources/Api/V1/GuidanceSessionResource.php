<?php

namespace App\Http\Resources\Api\V1;

use App\Enums\GuidanceSessionStatus;
use App\Models\GuidanceSession;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin GuidanceSession */
class GuidanceSessionResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        $status = $this->status;

        return [
            'id' => $this->getRouteKey(),
            'supervision_id' => $this->supervision_id,
            'supervision' => $this->when($this->relationLoaded('supervision'), [
                'id' => $this->supervision->getRouteKey(),
                'role_type' => $this->supervision->role_type->value,
                'student' => [
                    'id' => $this->supervision->student->public_uuid,
                    'name' => $this->supervision->student->name,
                ],
                'lecturer' => [
                    'id' => $this->supervision->lecturer->public_uuid,
                    'name' => $this->supervision->lecturer->name,
                ],
            ]),
            'topic' => $this->topic,
            'agenda_notes' => $this->agenda_notes,
            'scheduled_at' => $this->scheduled_at->toISOString(),
            'duration_minutes' => $this->duration_minutes,
            'mode' => $this->mode->value,
            'location_or_url' => in_array($status, [
                GuidanceSessionStatus::Approved,
                GuidanceSessionStatus::Rescheduled,
                GuidanceSessionStatus::Completed,
            ], true) ? $this->location_or_url : null,
            'status' => $status->value,
            'status_reason' => $this->status_reason,
            'decided_at' => $this->decided_at?->toISOString(),
            'status_badge' => $this->statusBadge($status),
        ];
    }

    /** @return array{label: string, variant: string} */
    private function statusBadge(GuidanceSessionStatus $status): array
    {
        return match ($status) {
            GuidanceSessionStatus::Pending => ['label' => 'Pending', 'variant' => 'warning'],
            GuidanceSessionStatus::Approved => ['label' => 'Approved', 'variant' => 'success'],
            GuidanceSessionStatus::Rejected => ['label' => 'Rejected', 'variant' => 'danger'],
            GuidanceSessionStatus::Rescheduled => ['label' => 'Rescheduled', 'variant' => 'info'],
            GuidanceSessionStatus::Completed => ['label' => 'Completed', 'variant' => 'success'],
            GuidanceSessionStatus::Cancelled => ['label' => 'Cancelled', 'variant' => 'danger'],
            GuidanceSessionStatus::Expired => ['label' => 'Expired', 'variant' => 'neutral'],
            GuidanceSessionStatus::NoShow => ['label' => 'No show', 'variant' => 'danger'],
        };
    }
}
