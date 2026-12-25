<?php

namespace NY\Games;

use NY\Oops;
use NY\Room;

/** «Поймай мандарин»: игрушки выскакивают на всех телефонах разом, ловить нужно только мандарины. Читать не нужно. */
final class Grab extends Game
{
    private const COUNT = 10;
    private const STEPS = [1300, 1100, 950, 800];

    public function start(): void
    {
        $this->g['rounds'] = count(self::STEPS);
        $this->next();
    }

    private function next(): void
    {
        $step = self::STEPS[$this->g['round']++];
        $kinds = [0, 0, 0, 0, 0];
        while (count($kinds) < self::COUNT) {
            $kinds[] = random_int(1, Room::TOYS - 1);
        }
        shuffle($kinds);
        $this->g['toys'] = array_map(fn ($k) => [$k, random_int(12, 88), random_int(12, 88)], $kinds);
        $this->g['step'] = $step;
        $this->g['ans'] = $this->g['gain'] = [];
        $this->g['after'] = $step * self::COUNT + 6000;
        // 7 секунд до старта: все телефоны успевают узнать о раунде.
        $this->phase('run', 7 + $this->g['after'] / 1000);
        $this->g['t0'] = Room::now() + 7000;
    }

    public function need(): array
    {
        return $this->g['phase'] === 'run' ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        if (isset($this->g['ans'][$id])) {
            throw new Oops('Результат уже записан.');
        }
        $hits = is_array($d['hits'] ?? null) ? array_filter($d['hits'], fn ($x) => is_int($x) && $x >= 0 && $x <= $this->g['step']) : [];
        $hits = array_slice($hits, 0, count(array_filter($this->g['toys'], fn ($t) => $t[0] === 0)));
        $miss = max(0, min(self::COUNT, is_int($d['miss'] ?? null) ? $d['miss'] : 0));
        // За мандарин 5 очков и до 5 за скорость, за чужую игрушку минус 3.
        $sum = 0;
        foreach ($hits as $ms) {
            $sum += 5 + (int) round(5 * (1 - $ms / $this->g['step']));
        }
        $this->g['ans'][$id] = [count($hits), $miss];
        $this->g['gain'][$id] = max(0, $sum - 3 * $miss);
        $this->done($id);
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'run') {
            foreach ($this->g['gain'] as $id => $n) {
                $this->add($id, $n);
            }
            unset($this->g['t0']);
            $this->phase('reveal', 9);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    public function view(?string $id): array
    {
        if ($this->g['phase'] === 'reveal') {
            return ['ans' => (object) $this->g['ans'], 'gain' => (object) $this->g['gain']];
        }
        return ['toys' => $this->g['toys'], 'step' => $this->g['step'], 't0' => $this->g['t0'] ?? 0, 'my' => $id === null ? null : $this->g['ans'][$id] ?? null];
    }
}
