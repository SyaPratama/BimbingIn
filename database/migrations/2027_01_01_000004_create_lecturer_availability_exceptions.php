<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lecturer_availability_exceptions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignId('lecturer_id')->constrained('users')->restrictOnDelete();
            $table->date('exception_date');
            $table->string('reason', 500)->nullable();
            $table->timestamps();
            $table->unique(['lecturer_id', 'exception_date']);
        });

        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement('ALTER TABLE lecturer_availability_exceptions ENABLE ROW LEVEL SECURITY');
        DB::statement('ALTER TABLE lecturer_availability_exceptions FORCE ROW LEVEL SECURITY');
        DB::unprepared(<<<'SQL'
            CREATE POLICY lecturer_availability_exceptions_read ON lecturer_availability_exceptions
            FOR SELECT
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id = lecturer_availability_exceptions.lecturer_id
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
                OR EXISTS (
                    SELECT 1
                    FROM supervisions
                    JOIN users AS students ON students.id = supervisions.student_id
                    WHERE supervisions.lecturer_id = lecturer_availability_exceptions.lecturer_id
                      AND supervisions.status = 'active'
                      AND students.public_uuid::text = current_setting('app.current_user_uuid', true)
                      AND current_setting('app.current_user_role', true) = 'mahasiswa'
                )
            );

            CREATE POLICY lecturer_availability_exceptions_insert ON lecturer_availability_exceptions
            FOR INSERT
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR (
                    current_setting('app.current_user_role', true) = 'dosen'
                    AND EXISTS (
                        SELECT 1 FROM users
                        WHERE users.id = lecturer_availability_exceptions.lecturer_id
                          AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                          AND users.is_active = true
                    )
                )
            );

            CREATE POLICY lecturer_availability_exceptions_update ON lecturer_availability_exceptions
            FOR UPDATE
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id = lecturer_availability_exceptions.lecturer_id
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
            )
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id = lecturer_availability_exceptions.lecturer_id
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
            );

            CREATE POLICY lecturer_availability_exceptions_delete ON lecturer_availability_exceptions
            FOR DELETE
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id = lecturer_availability_exceptions.lecturer_id
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
            );
            SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP POLICY IF EXISTS lecturer_availability_exceptions_delete ON lecturer_availability_exceptions');
            DB::statement('DROP POLICY IF EXISTS lecturer_availability_exceptions_update ON lecturer_availability_exceptions');
            DB::statement('DROP POLICY IF EXISTS lecturer_availability_exceptions_insert ON lecturer_availability_exceptions');
            DB::statement('DROP POLICY IF EXISTS lecturer_availability_exceptions_read ON lecturer_availability_exceptions');
        }

        Schema::dropIfExists('lecturer_availability_exceptions');
    }
};
