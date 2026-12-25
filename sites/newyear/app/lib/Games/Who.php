<?php

namespace NY\Games;

/** «Кто из нас…»: все голосуют, очко тем, кто угадал мнение большинства. */
final class Who extends Game
{
    public function start(): void
    {
        $this->g['rounds'] = 8;
        $this->g['q'] = $this->pick('who', 8);
        $this->g['got'] = [];
        $this->next();
    }

    private function next(): void
    {
        $this->g['round']++;
        $this->g['ans'] = [];
        $this->phase('vote', 30, true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'vote' ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $this->g['ans'][$id] = $this->player($d['p'] ?? null);
        $this->done($id);
    }

    private function top(): array
    {
        $n = array_count_values($this->g['ans']);
        return $n ? array_map('strval', array_keys($n, max($n), true)) : [];
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'vote') {
            foreach ($this->g['ans'] as $id => $p) {
                if (in_array($p, $this->top(), true)) {
                    $this->add($id, 1);
                }
            }
            $this->phase('reveal', 11);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    public function view(?string $id): array
    {
        $v = ['q' => $this->g['q'][$this->g['round'] - 1], 'pick' => $this->active(), 'my' => $id === null ? null : $this->g['ans'][$id] ?? null];
        if ($this->g['phase'] === 'reveal') {
            $v += ['ans' => (object) $this->g['ans'], 'top' => $this->top()];
        }
        return $v;
    }
}
