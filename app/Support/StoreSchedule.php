<?php

namespace App\Support;

use Carbon\CarbonImmutable;

class StoreSchedule
{
    public const TZ = 'Asia/Riyadh';

    public static function isOpen(?array $ops, ?CarbonImmutable $at = null): bool
    {
        if (! $ops || ! ($ops['open'] ?? false)) return false;

        $now = ($at ?? CarbonImmutable::now())->setTimezone(self::TZ);
        $time = $now->format('H:i');

        $today = self::day($ops, $now);
        if (! $today['off']) {
            if ($today['all']) return true;
            foreach ($today['periods'] as $p) {
                $overnight = $p['to'] < $p['from'];
                if ($time >= $p['from'] && ($overnight || $time < $p['to'])) return true;
            }
        }

        // وردية امبارح اللي عدّت نص الليل
        $prev = self::day($ops, $now->subDay());
        if (! $prev['off'] && ! $prev['all']) {
            foreach ($prev['periods'] as $p) {
                if ($p['to'] < $p['from'] && $time < $p['to']) return true;
            }
        }

        return false;
    }

    // اليوم الخاص (إجازة / ساعات مختلفة) بيغلب الجدول الأسبوعي
    private static function day(array $ops, CarbonImmutable $date): array
    {
        foreach ($ops['exceptions'] ?? [] as $e) {
            if ($e['date'] === $date->toDateString()) return $e;
        }

        return $ops['hours'][$date->dayOfWeek];
    }
}
