<?php

namespace NY;

/** «Тайный Санта»: кто кому дарит. Каждому — своя запись по случайному адресу, целиком список нигде не хранится. */
final class Gifts
{
    public const MIN = 3;
    public const MAX = 16;

    /**
     * Один общий круг: каждый дарит следующему, поэтому никто не выпадает и не достаётся сам себе.
     *
     * @return array<string, string> даритель => кому
     */
    public static function draw(mixed $names, mixed $apart): array
    {
        $list = [];
        foreach (is_array($names) ? array_slice($names, 0, self::MAX) : [] as $n) {
            $n = Room::text($n, 20);
            if ($n !== '') {
                $list[mb_strtolower($n)] = $n;
            }
        }
        $list = array_values($list);
        if (count($list) < self::MIN) {
            throw new Oops('Для жеребьёвки нужно минимум три разных имени.');
        }
        $ban = [];
        foreach (is_array($apart) ? array_slice($apart, 0, 60) : [] as $p) {
            if (is_array($p) && is_string($p[0] ?? null) && is_string($p[1] ?? null)) {
                $a = Room::text($p[0], 20);
                $b = Room::text($p[1], 20);
                $ban["$a\n$b"] = $ban["$b\n$a"] = true;
            }
        }
        for ($try = 0; $try < 4000; $try++) {
            for ($i = count($list) - 1; $i > 0; $i--) {
                $j = random_int(0, $i);
                [$list[$i], $list[$j]] = [$list[$j], $list[$i]];
            }
            $out = [];
            foreach ($list as $i => $n) {
                $to = $list[($i + 1) % count($list)];
                if (isset($ban["$n\n$to"])) {
                    continue 2;
                }
                $out[] = [$n, $to];
            }
            return array_column($out, 1, 0);
        }
        throw new Oops('С такими запретами не получается. Уберите хотя бы одну пару.');
    }
}
