<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $actor_id
 * @property string $operation
 * @property string $idempotency_key
 * @property string $request_hash
 * @property string|null $guidance_session_id
 */
#[Fillable(['actor_id', 'operation', 'idempotency_key', 'request_hash', 'guidance_session_id'])]
class SchedulingIdempotency extends Model
{
    /** @return BelongsTo<User, $this> */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    /** @return BelongsTo<GuidanceSession, $this> */
    public function session(): BelongsTo
    {
        return $this->belongsTo(GuidanceSession::class, 'guidance_session_id');
    }
}
