<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        // Narrow privileged path: callers only receive the occupied slot count,
        // never rows belonging to other users, so RLS policies stay untouched.
        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION portal_availability_booked_count(
                availability uuid,
                local_date date,
                exclude_session uuid DEFAULT NULL
            ) RETURNS integer
            LANGUAGE sql
            STABLE
            SECURITY DEFINER
            SET search_path = public
            AS $$
                SELECT COUNT(*)::integer
                FROM guidance_sessions
                WHERE availability_id = availability
                  AND scheduled_at::date = local_date
                  AND status IN ('pending', 'approved', 'rescheduled')
                  AND (exclude_session IS NULL OR id <> exclude_session)
            $$;
            SQL);
        DB::statement('REVOKE ALL ON FUNCTION portal_availability_booked_count(uuid, date, uuid) FROM PUBLIC');
        DB::statement('GRANT EXECUTE ON FUNCTION portal_availability_booked_count(uuid, date, uuid) TO PUBLIC');
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP FUNCTION IF EXISTS portal_availability_booked_count(uuid, date, uuid)');
        }
    }
};
