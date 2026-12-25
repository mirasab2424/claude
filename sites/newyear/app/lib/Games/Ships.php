<?php

namespace NY\Games;

use NY\Oops;

/** «Морской бой»: поле 8×8, корабли расставляет телефон, соперники стреляют по очереди. */
final class Ships extends Game
{
    public const SIDE = 8;
    private const FLEET = [4, 3, 2, 2, 1, 1, 1];

    public function start(): void
    {
        foreach ($this->g['order'] as $id) {
            $this->g['fleet'][$id] = self::fleet();
            $this->g['shots'][$id] = []; // выстрелы по полю этого игрока
        }
        $this->g['turn'] = 0;
        $this->g['last'] = null;
        $this->phase('place', 60, true);
    }

    /** Случайная расстановка: корабли не касаются друг друга даже углами. */
    private static function fleet(): array
    {
        while (true) {
            $busy = $ships = [];
            foreach (self::FLEET as $len) {
                $free = [];
                for ($c = 0; $c < self::SIDE ** 2; $c++) {
                    foreach ([1, self::SIDE] as $step) {
                        if ($step === 1 ? $c % self::SIDE + $len > self::SIDE : intdiv($c, self::SIDE) + $len > self::SIDE) {
                            continue;
                        }
                        $ship = range($c, $c + $step * ($len - 1), $step);
                        if (!array_intersect($ship, $busy)) {
                            $free[] = $ship;
                        }
                    }
                }
                if (!$free) {
                    continue 2;
                }
                $ship = $free[array_rand($free)];
                $ships[] = $ship;
                $busy = array_merge($busy, $ship, self::around($ship));
            }
            return $ships;
        }
    }

    private static function around(array $ship): array
    {
        $out = [];
        foreach ($ship as $c) {
            for ($y = -1; $y <= 1; $y++) {
                for ($x = -1; $x <= 1; $x++) {
                    $a = $c % self::SIDE + $x;
                    $b = intdiv($c, self::SIDE) + $y;
                    if ($a >= 0 && $b >= 0 && $a < self::SIDE && $b < self::SIDE) {
                        $out[] = $b * self::SIDE + $a;
                    }
                }
            }
        }
        return array_values(array_diff(array_unique($out), $ship));
    }

    private function shooter(): string
    {
        return $this->g['order'][$this->g['turn']];
    }

    private function target(): string
    {
        return $this->g['order'][1 - $this->g['turn']];
    }

    public function need(): array
    {
        return match ($this->g['phase']) {
            'place' => $this->active(),
            'turn' => [$this->shooter()],
            default => [],
        };
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        if ($this->g['phase'] === 'place') {
            if (empty($d['mix'])) {
                $this->done($id);
            } elseif (!in_array($id, $this->g['done'], true)) {
                $this->g['fleet'][$id] = self::fleet();
            }
            return;
        }
        $c = $d['c'] ?? null;
        if (!is_int($c) || $c < 0 || $c >= self::SIDE ** 2) {
            throw new Oops('Такой клетки нет.');
        }
        if (in_array($c, $this->g['shots'][$this->target()], true)) {
            throw new Oops('Эта клетка уже открыта.');
        }
        $this->shoot($c);
        $this->done($id);
    }

    private function shoot(int $c): void
    {
        $to = $this->target();
        $shots = &$this->g['shots'][$to];
        $shots[] = $c;
        $res = 'miss';
        foreach ($this->g['fleet'][$to] as $ship) {
            if (in_array($c, $ship, true)) {
                $res = 'hit';
                $this->add($this->shooter(), 1);
                if (!array_diff($ship, $shots)) {
                    $res = 'sunk';
                    $shots = array_values(array_unique(array_merge($shots, self::around($ship))));
                }
            }
        }
        $this->g['last'] = ['by' => $this->shooter(), 'c' => $c, 'r' => $res];
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'end') {
            $this->finish();
            return;
        }
        if ($this->g['phase'] === 'turn') {
            if (!$this->g['done']) {
                // Время вышло — стреляем наугад, чтобы соперник не ждал.
                $free = array_values(array_diff(range(0, self::SIDE ** 2 - 1), $this->g['shots'][$this->target()]));
                $this->shoot($free[array_rand($free)]);
            }
            if (!array_diff(array_merge(...$this->g['fleet'][$this->target()]), $this->g['shots'][$this->target()])) {
                $this->phase('end', 15);
                return;
            }
            if ($this->g['last']['r'] === 'miss') {
                $this->g['turn'] = 1 - $this->g['turn'];
            }
        }
        $this->phase('turn', 45, true);
    }

    public function view(?string $id): array
    {
        $end = $this->g['phase'] === 'end';
        $maps = [];
        foreach ($this->g['order'] as $p) {
            $map = str_repeat('.', self::SIDE ** 2);
            foreach ($this->g['shots'][$p] as $c) {
                $map[$c] = 'o';
            }
            foreach ($this->g['fleet'][$p] as $ship) {
                $sunk = !array_diff($ship, $this->g['shots'][$p]);
                foreach ($ship as $c) {
                    if ($map[$c] === 'o') {
                        $map[$c] = $sunk ? '#' : 'x';
                    } elseif ($end || $p === $id) {
                        $map[$c] = 's';
                    }
                }
            }
            $maps[$p] = $map;
        }
        return ['maps' => $maps, 'turn' => $this->shooter(), 'last' => $this->g['last']];
    }
}
