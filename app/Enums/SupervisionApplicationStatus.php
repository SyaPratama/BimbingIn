<?php

namespace App\Enums;

enum SupervisionApplicationStatus: string
{
    case Submitted = 'submitted';
    case Accepted = 'accepted';
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';
    case Terminated = 'terminated';
}
