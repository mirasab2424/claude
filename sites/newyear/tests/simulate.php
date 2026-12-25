<?php
// Боты играют во все игры при 2–8 игроках: ищем ошибки, зависшие фазы и утечки секретов.
// Запуск: php sites/newyear/tests/simulate.php [сколько_раз]
use NY\Oops;
use NY\Room;

require dirname(__DIR__) . '/app/boot.php';
set_error_handler(function ($n, $m, $f, $l) { throw new ErrorException($m, 0, $n, $f, $l); });

function answer(array $v, string $id, array $ids): array
{
    $d = $v['d'];
    $others = array_values(array_diff($ids, [$id]));
    $t = 'ответ ' . random_int(1, 9999);
    return match ($v['game'] . ':' . $v['phase']) {
        'me:write' => ['k' => random_int(0, 2), 't' => ["а$t", "б$t", "в$t"]],
        'me:guess' => ['i' => random_int(0, 2)],
        'quiz:ask', 'emoji:ask', 'own:ask' => ['i' => array_rand($d['o'])],
        'number:ask', 'count:ask' => ['n' => random_int(0, 3000)],
        'clock:run' => ['ms' => $d['target'] + random_int(-900, 900)],
        'grab:run' => ['hits' => array_map(fn () => random_int(200, 1400), range(0, random_int(1, 7))), 'miss' => random_int(0, 3)],
        'who:vote' => ['p' => $ids[array_rand($ids)]],
        'bluff:write', 'doodle:write', 'year:write', 'phone:write', 'quip:write2' => ['t' => $t],
        'doodle:draw', 'phone:draw' => ['pic' => 'x'],
        'bluff:vote', 'doodle:vote' => ['i' => array_rand(array_filter($d['opts'], fn ($o) => !$o['own']))],
        'quip:write' => ['t' => [$t, $t . '!']],
        'quip:vote', 'quip:vote2' => ['p' => ($a = array_values(array_filter(array_column($d['ans'], 'id'), fn ($x) => $x !== $id)))[array_rand($a)]],
        'year:guess' => ['p' => ($a = array_values(array_diff($d['who'], [$id])))[array_rand($a)]],
        'phone:like' => ['i' => array_rand(array_filter($d['pages'], fn ($p) => $p['by'] !== $id))],
        'spy:talk' => $d['spy'] && random_int(0, 9) === 0 ? ['place' => $d['list'][0]] : [],
        'spy:vote' => ['p' => $others[array_rand($others)]],
        'spy:last' => ['place' => $d['list'][array_rand($d['list'])]],
        'santa:roles', 'santa:talk' => [],
        'santa:night' => ['p' => ($a = array_values(array_diff($d['alive'], [$id], $d['pals'] ?? [], [$d['saved'] ?? ''])))[array_rand($a)]],
        'santa:vote' => ['p' => ($a = [...array_diff($d['alive'], [$id]), 'skip'])[array_rand($a)]],
    };
}

$times = (int) ($argv[1] ?? 40);
$stat = [];
foreach (Room::GAMES as $game => [, $min]) {
    for ($n = $min; $n <= 8; $n++) {
        for ($k = 0; $k < $times; $k++) {
            $s = Room::fresh();
            $s['code'] = '1234';
            for ($i = 0; $i < $n; $i++) {
                Room::join($s, "Игрок $i", $i);
            }
            $mode = $k % 4; // 0 — все отвечают, 1 — часть молчит, 2 — никто не отвечает, 3 — кто-то выходит
            Room::start($s, $game, array_map(fn ($i) => ['q' => "В$i", 'o' => array_slice(['да', 'нет', 'не знаю', 'может'], 0, 2 + $i % 3)], range(0, random_int(2, 25))));
            for ($step = 0; $s['stage'] === 'game'; $step++) {
                if ($step > 400) {
                    throw new Exception("$game зависла: {$s['g']['phase']}");
                }
                $s = json_decode(json_encode($s), true); // как после базы
                $seq = $s['g']['seq'];
                $ids = Room::game($s)->need();
                shuffle($ids);
                $tv = Room::view($s, null);
                $hide = json_encode($tv, JSON_UNESCAPED_UNICODE);
                foreach ($s['players'] as $p) {
                    str_contains($hide, $p['token']) && throw new Exception('токен в ответе');
                }
                if ($game === 'spy' && $s['g']['phase'] === 'talk' && (isset($tv['d']['place']) || isset($tv['d']['spy']))) {
                    throw new Exception('ТВ видит шпиона');
                }
                foreach ($ids as $id) {
                    if ($mode === 2 || ($mode === 1 && random_int(0, 2) === 0)) {
                        continue;
                    }
                    if ($mode === 3 && random_int(0, 60) === 0) {
                        Room::leave($s, $id);
                    } else {
                        $v = Room::view($s, $id);
                        $active = Room::game($s)->active();
                        try {
                            Room::game($s)->act($id, answer($v, $id, $active) + ['pic' => null]);
                        } catch (Oops $e) {
                            if (!str_contains($e->getMessage(), 'правда')) {
                                throw $e;
                            }
                        }
                    }
                    if ($s['stage'] !== 'game' || $s['g']['seq'] !== $seq) {
                        break;
                    }
                }
                if ($s['stage'] === 'game' && $s['g']['seq'] === $seq) {
                    if ($mode === 2) {
                        $s['deadline'] = 1;
                        Room::tick($s);
                    } else {
                        Room::game($s)->advance();
                    }
                }
            }
            $win = $s['final']['win'] ?? '';
            if ($s['stage'] === 'final') {
                Room::evening($s);
                $e = Room::view($s, null)['final'];
                $here = count(array_filter($s['players'], fn ($p) => !$p['gone']));
                if ($s['stage'] !== 'evening' || count($e['rows']) !== $here || isset($s['pack'])) {
                    throw new Exception("$game: неверные итоги вечера");
                }
                $s['stage'] = 'final';
            }
            if ($s['stage'] === 'final' && $mode === 0) {
                $stat["$game $n"][] = $step;
                if ($game === 'santa') {
                    $stat["win $n"][$win] = ($stat["win $n"][$win] ?? 0) + 1;
                }
            }
        }
    }
    echo "ok $game\n";
}
foreach ($stat as $k => $x) {
    echo str_starts_with($k, 'win') ? "$k: " . json_encode($x) . "\n" : '';
}
