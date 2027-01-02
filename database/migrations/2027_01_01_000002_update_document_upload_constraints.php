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

        DB::statement('ALTER TABLE document_versions DROP CONSTRAINT IF EXISTS document_versions_size_check');
        DB::statement('ALTER TABLE document_versions DROP CONSTRAINT IF EXISTS document_versions_mime_check');
        DB::statement('ALTER TABLE document_versions ADD CONSTRAINT document_versions_size_check CHECK (file_size_bytes > 0 AND file_size_bytes <= 26214400)');
        DB::statement("ALTER TABLE document_versions ADD CONSTRAINT document_versions_mime_check CHECK (mime_type IN ('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'))");
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'pgsql') {
            return;
        }

        DB::statement('ALTER TABLE document_versions DROP CONSTRAINT IF EXISTS document_versions_size_check');
        DB::statement('ALTER TABLE document_versions DROP CONSTRAINT IF EXISTS document_versions_mime_check');
        DB::statement('ALTER TABLE document_versions ADD CONSTRAINT document_versions_size_check CHECK (file_size_bytes > 0 AND file_size_bytes <= 15728640)');
        DB::statement("ALTER TABLE document_versions ADD CONSTRAINT document_versions_mime_check CHECK (mime_type = 'application/pdf')");
    }
};
