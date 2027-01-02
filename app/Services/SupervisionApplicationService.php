<?php

namespace App\Services;

use App\Domain\Supervision\SupervisionApplicationErrorCode;
use App\Enums\GuidanceType;
use App\Enums\PortalRole;
use App\Enums\SupervisionApplicationStatus;
use App\Enums\SupervisionRole;
use App\Enums\SupervisionStatus;
use App\Exceptions\Domain\SupervisionApplicationException;
use App\Models\Supervision;
use App\Models\SupervisionApplication;
use App\Models\User;
use App\Notifications\PortalEventNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

final class SupervisionApplicationService
{
    public function __construct(private readonly AuditLogService $audit) {}

    /**
     * @param  array{guidance_type: string, role_type: string, thesis_title?: string|null, reason?: string|null}  $input
     */
    public function apply(User $student, string $lecturerUuid, array $input): SupervisionApplication
    {
        return DB::transaction(function () use ($student, $lecturerUuid, $input): SupervisionApplication {
            $lecturer = User::query()->where('public_uuid', $lecturerUuid)->first();

            if (! $lecturer instanceof User) {
                throw new SupervisionApplicationException(
                    SupervisionApplicationErrorCode::LecturerUnavailable,
                    'The selected lecturer is not available.',
                );
            }

            [$student, $lecturer] = $this->lockUsersInOrder($student, $lecturer);
            $this->assertPortalRole($student, PortalRole::Mahasiswa);
            $this->assertActiveLecturer($lecturer);

            $role = SupervisionRole::from($input['role_type']);
            $guidanceType = GuidanceType::from($input['guidance_type']);
            $this->assertAvailableQuota($lecturer);
            $this->assertNoOpenAssignment($student, $guidanceType, $role);
            $this->assertLecturerHasNoOtherAcademicRole($student, $lecturer, $role);

            $application = SupervisionApplication::query()->create([
                'student_id' => $student->getKey(),
                'lecturer_id' => $lecturer->getKey(),
                'guidance_type' => $guidanceType->value,
                'role_type' => $role,
                'thesis_title' => $input['thesis_title'] ?? null,
                'reason' => $input['reason'] ?? null,
                'status' => SupervisionApplicationStatus::Submitted,
                'submitted_at' => now(),
                'active_slot' => 1,
            ]);

            $lecturer->notify(new PortalEventNotification(
                'supervision_application_submitted',
                'Pengajuan pembimbing baru',
                $student->name.' mengajukan bimbingan '.$guidanceType->value.'.',
                'supervision_application',
                (string) $application->getKey(),
            ));
            $this->audit->record($student->getKey(), $application, 'supervision_application_submitted', null, [
                'lecturer_id' => $lecturer->getKey(),
                'guidance_type' => $guidanceType->value,
                'role_type' => $role->value,
                'status' => SupervisionApplicationStatus::Submitted->value,
            ]);

            return $application;
        });
    }

    /** @return Collection<int, SupervisionApplication> */
    public function studentApplications(User $student): Collection
    {
        return SupervisionApplication::query()
            ->with('lecturer')
            ->where('student_id', $student->getKey())
            ->latest('submitted_at')
            ->get();
    }

    /** @return Collection<int, SupervisionApplication> */
    public function lecturerApplications(User $lecturer): Collection
    {
        return SupervisionApplication::query()
            ->with('student')
            ->where('lecturer_id', $lecturer->getKey())
            ->whereIn('status', [
                SupervisionApplicationStatus::Submitted,
                SupervisionApplicationStatus::Accepted,
            ])
            ->orderBy('submitted_at')
            ->get();
    }

    /**
     * @param  array{decision: string, decision_reason?: string|null}  $input
     */
    public function decide(User $lecturer, string $applicationId, array $input): SupervisionApplication
    {
        return DB::transaction(function () use ($lecturer, $applicationId, $input): SupervisionApplication {
            $application = $this->lockApplication($applicationId);

            if ($application->lecturer_id !== $lecturer->getKey()) {
                throw new SupervisionApplicationException(
                    SupervisionApplicationErrorCode::ResourceNotFound,
                    'The supervision application was not found.',
                );
            }

            [$student, $lockedLecturer] = $this->lockUsersInOrder(
                User::query()->whereKey($application->student_id)->firstOrFail(),
                $lecturer,
            );
            $this->assertActiveLecturer($lockedLecturer);
            $this->assertSubmitted($application);

            $decision = $input['decision'];
            $reason = $input['decision_reason'] ?? null;

            if ($decision === 'rejected') {
                $application->forceFill([
                    'status' => SupervisionApplicationStatus::Rejected,
                    'decision_reason' => $reason,
                    'decided_by' => $lockedLecturer->getKey(),
                    'decided_at' => now(),
                    'active_slot' => null,
                ])->save();
                $student->notify(new PortalEventNotification(
                    'supervision_application_rejected',
                    'Pengajuan pembimbing ditolak',
                    'Pengajuan bimbingan Anda ditolak oleh '.$lockedLecturer->name.'.',
                    'supervision_application',
                    (string) $application->getKey(),
                ));
                $this->audit->record($lockedLecturer->getKey(), $application, 'supervision_application_rejected', [
                    'status' => SupervisionApplicationStatus::Submitted->value,
                ], [
                    'status' => SupervisionApplicationStatus::Rejected->value,
                    'decision_reason' => $reason,
                ]);

                return $application->refresh()->load(['student', 'lecturer']);
            }

            $this->assertAvailableQuota($lockedLecturer);
            $role = $application->role_type;
            $guidanceType = GuidanceType::from($application->guidance_type);
            $this->assertNoOpenAssignment($student, $guidanceType, $role, $application->getKey());
            $this->assertLecturerHasNoOtherAcademicRole($student, $lockedLecturer, $role, $application->getKey());

            $supervision = Supervision::query()->create([
                'student_id' => $student->getKey(),
                'lecturer_id' => $lockedLecturer->getKey(),
                'role_type' => $role,
                'thesis_title' => $application->thesis_title ?? $application->reason ?? 'Bimbingan '.$application->guidance_type,
                'guidance_type' => $application->guidance_type,
                'status' => SupervisionStatus::Active,
                'active_assignment' => 1,
                'minimum_sessions' => $lockedLecturer->minimum_sessions,
                'academic_period' => now()->format('Y').'/'.(now()->year + 1),
            ]);

            $application->forceFill([
                'status' => SupervisionApplicationStatus::Accepted,
                'decision_reason' => $reason,
                'decided_by' => $lockedLecturer->getKey(),
                'decided_at' => now(),
                'supervision_id' => $supervision->getKey(),
            ])->save();
            $student->notify(new PortalEventNotification(
                'supervision_application_accepted',
                'Pengajuan pembimbing diterima',
                'Pengajuan bimbingan Anda diterima oleh '.$lockedLecturer->name.'.',
                'supervision_application',
                (string) $application->getKey(),
            ));
            $this->audit->record($lockedLecturer->getKey(), $application, 'supervision_application_accepted', [
                'status' => SupervisionApplicationStatus::Submitted->value,
            ], [
                'status' => SupervisionApplicationStatus::Accepted->value,
                'supervision_id' => $supervision->getKey(),
            ]);

            return $application->refresh()->load(['student', 'lecturer', 'supervision']);
        });
    }

    public function cancel(User $student, string $applicationId): SupervisionApplication
    {
        return DB::transaction(function () use ($student, $applicationId): SupervisionApplication {
            $application = $this->lockApplication($applicationId);

            if ($application->student_id !== $student->getKey()) {
                throw new SupervisionApplicationException(
                    SupervisionApplicationErrorCode::ResourceNotFound,
                    'The supervision application was not found.',
                );
            }

            $this->assertSubmitted($application);
            $application->forceFill([
                'status' => SupervisionApplicationStatus::Cancelled,
                'active_slot' => null,
            ])->save();
            $lecturer = User::query()->whereKey($application->lecturer_id)->firstOrFail();
            $lecturer->notify(new PortalEventNotification(
                'supervision_application_cancelled',
                'Pengajuan pembimbing dibatalkan',
                $student->name.' membatalkan pengajuan bimbingan.',
                'supervision_application',
                (string) $application->getKey(),
            ));
            $this->audit->record($student->getKey(), $application, 'supervision_application_cancelled', [
                'status' => SupervisionApplicationStatus::Submitted->value,
            ], ['status' => SupervisionApplicationStatus::Cancelled->value]);

            return $application->refresh()->load(['student', 'lecturer']);
        });
    }

    public function terminate(User $actor, string $applicationId, string $reason): SupervisionApplication
    {
        return DB::transaction(function () use ($actor, $applicationId, $reason): SupervisionApplication {
            $application = $this->lockApplication($applicationId);

            if (! in_array($actor->getKey(), [$application->student_id, $application->lecturer_id], true)) {
                throw new SupervisionApplicationException(
                    SupervisionApplicationErrorCode::ResourceNotFound,
                    'The active supervision was not found.',
                );
            }

            $student = User::query()->whereKey($application->student_id)->firstOrFail();
            $lecturer = User::query()->whereKey($application->lecturer_id)->firstOrFail();
            [$student, $lecturer] = $this->lockUsersInOrder($student, $lecturer);

            if ($application->status !== SupervisionApplicationStatus::Accepted || $application->supervision_id === null) {
                throw new SupervisionApplicationException(
                    SupervisionApplicationErrorCode::InvalidTransition,
                    'Only an accepted supervision can be ended.',
                );
            }

            $supervision = Supervision::query()
                ->whereKey($application->supervision_id)
                ->lockForUpdate()
                ->first();

            if (! $supervision instanceof Supervision || $supervision->status !== SupervisionStatus::Active) {
                throw new SupervisionApplicationException(
                    SupervisionApplicationErrorCode::InvalidTransition,
                    'The supervision is not active.',
                );
            }

            $supervision->forceFill([
                'status' => SupervisionStatus::Terminated,
                'active_assignment' => null,
            ])->save();
            $application->forceFill([
                'status' => SupervisionApplicationStatus::Terminated,
                'decision_reason' => $reason,
                'ended_by' => $actor->getKey(),
                'ended_at' => now(),
                'active_slot' => null,
            ])->save();

            ($actor->getKey() === $student->getKey() ? $lecturer : $student)->notify(new PortalEventNotification(
                'supervision_ended',
                'Bimbingan telah diakhiri',
                $actor->name.' mengakhiri hubungan bimbingan. Alasan: '.$reason,
                'supervision',
                (string) $supervision->getKey(),
            ));
            $this->audit->record($actor->getKey(), $application, 'supervision_ended', [
                'status' => SupervisionApplicationStatus::Accepted->value,
            ], [
                'status' => SupervisionApplicationStatus::Terminated->value,
                'reason' => $reason,
            ]);

            return $application->refresh()->load(['student', 'lecturer', 'supervision']);
        });
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Collection<int, User>
     */
    public function lecturerDirectory(array $filters): Collection
    {
        return User::query()
            ->where('portal_role', PortalRole::Dosen)
            ->where('is_active', true)
            ->whereNotNull('email_verified_at')
            ->when(isset($filters['search']) && $filters['search'] !== '', function (Builder $query) use ($filters): void {
                $term = '%'.str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], (string) $filters['search']).'%';
                $query->where(function (Builder $query) use ($term): void {
                    $query->where('name', 'like', $term)
                        ->orWhere('department', 'like', $term)
                        ->orWhere('expertise', 'like', $term);
                });
            })
            ->orderBy('name')
            ->get()
            ->each(function (User $lecturer): void {
                $activeCount = Supervision::query()
                    ->withoutGlobalScopes()
                    ->where('lecturer_id', $lecturer->getKey())
                    ->where('status', SupervisionStatus::Active)
                    ->distinct('student_id')
                    ->count('student_id');
                $lecturer->setAttribute('active_student_count', $activeCount);
                $lecturer->setAttribute('remaining_supervision_quota', max(0, $lecturer->supervision_quota - $activeCount));
            });
    }

    /** @param array<string, mixed> $input */
    public function updateLecturerProfile(User $lecturer, array $input): User
    {
        return DB::transaction(function () use ($lecturer, $input): User {
            $locked = User::query()->whereKey($lecturer->getKey())->lockForUpdate()->firstOrFail();
            $this->assertActiveLecturer($locked);

            $activeCount = Supervision::query()
                ->withoutGlobalScopes()
                ->where('lecturer_id', $locked->getKey())
                ->where('status', SupervisionStatus::Active)
                ->distinct('student_id')
                ->count('student_id');

            if (isset($input['supervision_quota']) && $input['supervision_quota'] < $activeCount) {
                throw new SupervisionApplicationException(
                    SupervisionApplicationErrorCode::QuotaBelowCurrentAssignments,
                    'The supervision quota cannot be lower than the current active student count.',
                );
            }

            $locked->fill($input)->save();
            $this->audit->record($locked->getKey(), $locked, 'lecturer_profile_updated', null, $input);

            return $locked->refresh();
        });
    }

    private function lockApplication(string $id): SupervisionApplication
    {
        $application = SupervisionApplication::query()->whereKey($id)->lockForUpdate()->first();

        if (! $application instanceof SupervisionApplication) {
            throw new SupervisionApplicationException(
                SupervisionApplicationErrorCode::ResourceNotFound,
                'The supervision application was not found.',
            );
        }

        return $application;
    }

    /** @return array{User, User} */
    private function lockUsersInOrder(User $first, User $second): array
    {
        $users = User::query()
            ->whereIn('id', [$first->getKey(), $second->getKey()])
            ->orderBy('id')
            ->lockForUpdate()
            ->get()
            ->keyBy(fn (User $user): int => (int) $user->getKey());

        $lockedFirst = $users->get((int) $first->getKey());
        $lockedSecond = $users->get((int) $second->getKey());

        if (! $lockedFirst instanceof User || ! $lockedSecond instanceof User) {
            throw new SupervisionApplicationException(
                SupervisionApplicationErrorCode::ResourceNotFound,
                'The account was not found.',
            );
        }

        return [$lockedFirst, $lockedSecond];
    }

    private function assertPortalRole(User $user, PortalRole $role): void
    {
        if (! $user->is_active || $user->portal_role !== $role || ! $user->hasVerifiedEmail()) {
            throw new SupervisionApplicationException(
                SupervisionApplicationErrorCode::LecturerUnavailable,
                'The account is not eligible for this operation.',
            );
        }
    }

    private function assertActiveLecturer(User $lecturer): void
    {
        $this->assertPortalRole($lecturer, PortalRole::Dosen);
    }

    private function assertAvailableQuota(User $lecturer): void
    {
        $active = Supervision::query()
            ->withoutGlobalScopes()
            ->where('lecturer_id', $lecturer->getKey())
            ->where('status', SupervisionStatus::Active)
            ->distinct('student_id')
            ->count('student_id');

        if ($active >= $lecturer->supervision_quota) {
            throw new SupervisionApplicationException(
                SupervisionApplicationErrorCode::QuotaExceeded,
                'The lecturer has no remaining supervision quota.',
            );
        }
    }

    private function assertNoOpenAssignment(
        User $student,
        GuidanceType $type,
        SupervisionRole $role,
        ?string $excludeApplicationId = null,
    ): void {
        $application = SupervisionApplication::query()
            ->where('student_id', $student->getKey())
            ->where('guidance_type', $type->value)
            ->where('role_type', $role->value)
            ->whereNotNull('active_slot')
            ->when($excludeApplicationId !== null, fn (Builder $query) => $query->where('id', '!=', $excludeApplicationId))
            ->exists();
        $supervision = Supervision::query()
            ->withoutGlobalScopes()
            ->where('student_id', $student->getKey())
            ->where('guidance_type', $type->value)
            ->where('role_type', $role->value)
            ->where('status', SupervisionStatus::Active)
            ->exists();

        if ($application || $supervision) {
            throw new SupervisionApplicationException(
                SupervisionApplicationErrorCode::DuplicateApplication,
                'A pending application or active supervision already exists for this type and role.',
            );
        }
    }

    private function assertLecturerHasNoOtherAcademicRole(
        User $student,
        User $lecturer,
        SupervisionRole $role,
        ?string $excludeApplicationId = null,
    ): void {
        if (! in_array($role, [SupervisionRole::Pembimbing1, SupervisionRole::Pembimbing2], true)) {
            return;
        }

        $otherRole = $role === SupervisionRole::Pembimbing1
            ? SupervisionRole::Pembimbing2
            : SupervisionRole::Pembimbing1;
        $activeAssignment = Supervision::query()
            ->withoutGlobalScopes()
            ->where('student_id', $student->getKey())
            ->where('lecturer_id', $lecturer->getKey())
            ->where('role_type', $otherRole->value)
            ->where('status', SupervisionStatus::Active)
            ->exists();
        $pendingApplication = SupervisionApplication::query()
            ->where('student_id', $student->getKey())
            ->where('lecturer_id', $lecturer->getKey())
            ->where('role_type', $otherRole->value)
            ->where('status', SupervisionApplicationStatus::Submitted)
            ->when($excludeApplicationId !== null, fn (Builder $query) => $query->where('id', '!=', $excludeApplicationId))
            ->exists();

        if ($activeAssignment || $pendingApplication) {
            throw new SupervisionApplicationException(
                SupervisionApplicationErrorCode::SameLecturerMultipleRoles,
                'The same lecturer cannot supervise this student as both Pembimbing 1 and Pembimbing 2.',
            );
        }
    }

    private function assertSubmitted(SupervisionApplication $application): void
    {
        if ($application->status !== SupervisionApplicationStatus::Submitted) {
            throw new SupervisionApplicationException(
                SupervisionApplicationErrorCode::InvalidTransition,
                'Only a submitted application can be changed.',
            );
        }
    }
}
