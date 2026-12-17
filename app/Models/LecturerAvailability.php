<?php

namespace App\Models;

use App\Enums\GuidanceMode;
use Database\Factories\LecturerAvailabilityFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * @property string $id
 * @property int $lecturer_id
 * @property int $day_of_week
 * @property string $start_time
 * @property string $end_time
 * @property int $max_quota
 * @property GuidanceMode $default_mode
 * @property string|null $default_location
 * @property bool $is_active
 * @property-read User $lecturer
 */
#[Fillable(['lecturer_id', 'day_of_week', 'start_time', 'end_time', 'max_quota', 'default_mode', 'default_location', 'is_active'])]
class LecturerAvailability extends Model
{
    /** @use HasFactory<LecturerAvailabilityFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::creating(function (self $availability): void {
            if ($availability->getKey() === null) {
                $availability->setAttribute($availability->getKeyName(), (string) Str::uuid7());
            }

            self::validateBusinessRules($availability);
        });

        static::updating(function (self $availability): void {
            self::validateBusinessRules($availability);
        });
    }

    private static function validateBusinessRules(self $availability): void
    {
        if ($availability->day_of_week < 1 || $availability->day_of_week > 7) {
            throw new InvalidArgumentException('Availability day of week must be between 1 and 7.');
        }

        $defaultMode = $availability->getRawOriginal('default_mode') ?? $availability->getAttributes()['default_mode'] ?? '';

        if ($availability->max_quota < 1
            || GuidanceMode::tryFrom(is_string($defaultMode) ? $defaultMode : $defaultMode->value) === null) {
            throw new InvalidArgumentException('Availability quota and mode are invalid.');
        }

        if (strtotime((string) $availability->end_time) <= strtotime((string) $availability->start_time)) {
            throw new InvalidArgumentException('Availability end time must be after its start time.');
        }
    }

    /** @return BelongsTo<User, $this> */
    public function lecturer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'lecturer_id');
    }

    /** @return HasMany<GuidanceSession, $this> */
    public function sessions(): HasMany
    {
        return $this->hasMany(GuidanceSession::class, 'availability_id');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'default_mode' => GuidanceMode::class,
            'max_quota' => 'integer',
            'day_of_week' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
