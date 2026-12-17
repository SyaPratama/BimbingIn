<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('supervisions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('student_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('lecturer_id')->constrained('users')->restrictOnDelete();
            $table->string('role_type', 32);
            $table->text('thesis_title');
            $table->string('status', 32)->default('active');
            $table->string('academic_period', 32);
            $table->timestamps();

            $table->index(['student_id', 'status']);
            $table->index(['lecturer_id', 'status']);
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE supervisions ADD CONSTRAINT supervisions_distinct_users CHECK (student_id <> lecturer_id)');
            DB::statement("ALTER TABLE supervisions ADD CONSTRAINT supervisions_role_type_check CHECK (role_type IN ('pembimbing_1', 'pembimbing_2'))");
            DB::statement("ALTER TABLE supervisions ADD CONSTRAINT supervisions_status_check CHECK (status IN ('active', 'completed', 'terminated'))");
        }

        Schema::create('user_devices', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('device_name', 120)->nullable();
            $table->text('token')->unique();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'revoked_at']);
        });

        $driver = DB::getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement(
                "CREATE UNIQUE INDEX supervisions_active_role_unique\n"
                .'ON supervisions (student_id, role_type) '
                ."WHERE status = 'active'"
            );
        }

        if ($driver === 'pgsql') {
            DB::statement('ALTER TABLE supervisions ENABLE ROW LEVEL SECURITY');
            DB::statement('ALTER TABLE supervisions FORCE ROW LEVEL SECURITY');
            DB::statement('ALTER TABLE user_devices ENABLE ROW LEVEL SECURITY');
            DB::statement('ALTER TABLE user_devices FORCE ROW LEVEL SECURITY');

            DB::unprepared(<<<'SQL'
                CREATE POLICY supervisions_portal_isolation ON supervisions
                USING (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1
                        FROM users
                        WHERE users.id IN (supervisions.student_id, supervisions.lecturer_id)
                          AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
                WITH CHECK (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1
                        FROM users
                        WHERE users.id IN (supervisions.student_id, supervisions.lecturer_id)
                          AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
                SQL);

            DB::unprepared(<<<'SQL'
                CREATE POLICY user_devices_portal_isolation ON user_devices
                USING (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1
                        FROM users
                        WHERE users.id = user_devices.user_id
                          AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
                WITH CHECK (
                    current_setting('app.current_user_role', true) = 'admin'
                    OR EXISTS (
                        SELECT 1
                        FROM users
                        WHERE users.id = user_devices.user_id
                          AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
                SQL);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'pgsql') {
            DB::statement('DROP POLICY IF EXISTS user_devices_portal_isolation ON user_devices');
            DB::statement('DROP POLICY IF EXISTS supervisions_portal_isolation ON supervisions');
        }

        Schema::dropIfExists('user_devices');
        Schema::dropIfExists('supervisions');
    }
};
