<?php

namespace Database\Factories;

use App\Models\DocumentVersion;
use App\Models\GuidanceDocument;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<DocumentVersion> */
class DocumentVersionFactory extends Factory
{
    protected $model = DocumentVersion::class;

    /** @return array<string, mixed> */
    public function definition(): array
    {
        return [
            'document_id' => GuidanceDocument::factory(),
            'uploaded_by' => User::factory()->mahasiswa(),
            'version_number' => 1,
            'storage_disk' => 'private',
            'file_path' => 'documents/'.fake()->uuid().'.pdf',
            'original_filename' => fake()->word().'.pdf',
            'mime_type' => 'application/pdf',
            'file_size_bytes' => fake()->numberBetween(1024, 1024 * 1024),
            'sha256_hash' => hash('sha256', fake()->uuid()),
            'uploader_note' => null,
            'reviewer_note' => null,
            'annotated_file_path' => null,
        ];
    }
}
