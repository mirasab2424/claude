<?php

namespace NY\Games;

use NY\Oops;

/** «Четыре в ряд»: игрушки падают в столбики, до двух побед. */
final class Four extends Game
{
    private const W = 7;
    private const H = 6;

    public function start(): void
    {
        $this->g['rounds'] = 3;
        $this->next();
    }

    private function next(): void
    {
        $this->g['round']++;
        $this->g['turn'] = ($this->g['round'] - 1) % 2;
        $this->g['map'] = str_repeat('.', self::W * self::H); // строка 0 — нижняя
        $this->g['line'] = [];
        $this->g['last'] = $this->g['win'] = null;
        $this->phase('turn', 45, true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'turn' ? [$this->g['order'][$this->g['turn']]] : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $c = $d['c'] ?? null;
        if (!is_int($c) || $c < 0 || $c >= self::W) {
            throw new Oops('Такого столбика нет.');
        }
        if (!in_array($c, $this->free(), true)) {
            throw new Oops('Этот столбик уже полный.');
        }
        $this->drop($c);
        $this->done($id);
    }

    private function free(): array
    {
        return array_values(array_filter(range(0, self::W - 1), fn ($c) => $this->g['map'][self::W * (self::H - 1) + $c] === '.'));
    }

    private function drop(int $c): void
    {
        for ($i = $c; $this->g['map'][$i] !== '.'; $i += self::W);
        $map = $this->g['map'];
        $map[$i] = (string) $this->g['turn'];
        $this->g['map'] = $map;
        $this->g['last'] = $i;
        $this->g['line'] = self::line($map, $i);
    }

    /** Клетки выигрышной линии через клетку $i или пустой список. */
    private static function line(string $map, int $i): array
    {
        $x = $i % self::W;
        $y = intdiv($i, self::W);
        $all = [];
        foreach ([[1, 0], [0, 1], [1, 1], [1, -1]] as [$dx, $dy]) {
            $row = [$i];
            foreach ([1, -1] as $s) {
                for ($k = 1; ; $k++) {
                    $a = $x + $dx * $s * $k;
                    $b = $y + $dy * $s * $k;
                    if ($a < 0 || $b < 0 || $a >= self::W || $b >= self::H || $map[$b * self::W + $a] !== $map[$i]) {
                        break;
                    }
                    $row[] = $b * self::W + $a;
                }
            }
            if (count($row) >= 4) {
                $all = array_merge($all, $row);
            }
        }
        return array_values(array_unique($all));
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'turn') {
            if (!$this->g['done']) {
                $free = $this->free();
                $this->drop($free[array_rand($free)]);
            }
            if ($this->g['line']) {
                $this->g['win'] = $this->g['order'][$this->g['turn']];
                $this->add($this->g['win'], 1);
            }
            if ($this->g['line'] || !$this->free()) {
                $this->phase('reveal', 9);
                return;
            }
            $this->g['turn'] = 1 - $this->g['turn'];
            $this->phase('turn', 45, true);
        } elseif ($this->g['round'] < $this->g['rounds'] && max($this->g['score']) < 2) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    public function view(?string $id): array
    {
        return ['map' => $this->g['map'], 'turn' => $this->g['order'][$this->g['turn']], 'last' => $this->g['last'], 'line' => $this->g['line'], 'win' => $this->g['win']];
    }
}
