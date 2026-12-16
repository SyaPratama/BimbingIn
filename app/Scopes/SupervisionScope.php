<?php

namespace App\Scopes;

use App\Enums\PortalRole;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Scope;
use Illuminate\Support\Facades\Auth;

/** @implements Scope<Supervision> */
class SupervisionScope implements Scope
{
    /**
     * @param  Builder<covariant Supervision>  $builder
     * @param  Supervision  $model
     */
    public function apply(Builder $builder, Model $model): void
    {
        if (! Auth::check()) {
            return;
        }

        $user = Auth::user();

        if (! $user instanceof User) {
            $builder->whereRaw('1 = 0');

            return;
        }

        $role = $user->portal_role instanceof PortalRole ? $user->portal_role : null;

        if (! $user->is_active || $role === null) {
            $builder->whereRaw('1 = 0');

            return;
        }

        if ($role === PortalRole::Admin) {
            return;
        }

        $column = $role === PortalRole::Mahasiswa ? 'student_id' : 'lecturer_id';

        $builder->where($model->qualifyColumn($column), $user->getKey());
    }
}
