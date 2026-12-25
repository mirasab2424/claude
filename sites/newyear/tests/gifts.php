<?php
// Жеребьёвка «Тайного Санты»: каждый дарит и получает ровно один раз, запреты соблюдены.
use NY\Gifts;
use NY\Oops;

require dirname(__DIR__) . '/app/boot.php';
for ($k = 0; $k < 3000; $k++) {
    $names = array_map(fn ($i) => $i % 5 ? "Имя $i" : (string) $i, range(0, random_int(2, 15)));
    $apart = count($names) > 4 ? [[$names[0], $names[1]], [$names[2], $names[3]]] : [];
    $d = Gifts::draw($names, $apart);
    $to = array_values($d);
    $from = array_map('strval', array_keys($d));
    sort($to);
    sort($from);
    sort($names);
    if ($to !== $names || $from !== $names) {
        throw new Exception('кто-то без подарка');
    }
    foreach ($d as $a => $b) {
        foreach ([...$apart, [(string) $a, (string) $a]] as $p) {
            if ([(string) $a, $b] === $p || [$b, (string) $a] === $p) {
                throw new Exception("запрещённая пара $a → $b");
            }
        }
    }
}
foreach ([[['А', 'а', ' '], []], [['А', 'Б', 'В'], [['А', 'Б']]]] as [$n, $p]) {
    try {
        Gifts::draw($n, $p);
        throw new Exception('должна быть ошибка');
    } catch (Oops) {
    }
}
echo "ok gifts\n";
