<?php

namespace NY\Games;

use NY\Oops;

/** «Чей это год?»: все честно отвечают на один вопрос, потом угадывают авторов. */
final class Year extends Game
{
    public function start(): void
    {
        $n = count($this->g['order']) <= 5 ? 3 : 2;
        $this->g['qs'] = $this->pick('year', $n);
        $this->g['qi'] = -1;
        $this->ask();
    }

    private function ask(): void
    {
        $this->g['qi']++;
        $this->g['ans'] = $this->g['mix'] = [];
        $this->g['round'] = 0;
        $this->g['rounds'] = 1;
        $this->phase('write', 100, true);
    }

    private function next(): void
    {
        if (!$this->g['mix']) {
            isset($this->g['qs'][$this->g['qi'] + 1]) ? $this->ask() : $this->finish();
            return;
        }
        $this->g['cur'] = array_shift($this->g['mix']);
        $this->g['round']++;
        $this->g['votes'] = [];
        $this->phase('guess', 30, true);
    }

    public function need(): array
    {
        return match ($this->g['phase']) {
            'write' => $this->active(),
            'guess' => array_values(array_diff($this->active(), [$this->g['cur']])),
            default => [],
        };
    }

    /** Кто уже ответил на «угадай автора», выдал бы автора: ждём всех, кроме него. */
    public function secretDone(): bool
    {
        return $this->g['phase'] === 'guess';
    }

    public function act(string $id, array $d): void
    {
        if ($this->g['phase'] === 'write') {
            $this->must($id);
            $this->g['ans'][$id] = self::text($d['t'] ?? '', 120);
        } else {
            $this->must($id);
            $p = $d['p'] ?? null;
            if ($p === $id || !is_string($p) || !in_array($p, $this->g['who'], true)) {
                throw new Oops('Выберите другого игрока.');
            }
            $this->g['votes'][$id] = $p;
        }
        $this->done($id);
    }

    public function advance(): void
    {
        switch ($this->g['phase']) {
            case 'write':
                $k = array_map('strval', array_keys($this->g['ans']));
                shuffle($k);
                $this->g['mix'] = $this->g['who'] = $k;
                sort($this->g['who']);
                $this->g['rounds'] = max(1, count($k));
                $this->next();
                break;
            case 'guess':
                foreach ($this->g['votes'] as $id => $p) {
                    $this->add($p === $this->g['cur'] ? $id : $this->g['cur'], 1);
                }
                $this->phase('reveal', 10);
                break;
            default:
                $this->next();
        }
    }

    public function view(?string $id): array
    {
        $v = ['q' => $this->g['qs'][$this->g['qi']], 'qi' => $this->g['qi'] + 1, 'qn' => count($this->g['qs'])];
        if ($this->g['phase'] === 'write') {
            return $v + ['my' => $id === null ? null : $this->g['ans'][$id] ?? null];
        }
        $v += ['t' => $this->g['ans'][$this->g['cur']], 'who' => $this->g['who'], 'own' => $id === $this->g['cur'],
            'my' => $id === null ? null : $this->g['votes'][$id] ?? null];
        if ($this->g['phase'] === 'reveal') {
            $v += ['by' => $this->g['cur'], 'votes' => (object) $this->g['votes']];
        }
        return $v;
    }
}
