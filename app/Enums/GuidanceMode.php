<?php

namespace App\Enums;

enum GuidanceMode: string
{
    case Online = 'online';
    case Offline = 'offline';

    public function isOnline(): bool
    {
        return $this === self::Online;
    }

    public function isOffline(): bool
    {
        return $this === self::Offline;
    }
}
