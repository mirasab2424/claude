<?php

namespace NY\Games;

use NY\Oops;

/** «Как ты меня знаешь?»: один выбирает о себе, остальные угадывают его выбор. */
final class Know extends Game
{
    public function start(): void
    {
        $n = count($this->g['order']);
        $this->g['rounds'] = $n * ([2 => 5, 3 => 3, 4 => 2][$n] ?? 1);
        $this->g['q'] = $this->pick('know', $this->g['rounds']);
        $this->next();
    }

    private function next(): void
    {
        $live = $this->active();
        $this->g['by'] = $live[$this->g['round'] % count($live)];
        $this->g['round']++;
        $this->g['ans'] = $this->g['gain'] = [];
        $this->phase('ask', 35, true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'ask' ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $i = $d['i'] ?? null;
        if (!is_int($i) || !isset($this->g['q'][$this->g['round'] - 1]['o'][$i])) {
            throw new Oops('Такого варианта нет.');
        }
        $this->g['ans'][$id] = $i;
        $this->done($id);
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'ask') {
            $a = $this->g['ans'][$this->g['by']] ?? null;
            foreach ($this->g['ans'] as $id => $i) {
                if ($a !== null && $i === $a && (string) $id !== $this->g['by']) {
                    $this->g['gain'][$id] = 1;
                    $this->add((string) $id, 1);
                }
            }
            $this->phase('reveal', 10);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    public function view(?string $id): array
    {
        $v = $this->g['q'][$this->g['round'] - 1] + ['by' => $this->g['by'], 'my' => $id === null ? null : $this->g['ans'][$id] ?? null];
        if ($this->g['phase'] === 'reveal') {
            $v += ['a' => $this->g['ans'][$this->g['by']] ?? null, 'ans' => (object) $this->g['ans'], 'gain' => (object) $this->g['gain']];
        }
        return $v;
    }
}
