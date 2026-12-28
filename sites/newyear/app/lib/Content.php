<?php

namespace NY;

/** Вопросы и задания из app/content/*.php. */
final class Content
{
    private static array $cache = [];

    public static function all(string $set): array
    {
        [$file, $part] = explode(':', $set) + [1 => null]; // «topics:space» — часть файла с темами
        $all = self::$cache[$file] ??= require dirname(__DIR__) . "/content/$file.php";
        return $part === null ? $all : $all[$part];
    }

    /** Берёт $n случайных заданий, которых в этой комнате ещё не было. */
    public static function pick(array &$s, string $set, int $n): array
    {
        $all = self::all($set);
        $free = array_values(array_diff(array_keys($all), $s['used'][$set] ?? []));
        if (count($free) < $n) {
            $s['used'][$set] = [];
            $free = array_keys($all);
        }
        shuffle($free);
        $take = array_slice($free, 0, $n);
        $s['used'][$set] = array_merge($s['used'][$set] ?? [], $take);
        return array_map(fn ($i) => $all[$i], $take);
    }
}
