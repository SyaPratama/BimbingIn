<?php

namespace App\Models;

use App\Enums\SupervisionRole;
use App\Enums\SupervisionStatus;
use App\Scopes\SupervisionScope;
use Database\Factories\SupervisionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

/**
 * @property string $id
 * @property int $student_id
 * @property int $lecturer_id
 * @property SupervisionRole $role_type
 * @property string $thesis_title
 * @property SupervisionStatus $status
 * @property string $academic_period
 * @property string $guidance_type
 * @property int $minimum_sessions
 * @property-read User $student
 * @property-read User $lecturer
 */
#[Fillable(['student_id', 'lecturer_id', 'role_type', 'thesis_title', 'status', 'academic_period', 'guidance_type', 'active_assignment', 'minimum_sessions'])]
class Supervision extends Model
{
    /** @use HasFactory<SupervisionFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::addGlobalScope(new SupervisionScope);

        static::creating(function (self $supervision): void {
            if ($supervision->getKey() === null) {
                $supervision->setAttribute($supervision->getKeyName(), (string) Str::uuid7());
            }

            $supervision->active_assignment = ($supervision->status ?? SupervisionStatus::Active) === SupervisionStatus::Active ? 1 : null;
        });

        static::updating(function (self $supervision): void {
            $supervision->active_assignment = $supervision->status === SupervisionStatus::Active ? 1 : null;
        });
    }

    /** @return BelongsTo<User, $this> */
    public function student(): BelongsTo
    {
        return $this->belongsTo(User::class, 'student_id');
    }

    /** @return BelongsTo<User, $this> */
    public function lecturer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'lecturer_id');
    }

    /** @return HasMany<GuidanceNote, $this> */
    public function guidanceNotes(): HasMany
    {
        return $this->hasMany(GuidanceNote::class, 'supervision_id');
    }

    /** @return HasMany<GuidanceDocument, $this> */
    public function guidanceDocuments(): HasMany
    {
        return $this->hasMany(GuidanceDocument::class, 'supervision_id');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'role_type' => SupervisionRole::class,
            'status' => SupervisionStatus::class,
            'minimum_sessions' => 'integer',
        ];
    }
}
