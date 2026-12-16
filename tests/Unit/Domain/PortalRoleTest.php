<?php

use App\Enums\PortalRole;
use App\Enums\SupervisionStatus;

it('distinguishes portal roles from team roles', function (): void {
    expect(PortalRole::Mahasiswa->isStudent())->toBeTrue()
        ->and(PortalRole::Dosen->isLecturer())->toBeTrue()
        ->and(PortalRole::Admin->isAdmin())->toBeTrue()
        ->and(PortalRole::Mahasiswa->value)->toBe('mahasiswa');
});

it('identifies read only supervision statuses', function (): void {
    expect(SupervisionStatus::Active->isReadOnly())->toBeFalse()
        ->and(SupervisionStatus::Completed->isReadOnly())->toBeTrue()
        ->and(SupervisionStatus::Terminated->isReadOnly())->toBeTrue();
});
