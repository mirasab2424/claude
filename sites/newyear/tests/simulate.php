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
        'quiz:ask', 'emoji:ask', 'own:ask', 'snow:ask' => ['i' => array_rand($d['o'])],
        'crowd:ask' => ['t' => ['Мандарин', 'мандарины', 'ёлка', 'Елки', 'снег', $t][random_int(0, 5)]],
        'number:ask' => ['n' => random_int(0, 3000)],
        'clock:run' => ['ms' => $d['target'] + random_int(-900, 900)],
        'know:ask' => ['i' => array_rand($d['o'])],
        'sync:ask' => ['i' => array_rand($d['six'])],
        'ships:place' => [],
        'ships:turn' => ['c' => ($a = array_values(array_filter(range(0, 63), fn ($c) => $d['maps'][$others[0]][$c] === '.')))[array_rand($a)]],
        'four:turn' => ['c' => ($a = array_values(array_filter(range(0, 6), fn ($c) => $d['map'][35 + $c] === '.')))[array_rand($a)]],
        'pairs:turn' => ['c' => ($a = array_keys($d['map'], null, true))[array_rand($a)]],
        'flip:turn' => ['c' => $d['can'][array_rand($d['can'])]],
        'safe:set', 'safe:ask' => ['t' => ($a = range(0, 9)) && shuffle($a) ? implode('', array_slice($a, 0, 4)) : ''],
        'word:write' => ['t' => ['снежинка', 'Ёлка', 'мандарин'][random_int(0, 2)]],
        'word:play' => ['t' => ($a = array_values(array_diff(mb_str_split('абвгдежзийклмнопрстуфхцчшщъыьэюя'), $d['side'][$id]['used'])))[array_rand($a)]],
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

foreach ([['Мандарин', 'мандарины'], ['Ёлка', 'елки'], ['Гирлянда', 'гирлянды'], ['Снег', 'снег!']] as [$a, $b]) {
    NY\Games\Crowd::stem($a) === NY\Games\Crowd::stem($b) || throw new Exception("слова не совпали: $a, $b");
}
NY\Games\Crowd::stem('кот') !== NY\Games\Crowd::stem('кит') || throw new Exception('склеились разные слова');
foreach (['небо', 'корабля', 'рубля', 'сухую', 'упорно', 'хлеб', 'ребёнок', 'учёба', 'мудрость', 'сук', 'художник', 'худи', 'себе', 'зебра', 'мебель', 'оскорбляют', 'сигнал', 'хурма', 'небеса', 'снег', 'хобби', 'еда', 'учебник', 'лебедь'] as $w) {
    NY\Games\Crowd::rude($w) && throw new Exception("обычное слово не принято: $w");
}
NY\Games\Crowd::rude('жопа') || throw new Exception('грубое слово прошло');

NY\Games\Flip::took('..............01....10..............', 13, 1) === [14] || throw new Exception('переворот: ход посчитан неверно');
NY\Games\Flip::took('..............01....10..............', 13, 0) === [] || throw new Exception('переворот: разрешён пустой ход');

$times = (int) ($argv[1] ?? 40);
$stat = [];
foreach (Room::GAMES as $game => [, $min]) {
    for ($n = $min; $n <= (in_array($game, Room::DUELS, true) ? 2 : 8); $n++) {
        for ($k = 0; $k < $times; $k++) {
            $s = Room::fresh();
            $s['code'] = '1234';
            for ($i = 0; $i < $n; $i++) {
                Room::join($s, "Игрок $i", $i);
            }
            $mode = $k % 4; // 0 — все отвечают, 1 — часть молчит, 2 — никто не отвечает, 3 — кто-то выходит
            Room::start($s, $game, array_map(fn ($i) => ['q' => "В$i", 'o' => array_slice(['да', 'нет', 'не знаю', 'может'], 0, 2 + $i % 3)], range(0, random_int(2, 25))), ['topic' => ['', 'space', 'kz', 'нет такой'][$k % 4], 'n' => [10, 15, 20, 999][$k % 4]]);
            for ($step = 0; $s['stage'] === 'game'; $step++) {
                if ($step > ($game === 'pairs' ? 4000 : 400)) {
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
                if ($game === 'pairs' && count(array_filter($tv['d']['map'], fn ($k) => $k !== null)) !== count(array_filter($s['g']['own'], fn ($k) => $k !== null)) + ($s['g']['phase'] === 'reveal' || !$s['g']['open'] ? 0 : count($s['g']['open']))) {
                    throw new Exception('пары: видны закрытые карточки');
                }
                foreach ($ids as $id) {
                    $d = Room::view($s, $id)['d'];
                    foreach (array_diff($ids, [$id]) as $x) {
                        if (($game === 'ships' && $s['g']['phase'] !== 'end' && str_contains($d['maps'][$x], 's')) || ($game === 'safe' && $s['g']['phase'] !== 'reveal' && isset(((array) $d['code'])[$x]))) {
                            throw new Exception("$game: соперник видит секрет");
                        }
                    }
                    if ($game === 'pairs' && $mode !== 2) {
                        Room::game($s)->act($id, answer(Room::view($s, $id), $id, $ids)); // первая карточка из двух
                    }
                    for ($more = 0; $game === 'word' && $mode === 0 && $s['g']['phase'] === 'play' && $more < 40 && !in_array($id, $s['g']['done'], true); $more++) {
                        Room::game($s)->act($id, answer(Room::view($s, $id), $id, $ids));
                    }
                    if ($s['g']['seq'] !== $seq) {
                        break;
                    }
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
// Большая комната: 60 учеников, ведущий не играет, кто-то опаздывает и выходит.
foreach (Room::BIG as $game) {
    foreach ([0, 3] as $teams) {
        $s = Room::fresh(true);
        $s['code'] = '1234';
        $host = Room::join($s, 'Учитель', 0);
        for ($i = 0; $i < 58; $i++) {
            Room::join($s, "Ученик $i", $i % 10);
        }
        Room::teams($s, $teams);
        Room::start($s, $game, array_map(fn ($i) => ['q' => "В$i", 'o' => ['да', 'нет', 'может']], range(0, 5)));
        Room::join($s, 'Опоздал', 1);
        Room::join($s, 'Опоздал 2', 1);
        try {
            Room::join($s, 'Лишний', 1);
            throw new Exception('пустили 61-го');
        } catch (Oops) {
        }
        if (in_array($host, $s['g']['order'], true) || count($s['g']['order']) !== 60) {
            throw new Exception("$game: неверный состав большой комнаты");
        }
        for ($step = 0; $s['stage'] === 'game' && $step < 200; $step++) {
            $s = json_decode(json_encode($s), true);
            $seq = $s['g']['seq'];
            foreach (Room::game($s)->need() as $id) {
                Room::game($s)->act($id, answer(Room::view($s, $id), $id, $s['g']['order']));
                if ($s['stage'] !== 'game' || $s['g']['seq'] !== $seq) {
                    break;
                }
            }
            if ($step === 2) {
                Room::leave($s, 'p5');
            }
            if ($s['stage'] === 'game' && $s['g']['seq'] === $seq) {
                Room::game($s)->advance();
            }
        }
        if ($s['stage'] !== 'final' || count($s['final']['rows']) !== 60) {
            throw new Exception("$game: большая комната не дошла до финала");
        }
        Room::evening($s);
        if (count($s['final']['rows']) !== 59) {
            throw new Exception("$game: ведущий попал в итоги");
        }
    }
}
echo "ok 60\n";
foreach ($stat as $k => $x) {
    echo str_starts_with($k, 'win') ? "$k: " . json_encode($x) . "\n" : '';
}
