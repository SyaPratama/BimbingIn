<?php

namespace App\Models;

use App\Concerns\HasTeams;
use App\Enums\PortalRole;
use Database\Factories\UserFactory;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;
use Laravel\Sanctum\HasApiTokens;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string|null $identity_number
 * @property string|null $public_uuid
 * @property PortalRole|null $portal_role
 * @property string|null $department
 * @property string|null $expertise
 * @property int $supervision_quota
 * @property int $minimum_sessions
 * @property-read int|null $active_student_count
 * @property-read int|null $remaining_supervision_quota
 * @property string|null $avatar_path
 * @property bool $is_active
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $password_changed_at
 * @property int|null $current_team_id
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Team|null $currentTeam
 * @property-read Collection<int, Team> $ownedTeams
 * @property-read Collection<int, Membership> $teamMemberships
 * @property-read Collection<int, Team> $teams
 */
#[Fillable(['name', 'email', 'password', 'current_team_id', 'identity_number', 'portal_role', 'department', 'avatar_path', 'is_active', 'password_changed_at', 'expertise', 'supervision_quota', 'minimum_sessions'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements MustVerifyEmail, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasTeams, Notifiable, PasskeyAuthenticatable, TwoFactorAuthenticatable;

    /**
     * Bootstrap the model and register its immutable public identifier hooks.
     */
    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (User $user): void {
            if ($user->public_uuid === null) {
                $user->public_uuid = (string) Str::uuid7();
            }

            if (! array_key_exists('is_active', $user->getAttributes())) {
                $user->is_active = true;
            }
        });

        static::updating(function (User $user): void {
            if ($user->isDirty('public_uuid')) {
                throw new \LogicException('User public_uuid is immutable after creation.');
            }
        });
    }

    /** @return HasMany<Supervision, $this> */
    public function supervisionsAsStudent(): HasMany
    {
        return $this->hasMany(Supervision::class, 'student_id');
    }

    /** @return HasMany<Supervision, $this> */
    public function supervisionsAsLecturer(): HasMany
    {
        return $this->hasMany(Supervision::class, 'lecturer_id');
    }

    /** @return HasMany<SupervisionApplication, $this> */
    public function supervisionApplicationsAsStudent(): HasMany
    {
        return $this->hasMany(SupervisionApplication::class, 'student_id');
    }

    /** @return HasMany<SupervisionApplication, $this> */
    public function supervisionApplicationsAsLecturer(): HasMany
    {
        return $this->hasMany(SupervisionApplication::class, 'lecturer_id');
    }

    /** @return HasMany<UserDevice, $this> */
    public function devices(): HasMany
    {
        return $this->hasMany(UserDevice::class);
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'portal_role' => PortalRole::class,
            'is_active' => 'boolean',
            'password_changed_at' => 'datetime',
            'supervision_quota' => 'integer',
            'minimum_sessions' => 'integer',
            /* @chisel-2fa */
            'two_factor_confirmed_at' => 'datetime',
            /* @end-chisel-2fa */
        ];
    }
}
