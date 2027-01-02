<?php

namespace Tests\Feature\Services;

use App\Domain\Documents\DocumentErrorCode;
use App\Enums\DocumentReviewStatus;
use App\Enums\DocumentStage;
use App\Exceptions\Domain\DocumentDomainException;
use App\Models\Supervision;
use App\Models\User;
use App\Services\DocumentStorageService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DocumentStorageServiceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('private');
    }

    public function test_student_can_upload_a_real_pdf_and_private_storage_records_a_version(): void
    {
        [$student, $supervision] = $this->context();
        $document = app(DocumentStorageService::class)->storeStudentUpload(
            $student,
            $supervision->getKey(),
            DocumentStage::Bab1,
            'BAB I',
            $this->pdf(),
            'Initial draft.',
        );

        $this->assertSame(DocumentReviewStatus::Submitted, $document->review_status);
        $this->assertSame(1, $document->latest_version_number);
        $this->actingAs($student);
        $version = $document->versions()->firstOrFail();
        $this->assertSame(1, $version->version_number);
        $this->assertSame('private', $version->storage_disk);
        Storage::disk('private')->assertExists($version->file_path);
        $this->assertDatabaseHas('audit_logs', [
            'actor_id' => $student->getKey(),
            'action' => 'document_version_uploaded',
            'auditable_id' => $document->getKey(),
        ]);
    }

    public function test_mime_spoofing_and_foreign_supervision_are_rejected(): void
    {
        [$student, $supervision] = $this->context();
        [, $otherSupervision] = $this->context();
        $service = app(DocumentStorageService::class);

        try {
            $service->storeStudentUpload(
                $student,
                $supervision->getKey(),
                DocumentStage::Bab1,
                'Spoofed',
                UploadedFile::fake()->createWithContent('evil.pdf', '<?php echo "not a pdf";'),
            );
            $this->fail('A PHP payload disguised as PDF must be rejected.');
        } catch (DocumentDomainException $exception) {
            $this->assertSame(DocumentErrorCode::InvalidFile, $exception->error);
        }

        try {
            $service->storeStudentUpload(
                $student,
                $otherSupervision->getKey(),
                DocumentStage::Bab1,
                'IDOR',
                $this->pdf(),
            );
            $this->fail('Another student supervision must be rejected.');
        } catch (DocumentDomainException $exception) {
            $this->assertSame(DocumentErrorCode::AccessDenied, $exception->error);
        }
    }

    public function test_student_can_upload_a_valid_docx_as_a_versioned_private_file(): void
    {
        if (! class_exists(\ZipArchive::class)) {
            $this->markTestSkipped('The ZIP extension is required to validate DOCX files.');
        }

        [$student, $supervision] = $this->context();
        $path = tempnam(sys_get_temp_dir(), 'bimbingin-docx-');
        $this->assertIsString($path);

        try {
            $archive = new \ZipArchive;
            $this->assertTrue($archive->open($path, \ZipArchive::OVERWRITE));
            $archive->addFromString(
                '[Content_Types].xml',
                '<Types><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
            );
            $archive->addFromString('word/document.xml', '<w:document xmlns:w="urn:word"/>');
            $archive->close();

            $document = app(DocumentStorageService::class)->storeStudentUpload(
                $student,
                $supervision->getKey(),
                DocumentStage::Bab1,
                'BAB I',
                new UploadedFile($path, 'thesis.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', null, true),
            );

            $this->actingAs($student);
            $version = $document->versions()->firstOrFail();
            $this->assertSame('application/vnd.openxmlformats-officedocument.wordprocessingml.document', $version->mime_type);
            $this->assertSame('thesis.docx', $version->original_filename);
            $this->assertStringEndsWith('.docx', $version->file_path);
            Storage::disk('private')->assertExists($version->file_path);
        } finally {
            @unlink($path);
        }
    }

    public function test_revision_flow_and_annotated_download_are_owner_scoped(): void
    {
        [$student, $supervision, $lecturer] = $this->context();
        [$otherStudent] = $this->context();
        $service = app(DocumentStorageService::class);
        $document = $service->storeStudentUpload($student, $supervision->getKey(), DocumentStage::Bab1, 'BAB I', $this->pdf());
        $this->actingAs($student);
        $version = $document->versions()->firstOrFail();

        $reviewed = $service->review(
            $lecturer,
            $document->getKey(),
            DocumentReviewStatus::RevisionNeeded,
            'Add the missing method.',
            $this->pdf('annotation'),
        );
        $this->assertSame(DocumentReviewStatus::RevisionNeeded, $reviewed->review_status);
        $this->assertNotNull($version->refresh()->annotated_file_path);

        $revision = $service->storeStudentUpload($student, $supervision->getKey(), DocumentStage::Bab1, 'BAB I', $this->pdf('revision'), 'Revision.');
        $this->assertSame(2, $revision->latest_version_number);
        $this->assertSame(DocumentReviewStatus::Submitted, $revision->review_status);

        try {
            $service->downloadTemporaryUrl($otherStudent, $version->getKey());
            $this->fail('Another student must not access the version.');
        } catch (DocumentDomainException $exception) {
            $this->assertSame(DocumentErrorCode::AccessDenied, $exception->error);
        }

        $url = $service->downloadTemporaryUrl($lecturer, $version->getKey());
        $this->assertStringContainsString($version->file_path, $url);
        $this->assertStringContainsString('expiration=', $url);
    }

    public function test_approved_document_is_locked_from_further_versions(): void
    {
        [$student, $supervision, $lecturer] = $this->context();
        $service = app(DocumentStorageService::class);
        $document = $service->storeStudentUpload($student, $supervision->getKey(), DocumentStage::Bab1, 'BAB I', $this->pdf());
        $service->review($lecturer, $document->getKey(), DocumentReviewStatus::Approved, 'Approved.');

        try {
            $service->storeStudentUpload($student, $supervision->getKey(), DocumentStage::Bab1, 'BAB I', $this->pdf('again'));
            $this->fail('An approved document must be locked.');
        } catch (DocumentDomainException $exception) {
            $this->assertSame(DocumentErrorCode::ApprovedLocked, $exception->error);
        }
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

    private function pdf(string $marker = 'document'): UploadedFile
    {
        $content = "%PDF-1.4\n% ".$marker."\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n";

        return UploadedFile::fake()->createWithContent('thesis.pdf', $content);
    }
}
