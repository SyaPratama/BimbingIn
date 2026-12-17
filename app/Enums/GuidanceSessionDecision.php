<?php

namespace App\Enums;

enum GuidanceSessionDecision: string
{
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Rescheduled = 'rescheduled';
    case NoShow = 'no_show';
}
