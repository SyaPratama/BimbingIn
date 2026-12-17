<?php

namespace App\Services;

use App\Domain\Scheduling\SchedulingErrorCode;
use App\Exceptions\Domain\SchedulingDomainException;
use App\Models\GuidanceSession;
use App\Models\SchedulingIdempotency;
use App\Models\User;
use Illuminate\Database\UniqueConstraintViolationException;

final class SchedulingIdempotencyService
{
    /** @param array<string, mixed> $payload */
    public function requestHash(array $payload): string
    {
        return hash('sha256', json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }

    public function find(User $actor, string $operation, string $key, bool $lock = false): ?SchedulingIdempotency
    {
        $this->assertKey($key);

        $query = SchedulingIdempotency::query()
            ->where('actor_id', $actor->getKey())
            ->where('operation', $operation)
            ->where('idempotency_key', $key);

        return ($lock ? $query->lockForUpdate() : $query)->first();
    }

    public function assertKey(string $key): void
    {
        if (trim($key) === '') {
            throw new SchedulingDomainException(
                SchedulingErrorCode::IdempotencyKeyRequired,
                'An idempotency key is required for this operation.',
            );
        }
    }

    /** @param array<string, mixed> $payload */
    public function assertReusable(?SchedulingIdempotency $record, array $payload): ?GuidanceSession
    {
        if ($record === null) {
            return null;
        }

        if (! hash_equals($record->request_hash, $this->requestHash($payload))) {
            throw new SchedulingDomainException(
                SchedulingErrorCode::IdempotencyKeyReused,
                'The idempotency key was already used with a different request payload.',
            );
        }

        return $record->session;
    }

    /** @param array<string, mixed> $payload */
    public function remember(User $actor, string $operation, string $key, array $payload, GuidanceSession $session): SchedulingIdempotency
    {
        $this->assertKey($key);

        try {
            return SchedulingIdempotency::query()->create([
                'actor_id' => $actor->getKey(),
                'operation' => $operation,
                'idempotency_key' => $key,
                'request_hash' => $this->requestHash($payload),
                'guidance_session_id' => $session->getKey(),
            ]);
        } catch (UniqueConstraintViolationException $exception) {
            $record = $this->find($actor, $operation, $key, true);

            if ($record === null) {
                throw $exception;
            }

            $this->assertReusable($record, $payload);

            return $record;
        }
    }
}
