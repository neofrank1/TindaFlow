<?php

namespace App\Enums;

enum BusinessType: string
{
    case SariSari = 'sari_sari';
    case MiniMart = 'mini_mart';
    case Karinderya = 'karinderya';
    case ELoad = 'eload';

    public function label(): string
    {
        return match ($this) {
            self::SariSari => 'Sari-sari Store',
            self::MiniMart => 'Mini-Mart / Grocery',
            self::Karinderya => 'Karinderya / Food Stall',
            self::ELoad => 'E-Loading & Bills Bayad',
        };
    }
}
