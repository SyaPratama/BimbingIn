<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->text('expertise')->nullable();
            $table->unsignedInteger('supervision_quota')->default(8);
            $table->unsignedInteger('minimum_sessions')->default(8);
        });

        Schema::table('supervisions', function (Blueprint $table): void {
            $table->string('guidance_type', 32)->default('skripsi');
            $table->unsignedTinyInteger('active_assignment')->nullable();
            $table->unsignedInteger('minimum_sessions')->default(8);
        });
        DB::table('supervisions')->where('status', 'active')->update(['active_assignment' => 1]);

        $driver = DB::getDriverName();
        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement('DROP INDEX IF EXISTS supervisions_active_role_unique');
        }

        Schema::table('supervisions', function (Blueprint $table): void {
            $table->unique(
                ['student_id', 'guidance_type', 'role_type', 'active_assignment'],
                'supervisions_active_assignment_unique',
            );
        });

        if ($driver === 'pgsql') {
            DB::statement("ALTER TABLE supervisions ADD CONSTRAINT supervisions_guidance_type_check CHECK (guidance_type IN ('akademik', 'skripsi', 'kerja_praktik', 'mbkm'))");
            DB::statement('ALTER TABLE supervisions ADD CONSTRAINT supervisions_minimum_sessions_check CHECK (minimum_sessions BETWEEN 1 AND 100)');
            DB::statement('ALTER TABLE users ADD CONSTRAINT users_supervision_quota_check CHECK (supervision_quota BETWEEN 1 AND 10000)');
            DB::statement('ALTER TABLE users ADD CONSTRAINT users_minimum_sessions_check CHECK (minimum_sessions BETWEEN 1 AND 100)');
            DB::statement('ALTER TABLE supervisions DROP CONSTRAINT IF EXISTS supervisions_role_type_check');
            DB::statement("ALTER TABLE supervisions ADD CONSTRAINT supervisions_role_type_check CHECK (role_type IN ('pembimbing_1', 'pembimbing_2', 'pa'))");
        }

        Schema::create('supervision_applications', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('student_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('lecturer_id')->constrained('users')->restrictOnDelete();
            $table->string('guidance_type', 32);
            $table->string('role_type', 32);
            $table->text('thesis_title')->nullable();
            $table->text('reason')->nullable();
            $table->string('status', 32)->default('submitted');
            $table->unsignedTinyInteger('active_slot')->nullable()->default(1);
            $table->foreignUuid('supervision_id')->nullable()->constrained('supervisions')->restrictOnDelete();
            $table->text('decision_reason')->nullable();
            $table->timestampTz('submitted_at');
            $table->timestampTz('decided_at')->nullable();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestampTz('ended_at')->nullable();
            $table->foreignId('ended_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(
                ['student_id', 'guidance_type', 'role_type', 'active_slot'],
                'supervision_applications_open_slot_unique',
            );
            $table->index(['lecturer_id', 'status', 'submitted_at']);
            $table->index(['student_id', 'status', 'submitted_at']);
        });

        if ($driver !== 'pgsql') {
            return;
        }

        DB::statement("ALTER TABLE supervision_applications ADD CONSTRAINT supervision_applications_role_check CHECK (role_type IN ('pembimbing_1', 'pembimbing_2', 'pa'))");
        DB::statement("ALTER TABLE supervision_applications ADD CONSTRAINT supervision_applications_guidance_type_check CHECK (guidance_type IN ('akademik', 'skripsi', 'kerja_praktik', 'mbkm'))");
        DB::statement("ALTER TABLE supervision_applications ADD CONSTRAINT supervision_applications_status_check CHECK (status IN ('submitted', 'accepted', 'rejected', 'cancelled', 'terminated'))");
        DB::statement('ALTER TABLE supervision_applications ADD CONSTRAINT supervision_applications_slot_check CHECK (active_slot IS NULL OR active_slot = 1)');

        DB::statement('ALTER TABLE supervision_applications ENABLE ROW LEVEL SECURITY');
        DB::statement('ALTER TABLE supervision_applications FORCE ROW LEVEL SECURITY');
        DB::unprepared(<<<'SQL'
            CREATE POLICY supervision_applications_read ON supervision_applications
            FOR SELECT
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id IN (supervision_applications.student_id, supervision_applications.lecturer_id)
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
            );

            CREATE POLICY supervision_applications_insert ON supervision_applications
            FOR INSERT
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR (
                    current_setting('app.current_user_role', true) = 'mahasiswa'
                    AND EXISTS (
                        SELECT 1 FROM users AS students, users AS lecturers
                        WHERE students.id = supervision_applications.student_id
                          AND lecturers.id = supervision_applications.lecturer_id
                          AND students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          AND students.portal_role = 'mahasiswa'
                          AND lecturers.portal_role = 'dosen'
                          AND students.is_active = true
                          AND lecturers.is_active = true
                    )
                )
            );

            CREATE POLICY supervision_applications_update ON supervision_applications
            FOR UPDATE
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id IN (supervision_applications.student_id, supervision_applications.lecturer_id)
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
            )
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id IN (supervision_applications.student_id, supervision_applications.lecturer_id)
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
            );
            SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP POLICY IF EXISTS supervision_applications_update ON supervision_applications');
            DB::statement('DROP POLICY IF EXISTS supervision_applications_insert ON supervision_applications');
            DB::statement('DROP POLICY IF EXISTS supervision_applications_read ON supervision_applications');
        }

        Schema::dropIfExists('supervision_applications');

        $driver = DB::getDriverName();
        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE supervisions DROP CONSTRAINT IF EXISTS supervisions_role_type_check');
            DB::statement('ALTER TABLE supervisions DROP CONSTRAINT IF EXISTS supervisions_guidance_type_check');
            DB::statement('ALTER TABLE supervisions DROP CONSTRAINT IF EXISTS supervisions_minimum_sessions_check');
            DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_supervision_quota_check');
            DB::statement('ALTER TABLE users DROP CONSTRAINT IF EXISTS users_minimum_sessions_check');
        }

        Schema::table('supervisions', function (Blueprint $table): void {
            $table->dropUnique('supervisions_active_assignment_unique');
            $table->dropColumn(['guidance_type', 'active_assignment', 'minimum_sessions']);
        });

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement(
                'CREATE UNIQUE INDEX supervisions_active_role_unique '
                ."ON supervisions (student_id, role_type) WHERE status = 'active'",
            );
        }

        if ($driver === 'pgsql') {
            DB::statement("ALTER TABLE supervisions ADD CONSTRAINT supervisions_role_type_check CHECK (role_type IN ('pembimbing_1', 'pembimbing_2'))");
        }

        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn(['expertise', 'supervision_quota', 'minimum_sessions']);
        });
    }
};
