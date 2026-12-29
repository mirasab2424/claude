<?php

namespace NY;

/** Правила комнаты: игроки, ведущий, пауза, запуск игр и то, что видит каждый экран. */
final class Room
{
    /** Запас после конца таймера: телефон успевает сам отправить недописанный ответ. */
    public const GRACE = 1500;
    public const MAX = 8;
    /** Большая комната (класс, праздник): ведущий только ведёт, играют остальные. */
    public const MAX_BIG = 60;
    public const BIG = ['quiz', 'own', 'snow', 'crowd', 'emoji', 'number', 'sync', 'clock'];
    public const TOYS = 10;

    public const GAMES = [
        'bluff' => [Games\Bluff::class, 3],
        'who' => [Games\Who::class, 3],
        'quip' => [Games\Quip::class, 3],
        'doodle' => [Games\Doodle::class, 3],
        'phone' => [Games\Phone::class, 4],
        'spy' => [Games\Spy::class, 4],
        'santa' => [Games\Santa::class, 5],
        'year' => [Games\Year::class, 3],
        'quiz' => [Games\Quiz::class, 2],
        'number' => [Games\Number::class, 2],
        'emoji' => [Games\Emoji::class, 2],
        'snow' => [Games\Snow::class, 2],
        'crowd' => [Games\Crowd::class, 3],
        'me' => [Games\Me::class, 3],
        'own' => [Games\Own::class, 3],
        'clock' => [Games\Clock::class, 2],
        'know' => [Games\Know::class, 2],
        'sync' => [Games\Sync::class, 2],
        'ships' => [Games\Ships::class, 2],
        'four' => [Games\Four::class, 2],
        'pairs' => [Games\Pairs::class, 2],
        'flip' => [Games\Flip::class, 2],
        'safe' => [Games\Safe::class, 2],
        'word' => [Games\Word::class, 2],
    ];
    /** Игры ровно для двоих. */
    public const DUELS = ['ships', 'four', 'pairs', 'flip', 'safe', 'word'];

    public static function fresh(bool $big = false): array
    {
        return ['big' => $big, 'teams' => 0, 'rev' => 1, 'seq' => 0, 'players' => [], 'host' => null, 'stage' => 'lobby', 'game' => null, 'deadline' => 0,
            'total' => 0, 'paused' => 0, 'pace' => 1, 'used' => [], 'g' => null, 'final' => null, 'played' => [], 'log' => []];
    }

    public static function now(): int
    {
        return (int) floor(microtime(true) * 1000);
    }

    public static function pid(array $s, string $token): ?string
    {
        if ($token !== '') {
            foreach ($s['players'] as $id => $p) {
                if (hash_equals($p['token'], $token) && !$p['gone']) {
                    return (string) $id;
                }
            }
        }
        return null;
    }

    public static function text(mixed $v, int $max): string
    {
        $v = is_string($v) ? $v : '';
        $v = mb_scrub($v, 'UTF-8');
        $v = trim(preg_replace('/[\s\p{Cc}\x{200B}\x{2028}-\x{202E}]+/u', ' ', $v) ?? '');
        return mb_substr($v, 0, $max);
    }

    public static function join(array &$s, string $name, int $toy): string
    {
        $name = self::text($name, 14);
        if ($name === '') {
            throw new Oops('Напишите имя, чтобы вас узнали.');
        }
        $here = array_filter($s['players'], fn ($p) => !$p['gone']);
        $big = !empty($s['big']);
        if (count($here) >= ($big ? self::MAX_BIG + 1 : self::MAX)) {
            throw new Oops('В комнате уже ' . ($big ? self::MAX_BIG : self::MAX) . ' игроков. Можно играть вдвоём с одного телефона.');
        }
        foreach ($here as $p) {
            if (mb_strtolower($p['name']) === mb_strtolower($name)) {
                throw new Oops('Имя «' . $name . '» уже занято. Добавьте букву или прозвище.');
            }
        }
        $busy = array_column($here, 'toy');
        $toy = max(0, min(self::TOYS - 1, $toy));
        for ($i = 0; in_array($toy, $busy, true) && $i < self::TOYS; $i++) {
            $toy = ($toy + 1) % self::TOYS;
        }
        $id = 'p' . (count($s['players']) + 1);
        $s['players'][$id] = ['name' => $name, 'toy' => $toy, 'token' => bin2hex(random_bytes(16)), 'stars' => 0, 'gone' => false];
        $s['host'] ??= $id;
        if ($big && $s['host'] !== $id) {
            $s['players'][$id]['team'] = self::smallTeam($s, $id);
            if ($s['stage'] === 'game') { // опоздавший ученик сразу в игре
                $s['g']['order'][] = $id;
                $s['g']['score'][$id] = 0;
            }
        }
        return $id;
    }

    /** Команда, где меньше всего игроков. */
    private static function smallTeam(array $s, string $me): int
    {
        if (!$s['teams']) {
            return 0;
        }
        $n = array_fill(0, $s['teams'], 0);
        foreach ($s['players'] as $id => $p) {
            if (!$p['gone'] && (string) $id !== $s['host'] && (string) $id !== $me && isset($p['team'], $n[$p['team']])) {
                $n[$p['team']]++;
            }
        }
        return array_search(min($n), $n, true);
    }

    public static function teams(array &$s, int $n): void
    {
        if (empty($s['big']) || $s['stage'] === 'game') {
            throw new Oops('Команды выбирают до игры в большой комнате.');
        }
        $s['teams'] = in_array($n, [2, 3, 4], true) ? $n : 0;
        $i = 0;
        foreach ($s['players'] as $id => $p) {
            if (!$p['gone'] && (string) $id !== $s['host']) {
                $s['players'][$id]['team'] = $s['teams'] ? $i++ % $s['teams'] : 0;
            }
        }
    }

    public static function claim(array &$s, string $id): void
    {
        if (!empty($s['big']) && $s['host'] !== null) {
            throw new Oops('В этой комнате уже есть ведущий.');
        }
        $s['host'] = $id;
    }

    public static function leave(array &$s, string $id): void
    {
        if (!isset($s['players'][$id]) || $s['players'][$id]['gone']) {
            return;
        }
        $s['players'][$id]['gone'] = true;
        if ($s['host'] === $id) {
            $s['host'] = null;
            foreach ($s['players'] as $pid => $p) {
                if (!$p['gone'] && empty($s['big'])) { // в классе ведущим сам собой никто не становится
                    $s['host'] = (string) $pid;
                    break;
                }
            }
        }
        if ($s['stage'] === 'game') {
            $game = self::game($s);
            if (count($game->active()) < 2) {
                self::lobby($s);
            } else {
                $game->left($id);
            }
        }
    }

    public static function game(array &$s): Games\Game
    {
        $class = self::GAMES[$s['game']][0];
        return new $class($s);
    }

    public static function start(array &$s, string $game, mixed $pack = null, mixed $opt = null): void
    {
        if (!isset(self::GAMES[$game])) {
            throw new Oops('Такой игры нет.');
        }
        $ids = array_keys(array_filter($s['players'], fn ($p) => !$p['gone']));
        $min = self::GAMES[$game][1];
        if (!empty($s['big'])) {
            if (!in_array($game, self::BIG, true)) {
                throw new Oops('Эта игра не для большой комнаты.');
            }
            $ids = array_values(array_diff(array_map('strval', $ids), [$s['host']]));
            $min = 2;
        }
        if (count($ids) < $min) {
            throw new Oops("Для этой игры нужно минимум $min " . ($min < 5 ? 'игрока' : 'игроков') . '.');
        }
        if (in_array($game, self::DUELS, true) && count($ids) > 2) {
            throw new Oops('Эта игра только для двоих. Создайте для неё отдельную комнату.');
        }
        if ($game === 'own') {
            $s['pack'] = Games\Own::pack($pack);
        }
        $s['opt'] = Games\Quiz::opt($opt);
        shuffle($ids);
        $s['stage'] = 'game';
        $s['game'] = $game;
        $s['final'] = null;
        $s['paused'] = $s['idle'] = 0;
        $s['g'] = ['order' => array_map('strval', $ids), 'score' => array_fill_keys($ids, 0), 'phase' => '', 'done' => [], 'round' => 0, 'rounds' => 1];
        self::game($s)->start();
    }

    public static function lobby(array &$s): void
    {
        $s['stage'] = 'lobby';
        $s['game'] = $s['g'] = $s['final'] = null;
        $s['deadline'] = $s['paused'] = 0;
        unset($s['pack']);
    }

    /** Итоги вечера: каждому — звание за игру, где он выступил лучше всего. Звания не повторяются. */
    public static function evening(array &$s): void
    {
        $log = $s['log'] ?? [];
        if (!$log) {
            throw new Oops('Сначала сыграйте хотя бы одну игру.');
        }
        usort($log, fn ($a, $b) => $a[2] <=> $b[2]);
        $title = [];
        foreach ($log as [$game, $id, $place]) {
            if ($place <= 3 && !isset($title[$id]) && !in_array($game, $title, true)) {
                $title[$id] = $game;
            }
        }
        $rows = [];
        foreach ($s['players'] as $id => $p) {
            if (!$p['gone'] && (empty($s['big']) || (string) $id !== $s['host'])) {
                $rows[] = ['id' => (string) $id, 'stars' => $p['stars'], 'title' => $title[$id] ?? null];
            }
        }
        usort($rows, fn ($a, $b) => $b['stars'] <=> $a['stars']);
        foreach ($rows as $i => $r) {
            $rows[$i]['place'] = $i && $rows[$i - 1]['stars'] === $r['stars'] ? $rows[$i - 1]['place'] : $i + 1;
        }
        self::lobby($s);
        $s['stage'] = 'evening';
        $s['final'] = ['rows' => $rows, 'games' => count($s['played'])];
    }

    public static function pause(array &$s): void
    {
        if ($s['stage'] !== 'game') {
            return;
        }
        if ($s['paused']) {
            $s['deadline'] = self::now() + $s['paused'];
            if (isset($s['g']['t0'])) {
                $s['g']['t0'] = $s['deadline'] - $s['g']['after'];
            }
            $s['paused'] = 0;
        } elseif ($s['deadline'] && $s['g']['phase'] !== 'run') {
            $s['paused'] = max(3000, $s['deadline'] - self::now());
            $s['deadline'] = 0;
        }
    }

    /** Двигает игру, если вышло время. Если комнату никто не открывал долго, догоняем не больше чем на одну фазу за запрос. */
    public static function tick(array &$s): bool
    {
        if ($s['stage'] === 'game' && $s['deadline'] && self::now() >= $s['deadline'] + self::GRACE) {
            $game = self::game($s);
            // Четыре фазы подряд никто не ответил — все ушли к столу, заканчиваем игру.
            if ($game->need() && !$s['g']['done'] && ($s['idle'] = ($s['idle'] ?? 0) + 1) >= 4) {
                self::lobby($s);
                return true;
            }
            $game->advance();
            return true;
        }
        return false;
    }

    public static function due(int $deadline): bool
    {
        return $deadline && self::now() >= $deadline + self::GRACE;
    }

    /** Что видит экран: $id — игрок, null — телевизор. Чужие секреты сюда не попадают. */
    public static function view(array $s, ?string $id): array
    {
        $players = [];
        foreach ($s['players'] as $pid => $p) {
            $players[] = ['id' => (string) $pid, 'name' => $p['name'], 'toy' => $p['toy'], 'stars' => $p['stars'], 'gone' => $p['gone']] + (empty($s['teams']) ? [] : ['team' => $p['team'] ?? null]);
        }
        $v = ['big' => !empty($s['big']), 'teams' => $s['teams'] ?? 0, 'code' => $s['code'], 'rev' => $s['rev'], 'now' => self::now(), 'me' => $id, 'host' => $s['host'], 'players' => $players,
            'stage' => $s['stage'], 'game' => $s['game'], 'pace' => $s['pace'], 'played' => $s['played'],
            'deadline' => $s['deadline'], 'total' => $s['total'], 'paused' => $s['paused'], 'final' => $s['final']];
        if ($s['stage'] === 'game') {
            $g = $s['g'];
            $game = self::game($s);
            $need = $game->need();
            $v += ['phase' => $g['phase'], 'seq' => $g['seq'], 'round' => $g['round'], 'rounds' => $g['rounds'], 'score' => $g['score'], 'order' => $g['order'],
                'need' => count($need), 'done' => count(array_intersect($need, $g['done'])),
                'doneIds' => $game->secretDone() ? [] : $g['done'],
                'mine' => $id !== null && in_array($id, $g['done'], true),
                'playing' => $id !== null && in_array($id, $g['order'], true),
                'wait' => $id !== null && in_array($id, $need, true) && !in_array($id, $g['done'], true),
                'd' => $game->view($id)];
        }
        return $v;
    }
}
