<?php

namespace App\Exceptions\Domain;

use App\Domain\Supervision\SupervisionApplicationErrorCode;
use DomainException;
use Throwable;

final class SupervisionApplicationException extends DomainException
{
    public function __construct(
        public readonly SupervisionApplicationErrorCode $error,
        string $message,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }

    public function getErrorCode(): string
    {
        return $this->error->value;
    }
}
