<?php

namespace App\Exceptions\Domain;

use App\Domain\Documents\DocumentErrorCode;
use DomainException;
use Throwable;

final class DocumentDomainException extends DomainException
{
    public function __construct(
        public readonly DocumentErrorCode $error,
        string $message,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }

    public function getErrorCode(): string
    {
        return $this->error->value;
    }

    public function codeName(): string
    {
        return $this->error->value;
    }
}
