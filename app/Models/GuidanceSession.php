<?php

namespace App\Models;

use App\Enums\GuidanceMode;
use App\Enums\GuidanceSessionStatus;
use Database\Factories\GuidanceSessionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * @property string $id
 * @property string $supervision_id
 * @property string|null $availability_id
 * @property string $topic
 * @property string|null $agenda_notes
 * @property Carbon $scheduled_at
 * @property int $duration_minutes
 * @property GuidanceMode $mode
 * @property string $location_or_url
 * @property GuidanceSessionStatus $status
 * @property string|null $status_reason
 * @property int $created_by
 * @property int|null $decided_by
 * @property Carbon|null $decided_at
 * @property Carbon|null $reminder_24h_sent_at
 * @property Carbon|null $reminder_1h_sent_at
 * @property string|null $idempotency_key
 * @property string $idempotency_operation
 * @property-read Supervision $supervision
 * @property-read LecturerAvailability|null $availability
 * @property-read User|null $decidedBy
 */
#[Fillable(['supervision_id', 'created_by', 'availability_id', 'topic', 'agenda_notes', 'scheduled_at', 'duration_minutes', 'mode', 'location_or_url', 'status', 'status_reason', 'decided_by', 'decided_at', 'idempotency_key', 'idempotency_operation', 'reminder_24h_sent_at', 'reminder_1h_sent_at'])]
class GuidanceSession extends Model
{
    /** @use HasFactory<GuidanceSessionFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::creating(function (self $session): void {
            if ($session->getKey() === null) {
                $session->setAttribute($session->getKeyName(), (string) Str::uuid7());
            }

            self::validateBusinessRules($session);
        });

        static::updating(function (self $session): void {
            self::validateBusinessRules($session);
        });
    }

    private static function validateBusinessRules(self $session): void
    {
        if ($session->duration_minutes < 15 || $session->duration_minutes > 180) {
            throw new InvalidArgumentException('Session duration must be between 15 and 180 minutes.');
        }

        $mode = $session->getRawOriginal('mode') ?? $session->getAttributes()['mode'] ?? '';
        $status = $session->getRawOriginal('status') ?? $session->getAttributes()['status'] ?? '';

        if (GuidanceMode::tryFrom(is_string($mode) ? $mode : $mode->value) === null
            || GuidanceSessionStatus::tryFrom(is_string($status) ? $status : $status->value) === null) {
            throw new InvalidArgumentException('Session mode and status are invalid.');
        }

        if ($session->idempotency_key !== null && trim($session->idempotency_key) === '') {
            throw new InvalidArgumentException('Session idempotency key cannot be empty.');
        }
    }

    /** @return HasOne<GuidanceNote, $this> */
    public function note(): HasOne
    {
        return $this->hasOne(GuidanceNote::class, 'session_id');
    }

    /** @return BelongsTo<Supervision, $this> */
    public function supervision(): BelongsTo
    {
        return $this->belongsTo(Supervision::class, 'supervision_id');
    }

    /** @return BelongsTo<LecturerAvailability, $this> */
    public function availability(): BelongsTo
    {
        return $this->belongsTo(LecturerAvailability::class, 'availability_id');
    }

    /** @return BelongsTo<User, $this> */
    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** @return BelongsTo<User, $this> */
    public function decidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'scheduled_at' => 'datetime',
            'decided_at' => 'datetime',
            'reminder_24h_sent_at' => 'datetime',
            'reminder_1h_sent_at' => 'datetime',
            'duration_minutes' => 'integer',
            'mode' => GuidanceMode::class,
            'status' => GuidanceSessionStatus::class,
        ];
    }
}
