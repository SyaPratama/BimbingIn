<?php

namespace Tests\Feature\Services;

use App\Models\GuidanceNote;
use App\Models\GuidanceSession;
use App\Models\Supervision;
use App\Models\User;
use App\Services\LogbookExportService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LogbookExportServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_rows_and_checksum_are_lecturer_scoped_and_deterministic(): void
    {
        [$lecturer, $session] = $this->context();
        [$otherLecturer, $otherSession] = $this->context();
        GuidanceNote::factory()->submitted()->create([
            'session_id' => $session->getKey(),
            'supervision_id' => $session->supervision_id,
        ]);
        GuidanceNote::factory()->submitted()->create([
            'session_id' => $otherSession->getKey(),
            'supervision_id' => $otherSession->supervision_id,
        ]);
        $service = app(LogbookExportService::class);

        $rows = $service->rows($lecturer);

        $this->assertCount(1, $rows);
        $this->assertSame($session->topic, $rows[0]['topic']);
        $this->assertSame($service->checksum($rows), $service->checksum($rows));
        $this->assertCount(1, $service->rows($otherLecturer));
    }

    public function test_pdf_and_xlsx_exports_are_downloadable(): void
    {
        [$lecturer, $session] = $this->context();
        GuidanceNote::factory()->submitted()->create([
            'session_id' => $session->getKey(),
            'supervision_id' => $session->supervision_id,
        ]);
        $service = app(LogbookExportService::class);

        $pdf = $service->pdf($lecturer);
        $this->assertSame('application/pdf', $pdf->headers->get('content-type'));
        $this->assertStringContainsString('attachment', (string) $pdf->headers->get('content-disposition'));

        $xlsx = $service->xlsx($lecturer);
        $path = $xlsx->getFile()->getPathname();
        $this->assertFileExists($path);
        $this->assertStringContainsString('logbook-bimbingan.xlsx', (string) $xlsx->headers->get('content-disposition'));
        $archive = new \ZipArchive;
        $this->assertTrue($archive->open($path) === true);
        $this->assertNotFalse($archive->locateName('xl/workbook.xml'));
        $this->assertStringContainsString('Mahasiswa', (string) $archive->getFromName('xl/sharedStrings.xml'));
        $archive->close();
        unlink($path);
    }

    /** @return array{0: User, 1: GuidanceSession} */
    private function context(): array
    {
        $student = User::factory()->mahasiswa()->create();
        $lecturer = User::factory()->dosen()->create();
        $supervision = Supervision::factory()->create([
            'student_id' => $student->getKey(),
            'lecturer_id' => $lecturer->getKey(),
        ]);
        $session = GuidanceSession::factory()->approved()->create([
            'supervision_id' => $supervision->getKey(),
            'created_by' => $student->getKey(),
        ]);

        return [$lecturer, $session];
    }
}
