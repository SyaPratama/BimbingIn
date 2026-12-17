<?php

namespace Tests\Feature\Security;

use App\Models\GuidanceSession;
use App\Models\LecturerAvailability;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Native PostgreSQL RLS proof. SQLite runs skip this test; run the suite with
 * DB_CONNECTION=pgsql and a non-superuser, non-BYPASSRLS application role.
 */
class PostgresRlsTest extends TestCase
{
    use RefreshDatabase;

    public function test_raw_queries_are_isolated_across_student_and_lecturer_boundaries(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            $this->markTestSkipped('Native RLS is only enforced on PostgreSQL.');
        }

        $role = DB::selectOne('SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname = current_user');

        $this->assertNotNull($role);
        $this->assertFalse((bool) $role->rolsuper, 'RLS proof requires a non-superuser connection.');
        $this->assertFalse((bool) $role->rolbypassrls, 'RLS proof requires a connection without BYPASSRLS.');

        [$studentA, $studentB, $lecturerA, $lecturerB, $supervisionA, $supervisionB] = $this->seedPortalData();

        $this->assertSame([$supervisionA->getKey()], $this->visibleSupervisionIds($studentA, 'mahasiswa'));
        $this->assertSame([$supervisionA->getKey()], $this->visibleSupervisionIds($lecturerA, 'dosen'));
        $this->assertSame([$supervisionB->getKey()], $this->visibleSupervisionIds($studentB, 'mahasiswa'));
        $this->assertSame([$supervisionB->getKey()], $this->visibleSupervisionIds($lecturerB, 'dosen'));

        $blocked = false;

        try {
            DB::transaction(function () use ($studentA, $supervisionB): void {
                $this->setRlsContext($studentA, 'mahasiswa');
                $foreign = Supervision::query()->withoutGlobalScopes()->whereKey($supervisionB->getKey())->firstOrFail();
                $foreign->forceFill(['academic_period' => '2099/2100'])->save();
            });
        } catch (\Throwable) {
            $blocked = true;
        }

        $this->assertTrue($blocked, 'RLS must block cross-student supervision writes.');
    }

    public function test_occupancy_counter_reveals_only_aggregate_counts_to_students(): void
    {
        if (DB::connection()->getDriverName() !== 'pgsql') {
            $this->markTestSkipped('Native RLS is only enforced on PostgreSQL.');
        }

        [$studentA, $studentB, , $lecturerB, , $supervisionB] = $this->seedPortalData();
        $date = Carbon::parse('2026-12-21 10:00:00', 'Asia/Jakarta');
        $availability = LecturerAvailability::factory()->create([
            'lecturer_id' => $lecturerB->getKey(),
            'day_of_week' => $date->dayOfWeekIso,
            'start_time' => '09:00:00',
            'end_time' => '12:00:00',
            'max_quota' => 3,
        ]);
        GuidanceSession::factory()->create([
            'supervision_id' => $supervisionB->getKey(),
            'created_by' => $studentB->getKey(),
            'availability_id' => $availability->getKey(),
            'scheduled_at' => $date,
        ]);

        $booked = DB::transaction(function () use ($studentA, $availability, $date): int {
            $this->setRlsContext($studentA, 'mahasiswa');
            $this->assertSame(0, GuidanceSession::query()->count(), 'Other students sessions must stay hidden.');

            return (int) (DB::table('availability_occupancy')
                ->where('availability_id', $availability->getKey())
                ->where('local_date', $date->toDateString())
                ->value('booked_count') ?? 0);
        });

        $this->assertSame(1, $booked);
    }

    /** @return array{User, User, User, User, Supervision, Supervision} */
    private function seedPortalData(): array
    {
        return DB::transaction(function (): array {
            DB::statement('SELECT set_config(?, ?, true)', ['app.current_user_role', 'admin']);

            $studentA = User::factory()->mahasiswa()->create();
            $studentB = User::factory()->mahasiswa()->create();
            $lecturerA = User::factory()->dosen()->create();
            $lecturerB = User::factory()->dosen()->create();
            $supervisionA = Supervision::factory()->create(['student_id' => $studentA->getKey(), 'lecturer_id' => $lecturerA->getKey()]);
            $supervisionB = Supervision::factory()->create(['student_id' => $studentB->getKey(), 'lecturer_id' => $lecturerB->getKey()]);

            return [$studentA, $studentB, $lecturerA, $lecturerB, $supervisionA, $supervisionB];
        });
    }

    /** @return list<string> */
    private function visibleSupervisionIds(User $actor, string $role): array
    {
        return DB::transaction(function () use ($actor, $role): array {
            $this->setRlsContext($actor, $role);

            return array_values(array_map(
                static fn (object $row): string => (string) $row->id,
                DB::table('supervisions')->orderBy('id')->get()->all(),
            ));
        });
    }

    private function setRlsContext(User $actor, string $role): void
    {
        DB::statement('SELECT set_config(?, ?, true)', ['app.current_user_uuid', (string) $actor->public_uuid]);
        DB::statement('SELECT set_config(?, ?, true)', ['app.current_user_role', $role]);
    }
}
