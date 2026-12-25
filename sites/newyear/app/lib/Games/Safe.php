<?php

namespace NY\Games;

use NY\Oops;

/** «Взломай сейф» (быки и коровы): кто раньше угадает чужой код из четырёх разных цифр. */
final class Safe extends Game
{
    public function start(): void
    {
        $this->g['rounds'] = 12;
        foreach ($this->g['order'] as $id) {
            $d = range(0, 9);
            shuffle($d);
            $this->g['code'][$id] = implode('', array_slice($d, 0, 4)); // если свой не придумают
            $this->g['log'][$id] = [];
        }
        $this->phase('set', 45, true);
    }

    public function need(): array
    {
        return in_array($this->g['phase'], ['set', 'ask'], true) ? $this->active() : [];
    }

    private function rival(string $id): string
    {
        return $this->g['order'][$this->g['order'][0] === $id ? 1 : 0];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $t = is_string($d['t'] ?? null) ? trim($d['t']) : '';
        if (!preg_match('/^\d{4}$/D', $t) || count(array_unique(str_split($t))) !== 4) {
            throw new Oops('Нужны четыре разные цифры.');
        }
        if ($this->g['phase'] === 'set') {
            $this->g['code'][$id] = $t;
        } else {
            $this->g['ans'][$id] = $t;
        }
        $this->done($id);
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'reveal') {
            $this->finish();
            return;
        }
        if ($this->g['phase'] === 'ask') {
            $open = false;
            foreach ($this->g['ans'] as $id => $t) {
                $code = $this->g['code'][$this->rival($id)];
                $hit = count(array_intersect_assoc(str_split($t), str_split($code)));
                $near = count(array_intersect(str_split($t), str_split($code))) - $hit;
                $this->g['log'][$id][] = [$t, $hit, $near];
                if ($hit === 4) {
                    $this->add($id, 1);
                    $open = true;
                }
            }
            if ($open || $this->g['round'] >= $this->g['rounds']) {
                $this->phase('reveal', 25);
                return;
            }
        }
        $this->g['round']++;
        $this->g['ans'] = [];
        $this->phase('ask', 75, true);
    }

    public function view(?string $id): array
    {
        $end = $this->g['phase'] === 'reveal';
        $code = $this->g['code'];
        if (!$end) {
            $code = $id !== null && isset($code[$id]) ? [$id => $code[$id]] : [];
        }
        return ['code' => (object) $code, 'log' => $this->g['log'], 'my' => $id === null ? null : $this->g['ans'][$id] ?? null];
    }
}
