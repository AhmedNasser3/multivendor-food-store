<?php

namespace App\Support;

/**
 * مكان واحد لصيغة رقم الجوال. غيّر REGEX و normalize() لو عاوز صيغة بلد تاني (مثلاً مصر 01xxxxxxxxx).
 * الصيغة الحالية متطابقة مع الـ frontend: 05xxxxxxxx
 */
class Phone
{
    public const REGEX = '/^05\d{8}$/';

    public static function normalize(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $v = preg_replace('/[\s\-()]/', '', trim($value));

        if ($v === '' || $v === null) {
            return null;
        }
        if (preg_match('/^(?:\+|00)?966(5\d{8})$/', $v, $m)) {
            return '0' . $m[1];
        }
        if (preg_match('/^5\d{8}$/', $v)) {
            return '0' . $v;
        }

        return $v;
    }
}
