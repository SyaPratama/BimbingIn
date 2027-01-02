<?php

namespace App\Models;

use App\Enums\VerificationStatus;
use App\Scopes\GuidanceNoteScope;
use Database\Factories\GuidanceNoteFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use LogicException;

/**
 * @property string $id
 * @property string $session_id
 * @property string $supervision_id
 * @property string $discussion_summary
 * @property string $next_action_plan
 * @property string|null $lecturer_feedback
 * @property VerificationStatus $verification_status
 * @property Carbon|null $submitted_at
 * @property Carbon|null $verified_at
 * @property int|null $verified_by
 * @property-read GuidanceSession $session
 * @property-read Supervision $supervision
 * @property-read User|null $verifiedBy
 */
#[Fillable(['session_id', 'supervision_id', 'discussion_summary', 'next_action_plan', 'lecturer_feedback', 'verification_status', 'submitted_at', 'verified_at', 'verified_by'])]
class GuidanceNote extends Model
{
    /** @use HasFactory<GuidanceNoteFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::addGlobalScope(new GuidanceNoteScope);

        static::creating(function (self $note): void {
            if ($note->getKey() === null) {
                $note->setAttribute($note->getKeyName(), (string) Str::uuid7());
            }
        });

        static::updating(function (self $note): void {
            if ($note->getRawOriginal('verification_status') === VerificationStatus::Verified->value) {
                $dirtyKeys = array_keys($note->getDirty());
                $allowedUnlockKeys = [
                    'verification_status',
                    'lecturer_feedback',
                    'verified_at',
                    'verified_by',
                    'updated_at',
                ];
                $isAuthorizedUnlock = $note->verification_status === VerificationStatus::RevisionNeeded
                    && $note->verified_at === null
                    && $note->verified_by === null
                    && is_string($note->lecturer_feedback)
                    && trim($note->lecturer_feedback) !== ''
                    && array_diff($dirtyKeys, $allowedUnlockKeys) === [];

                if (! $isAuthorizedUnlock) {
                    throw new LogicException('A verified guidance note is immutable.');
                }
            }
        });

        static::deleting(function (self $note): void {
            if ($note->getRawOriginal('verification_status') === VerificationStatus::Verified->value
                || $note->verification_status === VerificationStatus::Verified) {
                throw new LogicException('A verified guidance note is immutable.');
            }
        });
    }

    /** @return BelongsTo<GuidanceSession, $this> */
    public function session(): BelongsTo
    {
        return $this->belongsTo(GuidanceSession::class, 'session_id');
    }

    /** @return BelongsTo<Supervision, $this> */
    public function supervision(): BelongsTo
    {
        return $this->belongsTo(Supervision::class, 'supervision_id');
    }

    /** @return BelongsTo<User, $this> */
    public function verifiedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'verification_status' => VerificationStatus::class,
            'submitted_at' => 'datetime',
            'verified_at' => 'datetime',
            'verified_by' => 'integer',
        ];
    }
}
