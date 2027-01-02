<?php

namespace App\Models;

use App\Scopes\DocumentVersionScope;
use Database\Factories\DocumentVersionFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;
use InvalidArgumentException;
use LogicException;

/**
 * @property string $id
 * @property string $document_id
 * @property int $uploaded_by
 * @property int $version_number
 * @property string $storage_disk
 * @property string $file_path
 * @property string $original_filename
 * @property string $mime_type
 * @property int $file_size_bytes
 * @property string $sha256_hash
 * @property string|null $uploader_note
 * @property string|null $reviewer_note
 * @property string|null $annotated_file_path
 * @property-read GuidanceDocument $document
 * @property-read User $uploader
 */
#[Fillable(['document_id', 'uploaded_by', 'version_number', 'storage_disk', 'file_path', 'original_filename', 'mime_type', 'file_size_bytes', 'sha256_hash', 'uploader_note', 'reviewer_note', 'annotated_file_path'])]
class DocumentVersion extends Model
{
    /** @use HasFactory<DocumentVersionFactory> */
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::addGlobalScope(new DocumentVersionScope);

        static::creating(function (self $version): void {
            if ($version->getKey() === null) {
                $version->setAttribute($version->getKeyName(), (string) Str::uuid7());
            }

            self::validateAttributes($version);
        });

        static::updating(function (self $version): void {
            self::validateAttributes($version);

            foreach ([
                'document_id',
                'uploaded_by',
                'version_number',
                'storage_disk',
                'file_path',
                'original_filename',
                'mime_type',
                'file_size_bytes',
                'sha256_hash',
                'uploader_note',
            ] as $immutable) {
                if ($version->isDirty($immutable)) {
                    throw new LogicException('Document versions are append-only.');
                }
            }
        });

        static::deleting(function (): void {
            throw new LogicException('Document versions are append-only and cannot be deleted.');
        });
    }

    /** @return BelongsTo<GuidanceDocument, $this> */
    public function document(): BelongsTo
    {
        return $this->belongsTo(GuidanceDocument::class, 'document_id');
    }

    /** @return BelongsTo<User, $this> */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'version_number' => 'integer',
            'file_size_bytes' => 'integer',
        ];
    }

    private static function validateAttributes(self $version): void
    {
        if ((int) $version->version_number < 1) {
            throw new InvalidArgumentException('Document version number must be at least one.');
        }

        if (! in_array($version->mime_type, [
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ], true)) {
            throw new InvalidArgumentException('Document versions must contain PDF or DOCX files.');
        }

        if ((int) $version->file_size_bytes < 1 || (int) $version->file_size_bytes > 25 * 1024 * 1024) {
            throw new InvalidArgumentException('Document version size must be between one byte and 25 MiB.');
        }

        if (! preg_match('/\A[a-f0-9]{64}\z/', (string) $version->sha256_hash)) {
            throw new InvalidArgumentException('Document version SHA-256 hash is invalid.');
        }

        if ($version->storage_disk === '' || $version->file_path === '') {
            throw new InvalidArgumentException('Document version storage metadata is required.');
        }
    }
}
