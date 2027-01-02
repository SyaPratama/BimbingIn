<?php

namespace App\Actions\Fortify;

use App\Actions\Teams\CreateTeam;
use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Enums\PortalRole;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    public function __construct(private CreateTeam $createTeam)
    {
        //
    }

    /**
     * Validate and create a newly registered student user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        $normalized = [
            ...$input,
            'identity_number' => isset($input['identity_number']) && trim($input['identity_number']) !== ''
                ? trim($input['identity_number'])
                : null,
            'department' => isset($input['department']) && trim($input['department']) !== ''
                ? trim($input['department'])
                : null,
        ];

        Validator::make($normalized, [
            ...$this->profileRules(),
            'identity_number' => ['nullable', 'string', 'max:32', Rule::unique(User::class, 'identity_number')],
            'department' => ['nullable', 'string', 'max:120'],
            'password' => $this->passwordRules(),
        ])->validate();

        return DB::transaction(function () use ($normalized) {
            $user = User::create([
                'name' => $normalized['name'],
                'email' => $normalized['email'],
                'identity_number' => $normalized['identity_number'],
                'department' => $normalized['department'] ?? 'Unassigned',
                'portal_role' => PortalRole::Mahasiswa,
                'is_active' => true,
                'password' => $normalized['password'],
            ]);

            $this->createTeam->handle($user, $user->name."'s Team", isPersonal: true);

            return $user;
        });
    }
}
