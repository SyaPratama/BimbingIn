<?php

namespace App\Enums;

enum SupervisionStatus: string
{
    case Active = 'active';
    case Completed = 'completed';
    case Terminated = 'terminated';

    public function isActive(): bool
    {
        return $this === self::Active;
    }

    public function isReadOnly(): bool
    {
        return $this !== self::Active;
    }
}
