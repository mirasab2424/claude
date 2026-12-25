<?php

namespace NY\Games;

use NY\Oops;

/** «Спаси снеговика»: загадываем друг другу слова и открываем их по буквам. */
final class Word extends Game
{
    public const LIVES = 7;

    public function start(): void
    {
        $this->g['rounds'] = 3;
        $this->next();
    }

    private function next(): void
    {
        $this->g['round']++;
        $spare = $this->pick('secret', 2);
        foreach ($this->g['order'] as $i => $id) {
            $this->g['word'][$id] = $spare[$i]; // слово, которое отгадывает $id
            $this->g['used'][$id] = [];
        }
        $this->g['own'] = $this->g['gain'] = [];
        $this->phase('write', 60, true);
    }

    public function need(): array
    {
        return match ($this->g['phase']) {
            'write', 'play' => $this->active(),
            default => [],
        };
    }

    private function rival(string $id): string
    {
        return $this->g['order'][$this->g['order'][0] === $id ? 1 : 0];
    }

    private function lives(string $id): int
    {
        return self::LIVES - count(array_diff($this->g['used'][$id], mb_str_split($this->g['word'][$id])));
    }

    private function solved(string $id): bool
    {
        return !array_diff(mb_str_split($this->g['word'][$id]), $this->g['used'][$id]);
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $t = str_replace('ё', 'е', mb_strtolower(trim(is_string($d['t'] ?? null) ? mb_scrub($d['t'], 'UTF-8') : '')));
        if ($this->g['phase'] === 'write') {
            if (!preg_match('/^[а-я]{4,10}$/Du', $t)) {
                throw new Oops('Нужно одно слово русскими буквами, от 4 до 10 букв.');
            }
            $this->g['word'][$this->rival($id)] = $t;
            $this->g['own'][$id] = $t;
            $this->done($id);
            return;
        }
        if (!preg_match('/^[а-я]$/Du', $t)) {
            throw new Oops('Выберите букву.');
        }
        if (in_array($t, $this->g['used'][$id], true) || in_array($id, $this->g['done'], true)) {
            return;
        }
        $this->g['used'][$id][] = $t;
        if ($this->solved($id) || $this->lives($id) < 1) {
            $this->done($id);
        }
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'write') {
            $this->phase('play', 150, true);
        } elseif ($this->g['phase'] === 'play') {
            foreach ($this->g['order'] as $id) {
                $this->g['gain'][$id] = $this->solved($id) ? $this->lives($id) : 0;
                $this->add($id, $this->g['gain'][$id]);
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
        if ($this->g['phase'] === 'write') {
            return ['my' => $id === null ? null : $this->g['own'][$id] ?? null];
        }
        $end = $this->g['phase'] === 'reveal';
        $side = [];
        foreach ($this->g['order'] as $p) {
            $used = $this->g['used'][$p];
            $side[$p] = ['mask' => array_map(fn ($c) => $end || in_array($c, $used, true) ? $c : '', mb_str_split($this->g['word'][$p])),
                'lives' => max(0, $this->lives($p)), 'ok' => $this->solved($p), 'used' => $used, 'gain' => $this->g['gain'][$p] ?? 0];
        }
        return ['side' => $side];
    }
}
