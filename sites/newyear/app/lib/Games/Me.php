<?php

namespace NY\Games;

use NY\Oops;
use NY\Room;

/** «Знаете ли вы меня?»: одна правда о себе и две выдумки, остальные ищут правду. */
final class Me extends Game
{
    public function start(): void
    {
        $this->g['parts'] = count($this->g['order']) <= 5 ? 2 : 1;
        $this->g['part'] = 0;
        $this->ask();
    }

    private function ask(): void
    {
        $o = $this->g['order'];
        $this->g['part']++;
        $this->g['topics'] = array_combine($o, array_chunk($this->pick('me', count($o) * 3), 3));
        $this->g['cards'] = $this->g['queue'] = [];
        $this->g['round'] = 0;
        $this->phase('write', 130, true);
    }

    private function next(): void
    {
        $this->g['queue'] = array_values(array_intersect($this->g['queue'], $this->active()));
        if (!$this->g['queue']) {
            $this->g['part'] < $this->g['parts'] ? $this->ask() : $this->finish();
            return;
        }
        $this->g['cur'] = array_shift($this->g['queue']);
        $this->g['round']++;
        $this->g['rounds'] = $this->g['round'] + count($this->g['queue']);
        $this->g['votes'] = [];
        $this->phase('guess', 35, true);
    }

    public function need(): array
    {
        return match ($this->g['phase']) {
            'write' => $this->active(),
            'guess' => array_values(array_diff($this->active(), [$this->g['cur']])),
            default => [],
        };
    }

    public function left(string $id): void
    {
        if ($this->g['phase'] === 'guess' && $id === $this->g['cur']) {
            $this->next();
            return;
        }
        parent::left($id);
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        if ($this->g['phase'] === 'write') {
            $k = $d['k'] ?? 0;
            $t = is_array($d['t'] ?? null) ? array_map(fn ($x) => Room::text($x, 50), array_slice(array_values($d['t']), 0, 3)) : [];
            if (count($t) !== 3 || in_array('', $t, true) || !is_int($k) || !isset($this->g['topics'][$id][$k])) {
                throw new Oops('Заполните правду и две выдумки.');
            }
            if (count(array_unique(array_map(self::norm(...), $t))) !== 3) {
                throw new Oops('Все три ответа должны быть разными.');
            }
            $mix = [0, 1, 2];
            shuffle($mix);
            $this->g['cards'][$id] = ['q' => $this->g['topics'][$id][$k], 'k' => $k, 'src' => $t, 'o' => array_map(fn ($i) => $t[$i], $mix), 'a' => array_search(0, $mix, true)];
        } else {
            $i = $d['i'] ?? null;
            if (!is_int($i) || $i < 0 || $i > 2) {
                throw new Oops('Выберите один из вариантов.');
            }
            $this->g['votes'][$id] = $i;
        }
        $this->done($id);
    }

    public function advance(): void
    {
        switch ($this->g['phase']) {
            case 'write':
                $this->g['queue'] = array_values(array_intersect($this->g['order'], array_keys($this->g['cards'])));
                $this->next();
                break;
            case 'guess':
                foreach ($this->g['votes'] as $id => $i) {
                    if ($i === $this->g['cards'][$this->g['cur']]['a']) {
                        $this->add($id, 1);
                        $this->add($this->g['cur'], 1);
                    }
                }
                $this->phase('reveal', 11);
                break;
            default:
                $this->next();
        }
    }

    public function view(?string $id): array
    {
        if ($this->g['phase'] === 'write') {
            return $id === null || !isset($this->g['topics'][$id]) ? [] : ['topics' => $this->g['topics'][$id], 'my' => isset($this->g['cards'][$id]) ? ['k' => $this->g['cards'][$id]['k'], 't' => $this->g['cards'][$id]['src']] : null];
        }
        $c = $this->g['cards'][$this->g['cur']];
        $v = ['by' => $this->g['cur'], 'q' => $c['q'], 'o' => $c['o'], 'my' => $id === null ? null : $this->g['votes'][$id] ?? null];
        if ($this->g['phase'] === 'reveal') {
            $v += ['a' => $c['a'], 'votes' => (object) $this->g['votes']];
        }
        return $v;
    }
}
