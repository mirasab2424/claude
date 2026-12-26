<?php

namespace NY\Games;

use NY\Oops;
use NY\Room;

/** «Внутренние куранты»: остановить невидимые часы ровно на нужной секунде. */
final class Clock extends Game
{
    public function start(): void
    {
        $this->g['rounds'] = 4;
        $this->g['targets'] = [7000, 12000, 15000, 20270];
        $this->next();
    }

    private function next(): void
    {
        $t = $this->g['targets'][$this->g['round']++];
        $this->g['ans'] = $this->g['gain'] = [];
        $this->g['after'] = $t + 10000;
        // 7 секунд до старта (в большой комнате 13): все телефоны успевают узнать о раунде.
        $lead = $this->big() ? 13 : 7;
        $this->phase('run', $lead + $this->g['after'] / 1000);
        $this->g['t0'] = Room::now() + $lead * 1000;
    }

    public function need(): array
    {
        return $this->g['phase'] === 'run' ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $ms = $d['ms'] ?? null;
        if (!is_int($ms) || $ms < 0 || $ms > 60000) {
            throw new Oops('Не получилось засечь время.');
        }
        if (isset($this->g['ans'][$id])) {
            throw new Oops('Вы уже остановили часы.');
        }
        $this->g['ans'][$id] = $ms;
        $this->done($id);
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'run') {
            $t = $this->g['targets'][$this->g['round'] - 1];
            $diff = array_map(fn ($ms) => abs($ms - $t), $this->g['ans']);
            asort($diff);
            $i = 0;
            foreach ($diff as $id => $x) {
                $gain = $this->prize($i++) + ($x <= 200 ? 2 : 0);
                $this->g['gain'][$id] = $gain;
                $this->add($id, $gain);
            }
            unset($this->g['t0']);
            $this->phase('reveal', 11);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    public function view(?string $id): array
    {
        $v = ['target' => $this->g['targets'][$this->g['round'] - 1], 't0' => $this->g['t0'] ?? 0, 'my' => $id === null ? null : $this->g['ans'][$id] ?? null];
        if ($this->g['phase'] === 'reveal') {
            $v += ['ans' => (object) $this->g['ans'], 'gain' => (object) $this->g['gain']];
        }
        return $v;
    }
}
