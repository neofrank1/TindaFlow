<?php

namespace App\Enums;

enum Plan: string
{
    case Starter = 'starter';
    case Pro = 'pro';

    public function label(): string
    {
        return match ($this) {
            self::Starter => 'Starter (Free)',
            self::Pro => 'Pro Tindahan',
        };
    }
}
