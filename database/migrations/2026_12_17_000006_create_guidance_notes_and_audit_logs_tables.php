<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guidance_notes', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('session_id')->unique()->constrained('guidance_sessions')->restrictOnDelete();
            $table->foreignUuid('supervision_id')->constrained('supervisions')->restrictOnDelete();
            $table->text('discussion_summary');
            $table->text('next_action_plan');
            $table->text('lecturer_feedback')->nullable();
            $table->string('verification_status', 32)->default('draft');
            $table->timestampTz('submitted_at')->nullable();
            $table->timestampTz('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['supervision_id', 'verification_status']);
        });

        Schema::create('audit_logs', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('auditable_type', 120);
            $table->uuid('auditable_id');
            $table->string('action', 80);
            $table->json('old_values')->nullable();
            $table->json('new_values')->nullable();
            $table->ipAddress('ip_address')->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['auditable_type', 'auditable_id', 'created_at']);
        });

        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement("ALTER TABLE guidance_notes ADD CONSTRAINT guidance_notes_status_check CHECK (verification_status IN ('draft', 'submitted', 'verified', 'revision_needed'))");
        DB::statement("ALTER TABLE guidance_notes ADD CONSTRAINT guidance_notes_verified_metadata_check CHECK ((verification_status = 'verified' AND verified_at IS NOT NULL AND verified_by IS NOT NULL) OR verification_status <> 'verified')");
        DB::statement("ALTER TABLE guidance_notes ADD CONSTRAINT guidance_notes_submitted_metadata_check CHECK ((verification_status IN ('submitted', 'verified', 'revision_needed') AND submitted_at IS NOT NULL) OR verification_status = 'draft')");

        DB::statement('ALTER TABLE guidance_notes ENABLE ROW LEVEL SECURITY');
        DB::statement('ALTER TABLE guidance_notes FORCE ROW LEVEL SECURITY');
        DB::unprepared(<<<'SQL'
            CREATE POLICY guidance_notes_read ON guidance_notes
            FOR SELECT
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM supervisions
                    JOIN users AS students ON students.id = supervisions.student_id
                    JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                    WHERE supervisions.id = guidance_notes.supervision_id
                      AND (
                          students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                      )
                )
            );

            CREATE POLICY guidance_notes_insert ON guidance_notes
            FOR INSERT
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM supervisions
                    JOIN users AS students ON students.id = supervisions.student_id
                    JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                    WHERE supervisions.id = guidance_notes.supervision_id
                      AND (
                          students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                      )
                )
            );

            CREATE POLICY guidance_notes_update ON guidance_notes
            FOR UPDATE
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM supervisions
                    JOIN users AS students ON students.id = supervisions.student_id
                    JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                    WHERE supervisions.id = guidance_notes.supervision_id
                      AND (
                          students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                      )
                )
            )
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1 FROM supervisions
                    JOIN users AS students ON students.id = supervisions.student_id
                    JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                    WHERE supervisions.id = guidance_notes.supervision_id
                      AND (
                          students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                      )
                )
            );
            SQL);

        DB::statement('ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY');
        DB::statement('ALTER TABLE audit_logs FORCE ROW LEVEL SECURITY');
        DB::unprepared(<<<'SQL'
            CREATE POLICY audit_logs_read ON audit_logs
            FOR SELECT
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR actor_id IS NULL
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id = audit_logs.actor_id
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
            );

            CREATE POLICY audit_logs_insert ON audit_logs
            FOR INSERT
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR actor_id IS NULL
                OR EXISTS (
                    SELECT 1 FROM users
                    WHERE users.id = audit_logs.actor_id
                      AND users.public_uuid::text = current_setting('app.current_user_uuid', true)
                )
            );
            SQL);

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION prevent_audit_log_mutation() RETURNS trigger
            LANGUAGE plpgsql AS $$
            BEGIN
                RAISE EXCEPTION 'audit_logs are append-only';
            END;
            $$;
            SQL);
        DB::unprepared(<<<'SQL'
            CREATE TRIGGER audit_logs_append_only
            BEFORE UPDATE OR DELETE ON audit_logs
            FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
            SQL);
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP TRIGGER IF EXISTS audit_logs_append_only ON audit_logs');
            DB::statement('DROP FUNCTION IF EXISTS prevent_audit_log_mutation()');
            DB::statement('DROP POLICY IF EXISTS audit_logs_insert ON audit_logs');
            DB::statement('DROP POLICY IF EXISTS audit_logs_read ON audit_logs');
            DB::statement('DROP POLICY IF EXISTS guidance_notes_update ON guidance_notes');
            DB::statement('DROP POLICY IF EXISTS guidance_notes_insert ON guidance_notes');
            DB::statement('DROP POLICY IF EXISTS guidance_notes_write ON guidance_notes');
            DB::statement('DROP POLICY IF EXISTS guidance_notes_read ON guidance_notes');
        }

        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('guidance_notes');
    }
};
