<?php

namespace Tests\Feature\Models;

use App\Models\DocumentVersion;
use App\Models\GuidanceDocument;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use LogicException;
use Tests\TestCase;

class GuidanceDocumentModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_documents_and_versions_are_scoped_to_the_authenticated_owner(): void
    {
        [$studentA, $lecturerA, $documentA, $versionA] = $this->documentContext();
        [$studentB, $lecturerB, $documentB, $versionB] = $this->documentContext();

        $this->assertCount(0, GuidanceDocument::query()->get());
        $this->assertCount(0, DocumentVersion::query()->get());

        $this->actingAs($studentA);
        $this->assertSame([$documentA->getKey()], GuidanceDocument::query()->pluck('id')->all());
        $this->assertSame([$versionA->getKey()], DocumentVersion::query()->pluck('id')->all());
        $this->assertNull(GuidanceDocument::query()->find($documentB->getKey()));
        $this->assertNull(DocumentVersion::query()->find($versionB->getKey()));

        $this->actingAs($lecturerA);
        $this->assertSame([$documentA->getKey()], GuidanceDocument::query()->pluck('id')->all());
        $this->assertSame([$versionA->getKey()], DocumentVersion::query()->pluck('id')->all());

        $this->actingAs($studentB);
        $this->assertSame([$documentB->getKey()], GuidanceDocument::query()->pluck('id')->all());
        $this->assertSame([$versionB->getKey()], DocumentVersion::query()->pluck('id')->all());

        $this->actingAs($lecturerB);
        $this->assertSame([$documentB->getKey()], GuidanceDocument::query()->pluck('id')->all());
        $this->assertSame([$versionB->getKey()], DocumentVersion::query()->pluck('id')->all());
    }

    public function test_document_versions_are_append_only_and_versions_increase_sequentially(): void
    {
        [$student, $lecturer, $document, $version] = $this->documentContext();

        try {
            $version->update(['file_path' => 'tampered.pdf']);
            $this->fail('A document version should be append-only.');
        } catch (LogicException $exception) {
            $this->assertSame('Document versions are append-only.', $exception->getMessage());
        }

        $second = DocumentVersion::factory()->create([
            'document_id' => $document->getKey(),
            'uploaded_by' => $student->getKey(),
            'version_number' => 2,
        ]);

        $document->latest_version_number = 2;
        $document->save();
        $this->assertSame(2, $document->refresh()->latest_version_number);

        $this->expectException(LogicException::class);
        $document->latest_version_number = 4;
        $document->save();
    }

    /** @return array{User, User, GuidanceDocument, DocumentVersion} */
    private function documentContext(): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
        ]);
        $document = GuidanceDocument::factory()->create([
            'supervision_id' => $supervision->getKey(),
        ]);
        $version = DocumentVersion::factory()->create([
            'document_id' => $document->getKey(),
            'uploaded_by' => $student->getKey(),
            'version_number' => 1,
        ]);

        return [$student, $lecturer, $document, $version];
    }
}
