<?php

namespace App\Services;

use App\Exports\LogbookExport;
use App\Models\GuidanceSession;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Endroid\QrCode\Builder\Builder;
use Maatwebsite\Excel\Excel as ExcelWriter;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\Response;

final class LogbookExportService
{
    /** @return array<int, array<string, mixed>> */
    public function rows(User $lecturer): array
    {
        $rows = [];

        $sessions = GuidanceSession::query()
            ->with(['note', 'supervision.student'])
            ->whereHas('supervision', fn ($query) => $query->where('lecturer_id', $lecturer->getKey()))
            ->orderBy('scheduled_at')
            ->get();

        foreach ($sessions as $session) {
            $rows[] = [
                'student_name' => $session->supervision->student->name,
                'student_identity_number' => $session->supervision->student->identity_number,
                'role_type' => $session->supervision->role_type->value,
                'topic' => $session->topic,
                'scheduled_at' => $session->scheduled_at->toISOString(),
                'session_status' => $session->status->value,
                'verification_status' => $session->note?->verification_status->value,
                'discussion_summary' => $session->note?->discussion_summary,
                'next_action_plan' => $session->note?->next_action_plan,
                'lecturer_feedback' => $session->note?->lecturer_feedback,
                'submitted_at' => $session->note?->submitted_at?->toISOString(),
                'verified_at' => $session->note?->verified_at?->toISOString(),
            ];
        }

        return $rows;
    }

    /** @param array<int, array<string, mixed>> $rows */
    public function checksum(array $rows): string
    {
        return hash('sha256', json_encode($rows, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE));
    }

    public function pdf(User $lecturer): Response
    {
        $rows = $this->rows($lecturer);
        $checksum = $this->checksum($rows);
        $qr = (new Builder)->build(
            data: 'BimbingIn logbook verification: sha256:'.$checksum,
            size: 140,
            margin: 4,
        );

        return Pdf::loadView('pdf.logbook', [
            'lecturer' => $lecturer,
            'rows' => $rows,
            'checksum' => $checksum,
            'generatedAt' => now()->toISOString(),
            'qrCode' => $qr->getDataUri(),
        ])->setPaper('a4', 'landscape')->download('logbook-bimbingan.pdf');
    }

    public function xlsx(User $lecturer): BinaryFileResponse
    {
        return Excel::download(new LogbookExport($this->rows($lecturer)), 'logbook-bimbingan.xlsx', ExcelWriter::XLSX);
    }

    /** @return array<int, array<string, mixed>> */
    public function studentRows(User $student): array
    {
        $rows = [];

        $sessions = GuidanceSession::query()
            ->with(['note', 'supervision.lecturer'])
            ->whereHas('supervision', fn ($query) => $query->where('student_id', $student->getKey()))
            ->orderBy('scheduled_at')
            ->get();

        foreach ($sessions as $session) {
            $rows[] = [
                'lecturer_name' => $session->supervision->lecturer->name,
                'role_type' => $session->supervision->role_type->value,
                'topic' => $session->topic,
                'scheduled_at' => $session->scheduled_at->toISOString(),
                'session_status' => $session->status->value,
                'verification_status' => $session->note?->verification_status->value,
                'discussion_summary' => $session->note?->discussion_summary,
                'next_action_plan' => $session->note?->next_action_plan,
                'lecturer_feedback' => $session->note?->lecturer_feedback,
                'submitted_at' => $session->note?->submitted_at?->toISOString(),
                'verified_at' => $session->note?->verified_at?->toISOString(),
            ];
        }

        return $rows;
    }

    public function studentPdf(User $student): Response
    {
        $rows = $this->studentRows($student);
        $checksum = $this->checksum($rows);
        $qr = (new Builder)->build(
            data: 'BimbingIn student logbook verification: sha256:'.$checksum,
            size: 140,
            margin: 4,
        );

        return Pdf::loadView('pdf.student-logbook', [
            'student' => $student,
            'rows' => $rows,
            'checksum' => $checksum,
            'generatedAt' => now()->toISOString(),
            'qrCode' => $qr->getDataUri(),
        ])->setPaper('a4', 'landscape')->download('logbook-bimbingan-mahasiswa.pdf');
    }
}
