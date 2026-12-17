<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('availability_occupancy', function (Blueprint $table): void {
            $table->foreignUuid('availability_id')->constrained('lecturer_availabilities')->cascadeOnDelete();
            $table->date('local_date');
            $table->unsignedInteger('booked_count')->default(0);
            $table->timestamps();

            $table->primary(['availability_id', 'local_date']);
        });

        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        // The occupancy table holds only aggregate, non-personal counts and
        // deliberately has no RLS: the trigger writes it as the migration role
        // owner, and readers only ever see "how many slots are taken".
        DB::statement('DROP FUNCTION IF EXISTS portal_availability_booked_count(uuid, date, uuid)');

        DB::unprepared(<<<'SQL'
            INSERT INTO availability_occupancy (availability_id, local_date, booked_count, created_at, updated_at)
            SELECT availability_id,
                   scheduled_at::date,
                   COUNT(*),
                   now(),
                   now()
            FROM guidance_sessions
            WHERE availability_id IS NOT NULL
              AND status IN ('pending', 'approved', 'rescheduled')
            GROUP BY availability_id, scheduled_at::date
            SQL);

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION portal_sync_availability_occupancy() RETURNS trigger
            LANGUAGE plpgsql
            SECURITY DEFINER
            SET search_path = public
            AS $function$
            BEGIN
                IF TG_OP IN ('UPDATE', 'DELETE') AND OLD.availability_id IS NOT NULL
                   AND OLD.status IN ('pending', 'approved', 'rescheduled') THEN
                    UPDATE availability_occupancy
                    SET booked_count = GREATEST(booked_count - 1, 0), updated_at = now()
                    WHERE availability_id = OLD.availability_id
                      AND local_date = OLD.scheduled_at::date;
                END IF;

                IF TG_OP IN ('INSERT', 'UPDATE') AND NEW.availability_id IS NOT NULL
                   AND NEW.status IN ('pending', 'approved', 'rescheduled') THEN
                    INSERT INTO availability_occupancy (availability_id, local_date, booked_count, created_at, updated_at)
                    VALUES (NEW.availability_id, NEW.scheduled_at::date, 1, now(), now())
                    ON CONFLICT (availability_id, local_date)
                    DO UPDATE SET booked_count = availability_occupancy.booked_count + 1, updated_at = now();
                END IF;

                RETURN NULL;
            END;
            $function$
            SQL);

        DB::statement('CREATE TRIGGER guidance_sessions_occupancy AFTER INSERT OR UPDATE OR DELETE ON guidance_sessions FOR EACH ROW EXECUTE FUNCTION portal_sync_availability_occupancy()');
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP TRIGGER IF EXISTS guidance_sessions_occupancy ON guidance_sessions');
            DB::statement('DROP FUNCTION IF EXISTS portal_sync_availability_occupancy()');
        }

        Schema::dropIfExists('availability_occupancy');
    }
};
