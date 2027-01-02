<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;

/**
 * @property string $id
 * @property int $lecturer_id
 * @property Carbon $exception_date
 * @property string|null $reason
 */
#[Fillable(['lecturer_id', 'exception_date', 'reason'])]
class LecturerAvailabilityException extends Model
{
    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::creating(function (self $exception): void {
            if ($exception->getKey() === null) {
                $exception->setAttribute($exception->getKeyName(), (string) Str::uuid7());
            }
        });
    }

    /** @return array<string, string> */
    protected function casts(): array
    {
        return ['exception_date' => 'date'];
    }
}
