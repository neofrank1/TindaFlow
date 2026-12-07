<?php

namespace App\Support;

class PhMobile
{
    /**
     * Turn "0917 123 4567", "917 123 4567" or "+63 917 123 4567" into +639171234567.
     * Blank values become null. Anything that is not a valid Philippine mobile
     * number is returned unchanged so a validation rule can reject it.
     */
    public static function normalize(mixed $value): mixed
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $value) ?? '';

        if (str_starts_with($digits, '63')) {
            $digits = substr($digits, 2);
        } elseif (str_starts_with($digits, '0')) {
            $digits = substr($digits, 1);
        }

        return preg_match('/^9\d{9}$/', $digits) === 1 ? '+63'.$digits : $value;
    }
}
