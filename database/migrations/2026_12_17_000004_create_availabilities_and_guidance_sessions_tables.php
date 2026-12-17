<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lecturer_availabilities', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('lecturer_id')->constrained('users')->cascadeOnDelete();
            $table->unsignedTinyInteger('day_of_week');
            $table->time('start_time');
            $table->time('end_time');
            $table->unsignedInteger('max_quota')->default(3);
            $table->string('default_mode', 16)->default('offline');
            $table->string('default_location', 255)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->index(['lecturer_id', 'day_of_week', 'is_active']);
        });

        Schema::create('guidance_sessions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('supervision_id')->constrained('supervisions')->restrictOnDelete();
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->foreignUuid('availability_id')->nullable()->constrained('lecturer_availabilities')->nullOnDelete();
            $table->string('topic', 255);
            $table->text('agenda_notes')->nullable();
            $table->timestampTz('scheduled_at');
            $table->unsignedInteger('duration_minutes')->default(30);
            $table->string('mode', 16);
            $table->string('location_or_url', 500);
            $table->string('status', 32)->default('pending');
            $table->text('status_reason')->nullable();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('decided_at')->nullable();
            $table->string('idempotency_key', 191)->nullable();
            $table->string('idempotency_operation', 64)->default('session_create');
            $table->timestamps();

            $table->index(['supervision_id', 'scheduled_at']);
            $table->index(['status', 'scheduled_at']);
            $table->unique(['created_by', 'idempotency_operation', 'idempotency_key']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE lecturer_availabilities ADD CONSTRAINT lecturer_availabilities_day_check CHECK (day_of_week BETWEEN 1 AND 7)');
            DB::statement('ALTER TABLE lecturer_availabilities ADD CONSTRAINT lecturer_availabilities_time_check CHECK (end_time > start_time)');
            DB::statement('ALTER TABLE lecturer_availabilities ADD CONSTRAINT lecturer_availabilities_quota_check CHECK (max_quota > 0)');
            DB::statement("ALTER TABLE lecturer_availabilities ADD CONSTRAINT lecturer_availabilities_mode_check CHECK (default_mode IN ('online', 'offline'))");
            DB::statement('ALTER TABLE guidance_sessions ADD CONSTRAINT guidance_sessions_duration_check CHECK (duration_minutes BETWEEN 15 AND 180)');
            DB::statement("ALTER TABLE guidance_sessions ADD CONSTRAINT guidance_sessions_mode_check CHECK (mode IN ('online', 'offline'))");
            DB::statement("ALTER TABLE guidance_sessions ADD CONSTRAINT guidance_sessions_status_check CHECK (status IN ('pending', 'approved', 'rejected', 'rescheduled', 'completed', 'cancelled', 'expired', 'no_show'))");

            DB::statement('ALTER TABLE lecturer_availabilities ENABLE ROW LEVEL SECURITY');
            DB::statement('ALTER TABLE lecturer_availabilities FORCE ROW LEVEL SECURITY');
            DB::statement('ALTER TABLE guidance_sessions ENABLE ROW LEVEL SECURITY');
            DB::statement('ALTER TABLE guidance_sessions FORCE ROW LEVEL SECURITY');

            DB::unprepared(<<<'SQL'
                CREATE POLICY lecturer_availabilities_read ON lecturer_availabilities
                FOR SELECT
                USING (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1 FROM users
                        WHERE users.id = lecturer_availabilities.lecturer_id
                          AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                    OR EXISTS (
                        SELECT 1
                        FROM supervisions
                        JOIN users AS students ON students.id = supervisions.student_id
                        WHERE supervisions.lecturer_id = lecturer_availabilities.lecturer_id
                          AND students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          AND supervisions.status = 'active'
                    )
                );

                CREATE POLICY lecturer_availabilities_write ON lecturer_availabilities
                FOR ALL
                USING (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1 FROM users
                        WHERE users.id = lecturer_availabilities.lecturer_id
                          AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
                WITH CHECK (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1 FROM users
                        WHERE users.id = lecturer_availabilities.lecturer_id
                          AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                );
                SQL);

            DB::unprepared(<<<'SQL'
                CREATE POLICY guidance_sessions_read ON guidance_sessions
                FOR SELECT
                USING (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1
                        FROM supervisions
                        JOIN users AS students ON students.id = supervisions.student_id
                        JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                        WHERE supervisions.id = guidance_sessions.supervision_id
                          AND (
                              students.public_uuid::text = current_setting('app.current_user_uuid', true)
                              OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                          )
                    )
                );

                CREATE POLICY guidance_sessions_insert ON guidance_sessions
                FOR INSERT
                WITH CHECK (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1
                        FROM supervisions
                        JOIN users AS students ON students.id = supervisions.student_id
                        WHERE supervisions.id = guidance_sessions.supervision_id
                          AND supervisions.status = 'active'
                          AND students.id = guidance_sessions.created_by
                          AND students.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                );

                CREATE POLICY guidance_sessions_update ON guidance_sessions
                FOR UPDATE
                USING (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1
                        FROM supervisions
                        JOIN users AS students ON students.id = supervisions.student_id
                        JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                        WHERE supervisions.id = guidance_sessions.supervision_id
                          AND (
                              students.public_uuid::text = current_setting('app.current_user_uuid', true)
                              OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                          )
                    )
                )
                WITH CHECK (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1
                        FROM supervisions
                        JOIN users AS students ON students.id = supervisions.student_id
                        JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                        WHERE supervisions.id = guidance_sessions.supervision_id
                          AND (
                              students.public_uuid::text = current_setting('app.current_user_uuid', true)
                              OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                          )
                    )
                );
                SQL);
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP POLICY IF EXISTS guidance_sessions_update ON guidance_sessions');
            DB::statement('DROP POLICY IF EXISTS guidance_sessions_insert ON guidance_sessions');
            DB::statement('DROP POLICY IF EXISTS guidance_sessions_read ON guidance_sessions');
            DB::statement('DROP POLICY IF EXISTS guidance_sessions_portal_isolation ON guidance_sessions');
            DB::statement('DROP POLICY IF EXISTS lecturer_availabilities_write ON lecturer_availabilities');
            DB::statement('DROP POLICY IF EXISTS lecturer_availabilities_read ON lecturer_availabilities');
            DB::statement('DROP POLICY IF EXISTS lecturer_availabilities_portal_isolation ON lecturer_availabilities');
        }

        Schema::dropIfExists('guidance_sessions');
        Schema::dropIfExists('lecturer_availabilities');
    }
};
