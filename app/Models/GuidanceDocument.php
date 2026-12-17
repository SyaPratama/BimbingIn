<?php

namespace App\Models;

use App\Enums\DocumentReviewStatus;
use App\Enums\DocumentStage;
use App\Scopes\GuidanceDocumentScope;
use Database\Factories\GuidanceDocumentFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use InvalidArgumentException;
use LogicException;

/**
 * @property string $id
 * @property string $supervision_id
 * @property string $title
 * @property DocumentStage $stage
 * @property int $latest_version_number
 * @property DocumentReviewStatus $review_status
 * @property-read Supervision $supervision
 * @property-read Collection<int, DocumentVersion> $versions
 */
#[Fillable(['supervision_id', 'title', 'stage', 'latest_version_number', 'review_status'])]
class GuidanceDocument extends Model
{
    /** @use HasFactory<GuidanceDocumentFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::addGlobalScope(new GuidanceDocumentScope);

        static::creating(function (self $document): void {
            if ($document->getKey() === null) {
                $document->setAttribute($document->getKeyName(), (string) Str::uuid7());
            }

            self::validateAttributes($document);
        });

        static::updating(function (self $document): void {
            self::validateAttributes($document);

            if ($document->isDirty('latest_version_number')) {
                $old = (int) $document->getRawOriginal('latest_version_number');
                $new = (int) $document->getAttribute('latest_version_number');

                if ($new !== $old + 1) {
                    throw new LogicException('Guidance document versions must increase sequentially.');
                }
            }
        });

        static::deleting(function (): void {
            throw new LogicException('Guidance documents are immutable and cannot be deleted.');
        });
    }

    /** @return BelongsTo<Supervision, $this> */
    public function supervision(): BelongsTo
    {
        return $this->belongsTo(Supervision::class, 'supervision_id');
    }

    /** @return HasMany<DocumentVersion, $this> */
    public function versions(): HasMany
    {
        return $this->hasMany(DocumentVersion::class, 'document_id')->orderBy('version_number');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'stage' => DocumentStage::class,
            'latest_version_number' => 'integer',
            'review_status' => DocumentReviewStatus::class,
        ];
    }

    private static function validateAttributes(self $document): void
    {
        $stage = $document->getRawOriginal('stage') ?? $document->getAttributes()['stage'] ?? '';
        $reviewStatus = $document->getRawOriginal('review_status') ?? $document->getAttributes()['review_status'] ?? '';

        if (DocumentStage::tryFrom(is_string($stage) ? $stage : $stage->value) === null) {
            throw new InvalidArgumentException('Document stage is invalid.');
        }

        if (DocumentReviewStatus::tryFrom(is_string($reviewStatus) ? $reviewStatus : $reviewStatus->value) === null) {
            throw new InvalidArgumentException('Document review status is invalid.');
        }

        if ((int) $document->latest_version_number < 1) {
            throw new InvalidArgumentException('Document latest version number must be at least one.');
        }
    }
}
