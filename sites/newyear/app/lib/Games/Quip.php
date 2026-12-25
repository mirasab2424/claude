<?php

namespace NY\Games;

use NY\Oops;

/** «Кто смешнее»: дуэли ответов на одну фразу, в конце общий раунд. */
final class Quip extends Game
{
    public function start(): void
    {
        $o = $this->g['order'];
        $n = count($o);
        $this->g['duels'] = [];
        foreach ($this->pick('quip', $n) as $i => $q) {
            $this->g['duels'][] = ['q' => $q, 'a' => $o[$i], 'b' => $o[($i + 1) % $n], 'ans' => []];
        }
        $this->g['rounds'] = $n + 1;
        $this->g['last'] = $this->pick('quipfinal', 1)[0];
        $this->g['ans'] = $this->g['votes'] = [];
        $this->phase('write', 120, true);
    }

    private function duel(): array
    {
        return $this->g['duels'][$this->g['round'] - 1];
    }

    public function need(): array
    {
        return match ($this->g['phase']) {
            'write', 'write2', 'vote2' => $this->active(),
            'vote' => array_values(array_diff($this->active(), [$this->duel()['a'], $this->duel()['b']])),
            default => [],
        };
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        switch ($this->g['phase']) {
            case 'write':
                $texts = is_array($d['t'] ?? null) ? array_values($d['t']) : [];
                $k = $filled = 0;
                foreach ($this->g['duels'] as &$x) {
                    if ($x['a'] === $id || $x['b'] === $id) {
                        $t = \NY\Room::text($texts[$k++] ?? '', 80);
                        if ($t !== '') {
                            $x['ans'][$id] = $t;
                            $filled++;
                        }
                    }
                }
                unset($x);
                if (!$filled || ($filled < $k && empty($d['auto']))) {
                    throw new Oops('Заполните оба ответа.');
                }
                break;
            case 'write2':
                $this->g['ans'][$id] = self::text($d['t'] ?? '', 80);
                break;
            case 'vote':
                $p = $d['p'] ?? null;
                if (!in_array($p, [$this->duel()['a'], $this->duel()['b']], true)) {
                    throw new Oops('Выберите один из двух ответов.');
                }
                $this->g['votes'][$id] = $p;
                break;
            case 'vote2':
                $p = $d['p'] ?? null;
                if (!is_string($p) || !isset($this->g['ans'][$p]) || $p === $id) {
                    throw new Oops('Выберите чужой ответ.');
                }
                $this->g['votes'][$id] = $p;
        }
        $this->done($id);
    }

    /** Следующая дуэль. Если ответил только один — ему очко без голосования; если никто — пропускаем. */
    private function next(): void
    {
        $this->g['votes'] = [];
        while (++$this->g['round'] < $this->g['rounds']) {
            $x = $this->duel();
            if (count($x['ans']) === 2) {
                $this->phase('vote', 30, true);
                return;
            }
            foreach (array_keys($x['ans']) as $id) {
                $this->add($id, 2);
            }
        }
        $this->phase('write2', 75, true);
    }

    public function advance(): void
    {
        switch ($this->g['phase']) {
            case 'write':
            case 'reveal':
                $this->next();
                break;
            case 'vote':
                foreach ($this->g['votes'] as $p) {
                    $this->add($p, 1);
                }
                $n = array_count_values($this->g['votes']);
                if (count($n) === 1 && reset($n) >= 2) {
                    $this->add((string) array_key_first($n), 1);
                }
                $this->phase('reveal', 11);
                break;
            case 'write2':
                $this->g['votes'] = [];
                if (count($this->g['ans']) < 2) {
                    $this->finish();
                    break;
                }
                $k = array_keys($this->g['ans']);
                shuffle($k);
                $this->g['mix'] = $k;
                $this->phase('vote2', 45, true);
                break;
            case 'vote2':
                foreach ($this->g['votes'] as $p) {
                    $this->add($p, 2);
                }
                $this->phase('reveal2', 18);
                break;
            default:
                $this->finish();
        }
    }

    public function view(?string $id): array
    {
        $ph = $this->g['phase'];
        if ($ph === 'write') {
            $qs = $id === null ? [] : array_values(array_filter($this->g['duels'], fn ($x) => $x['a'] === $id || $x['b'] === $id));
            return ['qs' => array_map(fn ($x) => ['q' => $x['q'], 'my' => $x['ans'][$id] ?? ''], $qs)];
        }
        if ($ph === 'write2') {
            return ['q' => $this->g['last'], 'my' => $id === null ? null : $this->g['ans'][$id] ?? null];
        }
        $two = in_array($ph, ['vote2', 'reveal2'], true);
        $ans = $two ? array_map(fn ($p) => ['id' => $p, 't' => $this->g['ans'][$p]], $this->g['mix'])
            : array_map(fn ($p) => ['id' => $p, 't' => $this->duel()['ans'][$p]], [$this->duel()['a'], $this->duel()['b']]);
        $v = ['q' => $two ? $this->g['last'] : $this->duel()['q'], 'ans' => $ans, 'my' => $id === null ? null : $this->g['votes'][$id] ?? null];
        if ($ph === 'vote' || $ph === 'vote2') {
            $v['duel'] = !$two && $id !== null && in_array($id, [$this->duel()['a'], $this->duel()['b']], true);
        } else {
            $v['votes'] = (object) $this->g['votes'];
        }
        return $v;
    }
}
