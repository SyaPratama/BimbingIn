<?php

namespace App\Models;

use App\Enums\SupervisionApplicationStatus;
use App\Enums\SupervisionRole;
use Database\Factories\SupervisionApplicationFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property string $id
 * @property int $student_id
 * @property int $lecturer_id
 * @property string $guidance_type
 * @property SupervisionRole $role_type
 * @property string|null $thesis_title
 * @property string|null $reason
 * @property SupervisionApplicationStatus $status
 * @property string|null $decision_reason
 * @property string|null $supervision_id
 * @property Carbon|null $submitted_at
 * @property Carbon|null $decided_at
 * @property Carbon|null $ended_at
 * @property-read User $student
 * @property-read User $lecturer
 * @property-read Supervision|null $supervision
 */
#[Fillable([
    'student_id',
    'lecturer_id',
    'guidance_type',
    'role_type',
    'thesis_title',
    'reason',
    'status',
    'decision_reason',
    'supervision_id',
    'submitted_at',
    'decided_at',
    'decided_by',
    'ended_at',
    'ended_by',
    'active_slot',
])]
class SupervisionApplication extends Model
{
    /** @use HasFactory<SupervisionApplicationFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::creating(function (self $application): void {
            if ($application->getKey() === null) {
                $application->setAttribute($application->getKeyName(), (string) Str::uuid7());
            }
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

    /** @return BelongsTo<Supervision, $this> */
    public function supervision(): BelongsTo
    {
        return $this->belongsTo(Supervision::class, 'supervision_id');
    }

    /** @return BelongsTo<User, $this> */
    public function decidedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'decided_by');
    }

    /** @return BelongsTo<User, $this> */
    public function endedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'ended_by');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'role_type' => SupervisionRole::class,
            'status' => SupervisionApplicationStatus::class,
            'submitted_at' => 'datetime',
            'decided_at' => 'datetime',
            'ended_at' => 'datetime',
        ];
    }
}
