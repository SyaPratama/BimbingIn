<?php

namespace Tests\Feature\Api;

use App\Enums\DocumentReviewStatus;
use App\Enums\DocumentStage;
use App\Models\DocumentVersion;
use App\Models\GuidanceDocument;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DocumentsApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('private');
    }

    public function test_student_can_upload_list_and_read_own_document(): void
    {
        [$student, $supervision] = $this->context();
        $token = $this->token($student);

        $upload = $this->withToken($token)->post('/api/v1/student/documents', [
            'supervision_id' => $supervision->getKey(),
            'stage' => DocumentStage::Bab1->value,
            'title' => 'BAB I',
            'file' => $this->pdf(),
        ]);

        $upload->assertCreated()
            ->assertJsonPath('data.stage', 'bab_1')
            ->assertJsonPath('data.review_status', 'submitted')
            ->assertJsonPath('data.versions.0.version_number', 1);

        $this->withToken($token)
            ->getJson('/api/v1/student/documents')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $documentId = $upload->json('data.id');
        $this->withToken($token)
            ->getJson('/api/v1/documents/'.$documentId)
            ->assertOk()
            ->assertJsonPath('data.id', $documentId);
    }

    public function test_document_detail_is_hidden_from_other_students(): void
    {
        [$student, $supervision] = $this->context();
        [$otherStudent] = $this->context();
        $document = GuidanceDocument::factory()->create(['supervision_id' => $supervision->getKey()]);

        $this->withToken($this->token($otherStudent))
            ->getJson('/api/v1/documents/'.$document->getKey())
            ->assertNotFound()
            ->assertJsonPath('data.error_code', 'DOCUMENT_ACCESS_DENIED');
    }

    public function test_lecturer_can_review_and_student_can_read_signed_url(): void
    {
        [$student, $supervision, $lecturer] = $this->context();
        $document = GuidanceDocument::factory()->create(['supervision_id' => $supervision->getKey()]);
        $version = DocumentVersion::factory()->create([
            'document_id' => $document->getKey(),
            'uploaded_by' => $student->getKey(),
            'version_number' => 1,
        ]);
        Storage::disk('private')->put($version->file_path, $this->pdfContent());

        $this->withToken($this->token($lecturer))
            ->postJson('/api/v1/lecturer/documents/'.$document->getKey().'/review', [
                'decision' => DocumentReviewStatus::RevisionNeeded->value,
                'reviewer_note' => 'Add the missing method.',
            ])
            ->assertOk()
            ->assertJsonPath('data.review_status', 'revision_needed');

        $this->withToken($this->token($student))
            ->getJson('/api/v1/documents/versions/'.$version->getKey().'/url')
            ->assertOk()
            ->assertJsonPath('data.expires_in_minutes', 10)
            ->assertJsonPath('data.url', fn (string $url): bool => str_contains($url, $version->file_path));

        $this->withToken($this->token($student))
            ->get('/api/v1/documents/versions/'.$version->getKey().'/download')
            ->assertOk()
            ->assertDownload($version->original_filename);

        $annotatedPath = 'guidance-documents/'.$supervision->getKey().'/annotations/1-annotated.pdf';
        Storage::disk('private')->put($annotatedPath, $this->pdfContent());
        $version->forceFill(['annotated_file_path' => $annotatedPath])->save();

        $this->withToken($this->token($lecturer))
            ->get('/api/v1/documents/versions/'.$version->getKey().'/download?variant=annotated')
            ->assertOk()
            ->assertDownload($version->original_filename);
    }

    /** @return array{0: User, 1: Supervision, 2: User} */
    private function context(): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
        ]);

        return [$student, $supervision, $lecturer];
    }

    private function token(User $user): string
    {
        return $user->createToken('documents-test')->plainTextToken;
    }

    private function pdf(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('thesis.pdf', $this->pdfContent());
    }

    private function pdfContent(): string
    {
        return "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n";
    }
}
