<?php

namespace NY\Games;

use NY\Oops;

/** «Плюс-минус»: ответ — число, очки тем, кто ближе всех. */
final class Number extends Game
{
    public function start(): void
    {
        $this->g['rounds'] = 7;
        $this->g['q'] = $this->pick('numbers', 7);
        $this->next();
    }

    private function next(): void
    {
        $this->g['round']++;
        $this->g['ans'] = $this->g['gain'] = [];
        $this->phase('ask', 40, true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'ask' ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $n = $d['n'] ?? null;
        if (!is_int($n) || $n < 0 || $n > 999999999999) {
            throw new Oops('Нужно целое число.');
        }
        $this->g['ans'][$id] = $n;
        $this->done($id);
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'ask') {
            $a = $this->g['q'][$this->g['round'] - 1]['a'];
            $diff = array_map(fn ($n) => abs($n - $a), $this->g['ans']);
            asort($diff);
            $rank = array_values(array_unique($diff));
            foreach ($diff as $id => $x) {
                $gain = [3, 2, 1][array_search($x, $rank, true)] ?? 0;
                $gain += $x === 0 ? 2 : 0;
                $this->g['gain'][$id] = $gain;
                $this->add($id, $gain);
            }
            $this->phase('reveal', 13);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    public function view(?string $id): array
    {
        $q = $this->g['q'][$this->g['round'] - 1];
        $v = ['q' => $q['q'], 'u' => $q['u'] ?? '', 'my' => $id === null ? null : $this->g['ans'][$id] ?? null];
        if ($this->g['phase'] === 'reveal') {
            $v += ['a' => $q['a'], 'n' => $q['n'] ?? '', 'ans' => (object) $this->g['ans'], 'gain' => (object) $this->g['gain']];
        }
        return $v;
    }
}
