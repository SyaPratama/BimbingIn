<?php

namespace App\Http\Controllers\Api\V1;

use App\Domain\Documents\DocumentErrorCode;
use App\Enums\DocumentReviewStatus;
use App\Exceptions\Domain\DocumentDomainException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ReviewGuidanceDocumentRequest;
use App\Http\Requests\Api\V1\StoreGuidanceDocumentRequest;
use App\Http\Resources\Api\V1\ApiResponse;
use App\Http\Resources\Api\V1\GuidanceDocumentResource;
use App\Models\GuidanceDocument;
use App\Models\User;
use App\Services\DocumentStorageService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class DocumentsController extends Controller
{
    public function studentIndex(Request $request): JsonResponse
    {
        $student = $this->user($request);
        $documents = GuidanceDocument::query()
            ->with('versions')
            ->whereHas('supervision', fn ($query) => $query->where('student_id', $student->getKey()))
            ->latest('updated_at')
            ->get();

        return ApiResponse::success('Documents retrieved.', GuidanceDocumentResource::collection($documents));
    }

    public function studentStore(StoreGuidanceDocumentRequest $request, DocumentStorageService $documents): JsonResponse
    {
        $student = $this->user($request);

        try {
            $document = $documents->storeStudentUpload(
                $student,
                $request->string('supervision_id')->toString(),
                $request->string('stage')->toString(),
                $request->string('title')->toString(),
                $request->file('file'),
                $request->input('uploader_note'),
            );
        } catch (DocumentDomainException $exception) {
            return $this->domainError($exception);
        }

        $document->load('versions');

        return ApiResponse::success('Document uploaded.', new GuidanceDocumentResource($document), Response::HTTP_CREATED);
    }

    public function show(Request $request, string $documentId, DocumentStorageService $documents): JsonResponse
    {
        $actor = $this->user($request);

        try {
            $document = $documents->findForActor($actor, $documentId);
        } catch (DocumentDomainException $exception) {
            return $this->domainError($exception);
        }

        $document->load('versions');

        return ApiResponse::success('Document retrieved.', new GuidanceDocumentResource($document));
    }

    public function lecturerReview(ReviewGuidanceDocumentRequest $request, string $documentId, DocumentStorageService $documents): JsonResponse
    {
        $lecturer = $this->user($request);

        try {
            $document = $documents->review(
                $lecturer,
                $documentId,
                DocumentReviewStatus::from($request->string('decision')->toString()),
                $request->input('reviewer_note'),
                $request->file('annotated_file'),
            );
        } catch (DocumentDomainException $exception) {
            return $this->domainError($exception);
        }

        $document->load('versions');

        return ApiResponse::success('Document reviewed.', new GuidanceDocumentResource($document));
    }

    public function lecturerIndex(Request $request): JsonResponse
    {
        $lecturer = $this->user($request);
        $documents = GuidanceDocument::query()
            ->with(['versions', 'supervision.student'])
            ->whereHas('supervision', fn ($query) => $query->where('lecturer_id', $lecturer->getKey()))
            ->latest('updated_at')
            ->get();

        return ApiResponse::success('Documents retrieved.', GuidanceDocumentResource::collection($documents));
    }

    public function downloadVersion(Request $request, string $versionId, DocumentStorageService $documents): StreamedResponse|JsonResponse
    {
        $actor = $this->user($request);
        $annotated = $request->query('variant') === 'annotated';

        try {
            return $documents->download($actor, $versionId, $annotated);
        } catch (DocumentDomainException $exception) {
            return $this->domainError($exception);
        }
    }

    public function downloadUrl(Request $request, string $versionId, DocumentStorageService $documents): JsonResponse
    {
        $actor = $this->user($request);

        try {
            $url = $documents->downloadTemporaryUrl($actor, $versionId);
        } catch (DocumentDomainException $exception) {
            return $this->domainError($exception);
        }

        return ApiResponse::success('Temporary download URL generated.', [
            'url' => $url,
            'expires_in_minutes' => 10,
        ]);
    }

    private function user(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, Response::HTTP_UNAUTHORIZED);

        return $user;
    }

    private function domainError(DocumentDomainException $exception): JsonResponse
    {
        $status = match ($exception->error) {
            DocumentErrorCode::AccessDenied => Response::HTTP_NOT_FOUND,
            DocumentErrorCode::ApprovedLocked,
            DocumentErrorCode::RevisionRequired => Response::HTTP_CONFLICT,
            DocumentErrorCode::InvalidFile,
            DocumentErrorCode::FileTooLarge,
            DocumentErrorCode::InvalidVersion => Response::HTTP_UNPROCESSABLE_ENTITY,
            default => Response::HTTP_CONFLICT,
        };

        return ApiResponse::error($exception->getErrorCode(), $exception->getMessage(), $status);
    }
}
