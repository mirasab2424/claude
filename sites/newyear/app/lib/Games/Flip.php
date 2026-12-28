<?php

namespace NY\Games;

use NY\Oops;

/** «Переворот» (реверси на поле 6×6): зажал чужие фишки с двух сторон — они стали твоими. */
final class Flip extends Game
{
    private const N = 6;

    public function start(): void
    {
        $map = str_repeat('.', self::N * self::N);
        foreach ([14 => '0', 15 => '1', 20 => '1', 21 => '0'] as $i => $c) {
            $map[$i] = $c;
        }
        $this->g['map'] = $map;
        $this->g['turn'] = 0;
        $this->g['last'] = null;
        $this->g['took'] = [];
        $this->g['pass'] = false;
        $this->count();
        $this->phase('turn', 45, true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'turn' ? [$this->g['order'][$this->g['turn']]] : [];
    }

    /** Какие фишки перевернёт ход в клетку $i. */
    public static function took(string $map, int $i, int $who): array
    {
        if ($map[$i] !== '.') {
            return [];
        }
        $all = [];
        for ($dx = -1; $dx <= 1; $dx++) {
            for ($dy = -1; $dy <= 1; $dy++) {
                $row = [];
                for ($x = $i % self::N + $dx, $y = intdiv($i, self::N) + $dy; ($dx || $dy) && $x >= 0 && $y >= 0 && $x < self::N && $y < self::N; $x += $dx, $y += $dy) {
                    $c = $map[$y * self::N + $x];
                    if ($c === (string) $who) {
                        $all = array_merge($all, $row);
                        break;
                    }
                    if ($c === '.') {
                        break;
                    }
                    $row[] = $y * self::N + $x;
                }
            }
        }
        return $all;
    }

    private function moves(int $who): array
    {
        return array_values(array_filter(range(0, self::N ** 2 - 1), fn ($i) => self::took($this->g['map'], $i, $who)));
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $c = $d['c'] ?? null;
        if (!is_int($c) || !in_array($c, $this->moves($this->g['turn']), true)) {
            throw new Oops('Сюда нельзя: нужно зажать хотя бы одну чужую фишку.');
        }
        $this->put($c);
        $this->done($id);
    }

    private function put(int $c): void
    {
        $took = self::took($this->g['map'], $c, $this->g['turn']);
        $map = $this->g['map'];
        foreach ([$c, ...$took] as $i) {
            $map[$i] = (string) $this->g['turn'];
        }
        $this->g['map'] = $map;
        $this->g['last'] = $c;
        $this->g['took'] = $took;
        $this->count();
    }

    private function count(): void
    {
        foreach ($this->g['order'] as $k => $id) {
            $this->g['score'][$id] = substr_count($this->g['map'], (string) $k);
        }
    }

    public function advance(): void
    {
        if ($this->g['phase'] !== 'turn') {
            $this->finish();
            return;
        }
        if (!$this->g['done']) {
            $all = $this->moves($this->g['turn']);
            $this->put($all[array_rand($all)]);
        }
        $foe = 1 - $this->g['turn'];
        $this->g['pass'] = false;
        if ($this->moves($foe)) {
            $this->g['turn'] = $foe;
        } elseif ($this->moves($this->g['turn'])) {
            $this->g['pass'] = true; // сопернику некуда ходить
        } else {
            $this->phase('reveal', 9);
            return;
        }
        $this->phase('turn', 45, true);
    }

    public function view(?string $id): array
    {
        $on = $this->g['phase'] === 'turn';
        return ['map' => $this->g['map'], 'turn' => $this->g['order'][$this->g['turn']], 'can' => $on ? $this->moves($this->g['turn']) : [],
            'last' => $this->g['last'], 'took' => $this->g['took'], 'pass' => $this->g['pass']];
    }
}
