<?php

namespace App\Http\Resources\Api\V1;

use App\Models\DocumentVersion;
use App\Models\GuidanceDocument;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin GuidanceDocument */
class GuidanceDocumentResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->getRouteKey(),
            'supervision_id' => $this->supervision_id,
            'title' => $this->title,
            'stage' => $this->stage->value,
            'latest_version_number' => $this->latest_version_number,
            'review_status' => $this->review_status->value,
            'versions' => $this->when($this->relationLoaded('versions'), fn () => $this->versions
                ->map(fn (DocumentVersion $version): array => [
                    'id' => $version->getRouteKey(),
                    'version_number' => $version->version_number,
                    'original_filename' => $version->original_filename,
                    'file_size_bytes' => $version->file_size_bytes,
                    'sha256_hash' => $version->sha256_hash,
                    'uploader_note' => $version->uploader_note,
                    'reviewer_note' => $version->reviewer_note,
                    'annotated' => $version->annotated_file_path !== null,
                    'created_at' => $version->created_at?->toISOString(),
                ])
                ->values()
                ->all()),
        ];
    }
}
