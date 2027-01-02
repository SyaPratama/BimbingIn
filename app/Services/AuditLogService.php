<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuditLogService
{
    /**
     * @param  array<string, mixed>|null  $before
     * @param  array<string, mixed>|null  $after
     */
    public function record(?int $actorId, Model $model, string $action, ?array $before = null, ?array $after = null, ?Request $request = null): void
    {
        $auditableId = $model instanceof User && is_string($model->public_uuid)
            ? $model->public_uuid
            : (string) $model->getKey();

        DB::table('audit_logs')->insert([
            'actor_id' => $actorId,
            'auditable_type' => $model::class,
            'auditable_id' => $auditableId,
            'action' => $action,
            'old_values' => $before === null ? null : json_encode($before, JSON_THROW_ON_ERROR),
            'new_values' => $after === null ? null : json_encode($after, JSON_THROW_ON_ERROR),
            'ip_address' => $request?->ip(),
            'user_agent' => $request?->userAgent(),
            'created_at' => now(),
        ]);
    }
}
