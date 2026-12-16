<?php

namespace App\Policies;

use App\Enums\PortalRole;
use App\Models\Supervision;
use App\Models\User;

class SupervisionPolicy
{
    public function viewAny(?User $user): bool
    {
        return $this->canAccess($user);
    }

    public function view(?User $user, Supervision $supervision): bool
    {
        if (! $user instanceof User || ! $this->canAccess($user)) {
            return false;
        }

        $role = $user->portal_role instanceof PortalRole ? $user->portal_role : null;

        return $role === PortalRole::Admin
            || ($role === PortalRole::Mahasiswa && $supervision->student_id === $user->id)
            || ($role === PortalRole::Dosen && $supervision->lecturer_id === $user->id);
    }

    public function create(?User $user): bool
    {
        return $user instanceof User
            && $this->canAccess($user)
            && $user->portal_role === PortalRole::Admin;
    }

    public function update(?User $user, Supervision $supervision): bool
    {
        return $user instanceof User
            && $this->view($user, $supervision)
            && $user->portal_role === PortalRole::Admin;
    }

    public function delete(?User $user, Supervision $supervision): bool
    {
        return $this->update($user, $supervision);
    }

    private function canAccess(?User $user): bool
    {
        return $user instanceof User && $user->is_active && $user->portal_role !== null;
    }
}
