<?php

namespace App\Services;

use App\Domain\Documents\DocumentErrorCode;
use App\Domain\Documents\GuidanceDocumentStateMachine;
use App\Enums\DocumentReviewStatus;
use App\Enums\DocumentStage;
use App\Exceptions\Domain\DocumentDomainException;
use App\Models\DocumentVersion;
use App\Models\GuidanceDocument;
use App\Models\Supervision;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class DocumentStorageService
{
    private const MAX_BYTES = 15 * 1024 * 1024;

    public function __construct(
        private readonly GuidanceDocumentStateMachine $stateMachine,
        private readonly AuditLogService $audit,
    ) {}

    public function storeStudentUpload(User $student, string $supervisionId, DocumentStage|string $stage, string $title, UploadedFile $file, ?string $uploaderNote = null): GuidanceDocument
    {
        $stageEnum = $this->stage($stage);
        $this->assertPdf($file);

        return DB::transaction(function () use ($student, $supervisionId, $stageEnum, $title, $file, $uploaderNote): GuidanceDocument {
            $supervision = Supervision::query()
                ->withoutGlobalScopes()
                ->whereKey($supervisionId)
                ->lockForUpdate()
                ->first();

            if (! $supervision instanceof Supervision || (int) $supervision->student_id !== (int) $student->getKey()) {
                throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The supervision does not belong to this student.');
            }

            $document = GuidanceDocument::query()
                ->withoutGlobalScopes()
                ->where('supervision_id', $supervision->getKey())
                ->where('stage', $stageEnum->value)
                ->lockForUpdate()
                ->first();

            if ($document instanceof GuidanceDocument
                && $document->review_status === DocumentReviewStatus::Approved) {
                throw new DocumentDomainException(DocumentErrorCode::ApprovedLocked, 'An approved document cannot receive another version.');
            }

            $versionNumber = $document instanceof GuidanceDocument
                ? $document->latest_version_number + 1
                : 1;
            $path = $file->storeAs(
                'guidance-documents/'.$supervision->getKey().'/'.$stageEnum->value,
                $versionNumber.'-'.Str::uuid7().'.pdf',
                'private',
            );

            if (! is_string($path)) {
                throw new DocumentDomainException(DocumentErrorCode::PrivateStorageRequired, 'The document could not be stored on the private disk.');
            }

            $metadata = $this->metadata($file, $path, $versionNumber);

            if (! $document instanceof GuidanceDocument) {
                $document = GuidanceDocument::query()->create([
                    'supervision_id' => $supervision->getKey(),
                    'title' => $title,
                    'stage' => $stageEnum,
                    'latest_version_number' => $versionNumber,
                    'review_status' => DocumentReviewStatus::Submitted,
                ]);
            } else {
                if ($document->review_status !== DocumentReviewStatus::RevisionNeeded) {
                    throw new DocumentDomainException(DocumentErrorCode::RevisionRequired, 'A new version requires a revision request.');
                }

                $this->stateMachine->assertTransition($document->review_status, DocumentReviewStatus::Submitted);
                $document->forceFill([
                    'latest_version_number' => $versionNumber,
                    'review_status' => DocumentReviewStatus::Submitted,
                ])->save();
            }

            DocumentVersion::query()->create($metadata + [
                'document_id' => $document->getKey(),
                'uploaded_by' => $student->getKey(),
                'uploader_note' => $uploaderNote,
            ]);

            $this->audit->record($student->getKey(), $document, 'document_version_uploaded', null, [
                'version_number' => $versionNumber,
                'sha256_hash' => $metadata['sha256_hash'],
            ]);

            return $document->refresh();
        });
    }

    public function review(User $lecturer, string $documentId, DocumentReviewStatus|string $decision, ?string $reviewerNote = null, ?UploadedFile $annotated = null): GuidanceDocument
    {
        $decisionStatus = $this->reviewStatus($decision);

        if ($annotated instanceof UploadedFile) {
            $this->assertPdf($annotated);
        }

        return DB::transaction(function () use ($lecturer, $documentId, $decisionStatus, $reviewerNote, $annotated): GuidanceDocument {
            $document = GuidanceDocument::query()
                ->withoutGlobalScopes()
                ->whereKey($documentId)
                ->lockForUpdate()
                ->first();

            if (! $document instanceof GuidanceDocument) {
                throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The guidance document was not found.');
            }

            $supervision = Supervision::query()->withoutGlobalScopes()->whereKey($document->supervision_id)->first();
            if (! $supervision instanceof Supervision || (int) $supervision->lecturer_id !== (int) $lecturer->getKey()) {
                throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The guidance document does not belong to this lecturer.');
            }

            $this->stateMachine->assertTransition($document->review_status, $decisionStatus);

            if ($decisionStatus === DocumentReviewStatus::RevisionNeeded && ($reviewerNote === null || trim($reviewerNote) === '')) {
                throw new DocumentDomainException(DocumentErrorCode::RevisionRequired, 'Reviewer feedback is required for a revision.');
            }

            $latestVersion = DocumentVersion::query()
                ->withoutGlobalScopes()
                ->where('document_id', $document->getKey())
                ->orderByDesc('version_number')
                ->lockForUpdate()
                ->first();

            if (! $latestVersion instanceof DocumentVersion) {
                throw new DocumentDomainException(DocumentErrorCode::InvalidVersion, 'The document has no version to review.');
            }

            $before = ['review_status' => $document->review_status->value];
            $document->forceFill(['review_status' => $decisionStatus])->save();
            $values = ['reviewer_note' => $reviewerNote];

            if ($annotated instanceof UploadedFile) {
                $values['annotated_file_path'] = $annotated->storeAs(
                    'guidance-documents/'.$supervision->getKey().'/annotations',
                    $latestVersion->version_number.'-'.Str::uuid7().'.pdf',
                    'private',
                );
            }

            $latestVersion->forceFill($values)->save();
            $this->audit->record($lecturer->getKey(), $document, 'document_reviewed', $before, [
                'review_status' => $decisionStatus->value,
                'annotated_file_path' => $values['annotated_file_path'] ?? null,
            ]);

            return $document->refresh();
        });
    }

    public function findForActor(User $actor, string $documentId): GuidanceDocument
    {
        $document = GuidanceDocument::query()
            ->withoutGlobalScopes()
            ->whereKey($documentId)
            ->first();

        if (! $document instanceof GuidanceDocument) {
            throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The guidance document was not found.');
        }

        $supervision = Supervision::query()->withoutGlobalScopes()->whereKey($document->supervision_id)->first();

        if (! $supervision instanceof Supervision
            || ((int) $supervision->student_id !== (int) $actor->getKey()
                && (int) $supervision->lecturer_id !== (int) $actor->getKey())) {
            throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The guidance document is not accessible.');
        }

        return $document;
    }

    public function downloadTemporaryUrl(User $actor, string $versionId): string
    {
        $version = DocumentVersion::query()
            ->withoutGlobalScopes()
            ->whereKey($versionId)
            ->first();

        if (! $version instanceof DocumentVersion) {
            throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The document version was not found.');
        }

        $document = GuidanceDocument::query()->withoutGlobalScopes()->whereKey($version->document_id)->first();
        $supervision = $document instanceof GuidanceDocument
            ? Supervision::query()->withoutGlobalScopes()->whereKey($document->supervision_id)->first()
            : null;

        if (! $supervision instanceof Supervision
            || ((int) $supervision->student_id !== (int) $actor->getKey()
                && (int) $supervision->lecturer_id !== (int) $actor->getKey())) {
            throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The document version is not accessible.');
        }

        return Storage::disk($version->storage_disk)->temporaryUrl($version->file_path, now()->addMinutes(10));
    }

    public function download(User $actor, string $versionId, bool $annotated = false): StreamedResponse
    {
        $version = DocumentVersion::query()
            ->withoutGlobalScopes()
            ->whereKey($versionId)
            ->first();

        if (! $version instanceof DocumentVersion) {
            throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The document version was not found.');
        }

        $document = GuidanceDocument::query()->withoutGlobalScopes()->whereKey($version->document_id)->first();
        $supervision = $document instanceof GuidanceDocument
            ? Supervision::query()->withoutGlobalScopes()->whereKey($document->supervision_id)->first()
            : null;

        if (! $supervision instanceof Supervision
            || ((int) $supervision->student_id !== (int) $actor->getKey()
                && (int) $supervision->lecturer_id !== (int) $actor->getKey())) {
            throw new DocumentDomainException(DocumentErrorCode::AccessDenied, 'The document version is not accessible.');
        }

        $path = $annotated ? $version->annotated_file_path : $version->file_path;

        if (! is_string($path) || $path === '' || ! Storage::disk($version->storage_disk)->exists($path)) {
            throw new DocumentDomainException(DocumentErrorCode::AnnotationUnavailable, 'The requested document file is unavailable.');
        }

        return Storage::disk($version->storage_disk)->download($path, $version->original_filename);
    }

    private function assertPdf(UploadedFile $file): void
    {
        if (! $file->isValid() || $file->getSize() === false || $file->getSize() > self::MAX_BYTES) {
            throw new DocumentDomainException(DocumentErrorCode::FileTooLarge, 'The document must be a valid PDF of at most 15 MiB.');
        }

        $path = $file->getRealPath();
        $mime = $path === false ? false : (new \finfo(FILEINFO_MIME_TYPE))->file($path);

        if ($mime !== 'application/pdf') {
            throw new DocumentDomainException(DocumentErrorCode::InvalidFile, 'The document must be a real PDF file.');
        }
    }

    /** @return array<string, mixed> */
    private function metadata(UploadedFile $file, string $path, int $versionNumber): array
    {
        $realPath = $file->getRealPath();
        $size = $realPath === false ? false : filesize($realPath);

        if ($realPath === false || $size === false) {
            throw new DocumentDomainException(DocumentErrorCode::InvalidFile, 'The uploaded document cannot be read.');
        }

        return [
            'version_number' => $versionNumber,
            'storage_disk' => 'private',
            'file_path' => $path,
            'original_filename' => $file->getClientOriginalName(),
            'mime_type' => 'application/pdf',
            'file_size_bytes' => $size,
            'sha256_hash' => hash_file('sha256', $realPath),
        ];
    }

    private function stage(DocumentStage|string $stage): DocumentStage
    {
        $parsed = $stage instanceof DocumentStage ? $stage : DocumentStage::tryFrom($stage);

        if ($parsed === null) {
            throw new DocumentDomainException(DocumentErrorCode::InvalidVersion, 'The document stage is invalid.');
        }

        return $parsed;
    }

    private function reviewStatus(DocumentReviewStatus|string $status): DocumentReviewStatus
    {
        $parsed = $status instanceof DocumentReviewStatus ? $status : DocumentReviewStatus::tryFrom($status);

        if ($parsed === null || $parsed === DocumentReviewStatus::Submitted) {
            throw new DocumentDomainException(DocumentErrorCode::InvalidVersion, 'The review decision is invalid.');
        }

        return $parsed;
    }
}
