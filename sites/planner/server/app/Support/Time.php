<?php

namespace App\Support;

use Illuminate\Support\Carbon;

/** Время контракта: UTC, миллисекунды. Такие строки можно сравнивать напрямую. */
class Time
{
    public const PATTERN = '/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/';

    public static function now(): string
    {
        return self::format(Carbon::now());
    }

    public static function ago(int $days): string
    {
        return self::format(Carbon::now()->subDays($days));
    }

    public static function format(\DateTimeInterface $date): string
    {
        return Carbon::instance($date)->utc()->format('Y-m-d\TH:i:s.v\Z');
    }

    /** Приводит время клиента к единому виду или возвращает null. */
    public static function parse(mixed $value): ?string
    {
        if (! is_string($value) || ! preg_match('/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,9})?Z$/', $value)) {
            return null;
        }
        [$date, $clock] = [substr($value, 0, 10), substr($value, 11, 8)];
        [$h, $m, $s] = array_map('intval', explode(':', $clock));
        if (! self::isDate($date) || $h > 23 || $m > 59 || $s > 59) {
            return null;
        }
        preg_match('/\.(\d+)Z$/', $value, $fraction);

        return "{$date}T{$clock}.".substr(str_pad($fraction[1] ?? '', 3, '0'), 0, 3).'Z';
    }

    public static function isDate(mixed $value): bool
    {
        return is_string($value) && preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $value, $m) && checkdate((int) $m[2], (int) $m[3], (int) $m[1]);
    }
}
