<?php

namespace App\Exceptions\Domain;

use App\Domain\Scheduling\SchedulingErrorCode;
use DomainException;
use Throwable;

final class SchedulingDomainException extends DomainException
{
    public readonly string $errorCode;

    public readonly SchedulingErrorCode $error;

    public function __construct(
        SchedulingErrorCode $errorCode,
        string $message,
        ?Throwable $previous = null,
    ) {
        $this->error = $errorCode;
        $this->errorCode = $errorCode->value;

        parent::__construct($message, 0, $previous);
    }

    public function getErrorCode(): string
    {
        return $this->errorCode;
    }

    public function codeName(): string
    {
        return $this->errorCode;
    }
}
