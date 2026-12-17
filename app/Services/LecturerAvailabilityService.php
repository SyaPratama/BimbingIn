<?php

namespace App\Services;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Models\LecturerAvailability;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

final class LecturerAvailabilityService
{
    /**
     * Replace the lecturer's weekly availability set while preserving rows
     * referenced by historical sessions as inactive records.
     *
     * @param  array<int, array<string, mixed>>  $items
     * @return Collection<int, LecturerAvailability>
     */
    public function replace(User $lecturer, array $items): Collection
    {
        return DB::transaction(function () use ($lecturer, $items): Collection {
            $existing = LecturerAvailability::query()
                ->where('lecturer_id', $lecturer->getKey())
                ->lockForUpdate()
                ->get()
                ->keyBy(fn (LecturerAvailability $availability): string => (string) $availability->getKey());

            $this->assertNoOverlappingActiveWindows($items);
            $seen = [];

            foreach ($items as $item) {
                $id = isset($item['id']) ? (string) $item['id'] : null;
                $availability = $id === null ? new LecturerAvailability : $existing->get($id);

                if ($availability === null) {
                    throw new SchedulingDomainException(
                        SchedulingErrorCode::ResourceNotFound,
                        'The lecturer availability was not found for this lecturer.',
                    );
                }

                $availability->fill([
                    'lecturer_id' => $lecturer->getKey(),
                    'day_of_week' => (int) $item['day_of_week'],
                    'start_time' => (string) $item['start_time'],
                    'end_time' => (string) $item['end_time'],
                    'max_quota' => (int) $item['max_quota'],
                    'default_mode' => $item['default_mode'],
                    'default_location' => $item['default_location'] ?? null,
                    'is_active' => (bool) ($item['is_active'] ?? true),
                ]);
                $availability->save();
                $seen[] = (string) $availability->getKey();
            }

            $existing
                ->reject(fn (LecturerAvailability $availability): bool => in_array((string) $availability->getKey(), $seen, true))
                ->each(fn (LecturerAvailability $availability): bool => (bool) $availability->update(['is_active' => false]));

            return LecturerAvailability::query()
                ->where('lecturer_id', $lecturer->getKey())
                ->where('is_active', true)
                ->orderBy('day_of_week')
                ->orderBy('start_time')
                ->get();
        });
    }

    /** @param array<int, array<string, mixed>> $items */
    private function assertNoOverlappingActiveWindows(array $items): void
    {
        $windows = [];

        foreach ($items as $item) {
            if (! (bool) ($item['is_active'] ?? true)) {
                continue;
            }

            $day = (int) $item['day_of_week'];
            $start = $this->seconds((string) $item['start_time']);
            $end = $this->seconds((string) $item['end_time']);

            foreach ($windows[$day] ?? [] as [$existingStart, $existingEnd]) {
                if ($start < $existingEnd && $existingStart < $end) {
                    throw new SchedulingDomainException(
                        SchedulingErrorCode::SlotConflict,
                        'Lecturer availability windows must not overlap on the same day.',
                    );
                }
            }

            $windows[$day][] = [$start, $end];
        }
    }

    private function seconds(string $time): int
    {
        [$hours, $minutes] = array_map('intval', explode(':', $time));

        return ($hours * 3600) + ($minutes * 60);
    }
}
