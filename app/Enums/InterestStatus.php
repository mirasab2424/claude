<?php

namespace App\Enums;

enum InterestStatus: string
{
    case Waiting = 'waiting';
    case Focus = 'focus';
    case Kept = 'kept';
    case Released = 'released';
}
