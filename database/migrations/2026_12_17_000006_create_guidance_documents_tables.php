<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guidance_documents', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('supervision_id')->constrained('supervisions')->restrictOnDelete();
            $table->string('title', 255);
            $table->string('stage', 32);
            $table->unsignedInteger('latest_version_number')->default(1);
            $table->string('review_status', 32)->default('submitted');
            $table->timestamps();

            $table->unique(['supervision_id', 'stage']);
            $table->index(['supervision_id', 'stage']);
            $table->index(['review_status', 'updated_at']);
        });

        Schema::create('document_versions', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->foreignUuid('document_id')->constrained('guidance_documents')->restrictOnDelete();
            $table->foreignId('uploaded_by')->constrained('users')->restrictOnDelete();
            $table->unsignedInteger('version_number');
            $table->string('storage_disk', 32)->default('private');
            $table->string('file_path', 500);
            $table->string('original_filename', 255);
            $table->string('mime_type', 100);
            $table->unsignedBigInteger('file_size_bytes');
            $table->char('sha256_hash', 64);
            $table->text('uploader_note')->nullable();
            $table->text('reviewer_note')->nullable();
            $table->string('annotated_file_path', 500)->nullable();
            $table->timestamps();

            $table->unique(['document_id', 'version_number']);
            $table->index(['document_id', 'created_at']);
            $table->index(['uploaded_by', 'created_at']);
        });

        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement("ALTER TABLE guidance_documents ADD CONSTRAINT guidance_documents_stage_check CHECK (stage IN ('proposal', 'bab_1', 'bab_2', 'bab_3', 'bab_4', 'bab_5', 'full_draft', 'revisi_sidang'))");
        DB::statement('ALTER TABLE guidance_documents ADD CONSTRAINT guidance_documents_version_check CHECK (latest_version_number >= 1)');
        DB::statement("ALTER TABLE guidance_documents ADD CONSTRAINT guidance_documents_review_status_check CHECK (review_status IN ('submitted', 'under_review', 'revision_needed', 'approved'))");
        DB::statement('ALTER TABLE document_versions ADD CONSTRAINT document_versions_version_check CHECK (version_number >= 1)');
        DB::statement('ALTER TABLE document_versions ADD CONSTRAINT document_versions_size_check CHECK (file_size_bytes > 0 AND file_size_bytes <= 15728640)');
        DB::statement("ALTER TABLE document_versions ADD CONSTRAINT document_versions_mime_check CHECK (mime_type = 'application/pdf')");
        DB::statement("ALTER TABLE document_versions ADD CONSTRAINT document_versions_sha256_check CHECK (sha256_hash ~ '^[0-9a-f]{64}$')");

        DB::statement('ALTER TABLE guidance_documents ENABLE ROW LEVEL SECURITY');
        DB::statement('ALTER TABLE guidance_documents FORCE ROW LEVEL SECURITY');
        DB::statement('ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY');
        DB::statement('ALTER TABLE document_versions FORCE ROW LEVEL SECURITY');

        DB::unprepared(<<<'SQL'
            CREATE POLICY guidance_documents_read ON guidance_documents
            FOR SELECT
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1
                    FROM supervisions
                    JOIN users AS students ON students.id = supervisions.student_id
                    JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                    WHERE supervisions.id = guidance_documents.supervision_id
                      AND (
                          students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                      )
                )
            )
            SQL);

        DB::unprepared(<<<'SQL'
            CREATE POLICY guidance_documents_insert ON guidance_documents
            FOR INSERT
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR (
                    current_setting('app.current_user_role', true) = 'mahasiswa'
                    AND EXISTS (
                        SELECT 1
                        FROM supervisions
                        JOIN users AS students ON students.id = supervisions.student_id
                        WHERE supervisions.id = guidance_documents.supervision_id
                          AND supervisions.status = 'active'
                          AND students.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
            )
            SQL);

        DB::unprepared(<<<'SQL'
            CREATE POLICY guidance_documents_update ON guidance_documents
            FOR UPDATE
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1
                    FROM supervisions
                    JOIN users AS students ON students.id = supervisions.student_id
                    JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                    WHERE supervisions.id = guidance_documents.supervision_id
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
                    WHERE supervisions.id = guidance_documents.supervision_id
                      AND (
                          students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                      )
                )
            )
            SQL);

        DB::unprepared(<<<'SQL'
            CREATE POLICY document_versions_read ON document_versions
            FOR SELECT
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR EXISTS (
                    SELECT 1
                    FROM guidance_documents
                    JOIN supervisions ON supervisions.id = guidance_documents.supervision_id
                    JOIN users AS students ON students.id = supervisions.student_id
                    JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                    WHERE guidance_documents.id = document_versions.document_id
                      AND (
                          students.public_uuid::text = current_setting('app.current_user_uuid', true)
                          OR lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                      )
                )
            )
            SQL);

        DB::unprepared(<<<'SQL'
            CREATE POLICY document_versions_insert ON document_versions
            FOR INSERT
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR (
                    current_setting('app.current_user_role', true) = 'mahasiswa'
                    AND EXISTS (
                        SELECT 1
                        FROM guidance_documents
                        JOIN supervisions ON supervisions.id = guidance_documents.supervision_id
                        JOIN users AS students ON students.id = supervisions.student_id
                        WHERE guidance_documents.id = document_versions.document_id
                          AND supervisions.status = 'active'
                          AND document_versions.uploaded_by = students.id
                          AND students.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
            )
            SQL);

        DB::unprepared(<<<'SQL'
            CREATE POLICY document_versions_review_update ON document_versions
            FOR UPDATE
            USING (
                current_setting('app.current_user_role', true) = 'admin'
                OR (
                    current_setting('app.current_user_role', true) = 'dosen'
                    AND EXISTS (
                        SELECT 1
                        FROM guidance_documents
                        JOIN supervisions ON supervisions.id = guidance_documents.supervision_id
                        JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                        WHERE guidance_documents.id = document_versions.document_id
                          AND lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
            )
            WITH CHECK (
                current_setting('app.current_user_role', true) = 'admin'
                OR (
                    current_setting('app.current_user_role', true) = 'dosen'
                    AND EXISTS (
                        SELECT 1
                        FROM guidance_documents
                        JOIN supervisions ON supervisions.id = guidance_documents.supervision_id
                        JOIN users AS lecturers ON lecturers.id = supervisions.lecturer_id
                        WHERE guidance_documents.id = document_versions.document_id
                          AND lecturers.public_uuid::text = current_setting('app.current_user_uuid', true)
                    )
                )
            )
            SQL);

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION portal_guard_guidance_document_update() RETURNS trigger
            LANGUAGE plpgsql
            AS $function$
            BEGIN
                IF current_setting('app.current_user_role', true) = 'mahasiswa' THEN
                    IF OLD.review_status = 'approved' OR NEW.review_status = 'approved' THEN
                        RAISE EXCEPTION 'approved guidance documents cannot be changed by students';
                    END IF;

                    IF NEW.review_status <> OLD.review_status
                       AND NOT (OLD.review_status = 'revision_needed' AND NEW.review_status = 'submitted') THEN
                        RAISE EXCEPTION 'students may only reopen a revision-needed document by submitting a new version';
                    END IF;
                END IF;

                IF NEW.latest_version_number < OLD.latest_version_number
                   OR NEW.latest_version_number > OLD.latest_version_number + 1 THEN
                    RAISE EXCEPTION 'guidance document versions must increase sequentially';
                END IF;

                RETURN NEW;
            END;
            $function$
            SQL);
        DB::statement('CREATE TRIGGER guidance_documents_update_guard BEFORE UPDATE ON guidance_documents FOR EACH ROW EXECUTE FUNCTION portal_guard_guidance_document_update()');

        DB::unprepared(<<<'SQL'
            CREATE OR REPLACE FUNCTION portal_guard_document_version_update() RETURNS trigger
            LANGUAGE plpgsql
            AS $function$
            BEGIN
                IF NEW.document_id <> OLD.document_id
                   OR NEW.uploaded_by <> OLD.uploaded_by
                   OR NEW.version_number <> OLD.version_number
                   OR NEW.storage_disk <> OLD.storage_disk
                   OR NEW.file_path <> OLD.file_path
                   OR NEW.original_filename <> OLD.original_filename
                   OR NEW.mime_type <> OLD.mime_type
                   OR NEW.file_size_bytes <> OLD.file_size_bytes
                   OR NEW.sha256_hash <> OLD.sha256_hash
                   OR (current_setting('app.current_user_role', true) = 'mahasiswa'
                       AND (NEW.reviewer_note IS DISTINCT FROM OLD.reviewer_note
                            OR NEW.annotated_file_path IS DISTINCT FROM OLD.annotated_file_path)) THEN
                    RAISE EXCEPTION 'document versions are append-only';
                END IF;

                RETURN NEW;
            END;
            $function$
            SQL);
        DB::statement('CREATE TRIGGER document_versions_update_guard BEFORE UPDATE ON document_versions FOR EACH ROW EXECUTE FUNCTION portal_guard_document_version_update()');
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'pgsql') {
            DB::statement('DROP TRIGGER IF EXISTS document_versions_update_guard ON document_versions');
            DB::statement('DROP FUNCTION IF EXISTS portal_guard_document_version_update()');
            DB::statement('DROP TRIGGER IF EXISTS guidance_documents_update_guard ON guidance_documents');
            DB::statement('DROP FUNCTION IF EXISTS portal_guard_guidance_document_update()');
            DB::statement('DROP POLICY IF EXISTS document_versions_review_update ON document_versions');
            DB::statement('DROP POLICY IF EXISTS document_versions_insert ON document_versions');
            DB::statement('DROP POLICY IF EXISTS document_versions_read ON document_versions');
            DB::statement('DROP POLICY IF EXISTS guidance_documents_update ON guidance_documents');
            DB::statement('DROP POLICY IF EXISTS guidance_documents_insert ON guidance_documents');
            DB::statement('DROP POLICY IF EXISTS guidance_documents_read ON guidance_documents');
        }

        Schema::dropIfExists('document_versions');
        Schema::dropIfExists('guidance_documents');
    }
};
