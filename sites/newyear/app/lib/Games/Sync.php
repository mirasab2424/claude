<?php

namespace NY\Games;

use NY\Oops;

/** «Одна мысль на двоих»: шесть вариантов, нужно не сговариваясь выбрать одинаковый. */
final class Sync extends Game
{
    public function start(): void
    {
        $this->g['rounds'] = 10;
        $this->g['q'] = $this->pick('sync', 10);
        $this->g['same'] = 0;
        $this->next();
    }

    private function next(): void
    {
        $this->g['round']++;
        $this->g['ans'] = $this->g['gain'] = [];
        $this->phase('ask', 25, true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'ask' ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $i = $d['i'] ?? null;
        if (!is_int($i) || !isset($this->g['q'][$this->g['round'] - 1]['six'][$i])) {
            throw new Oops('Такого варианта нет.');
        }
        $this->g['ans'][$id] = $i;
        $this->done($id);
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'ask') {
            $cnt = array_count_values($this->g['ans']);
            foreach ($this->g['ans'] as $id => $i) {
                $this->g['gain'][$id] = $cnt[$i] - 1;
                $this->add((string) $id, $cnt[$i] - 1);
            }
            $this->g['same'] += $cnt && max($cnt) > 1 ? 1 : 0;
            $this->phase('reveal', 8);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            // Вдвоём очки всегда равны, поэтому итог общий.
            $this->finish(count($this->g['order']) === 2 ? ['together' => $this->g['same'], 'of' => $this->g['rounds']] : []);
        }
    }

    public function view(?string $id): array
    {
        $v = $this->g['q'][$this->g['round'] - 1] + ['my' => $id === null ? null : $this->g['ans'][$id] ?? null];
        if ($this->g['phase'] === 'reveal') {
            $v += ['ans' => (object) $this->g['ans'], 'gain' => (object) $this->g['gain']];
        }
        return $v;
    }
}
