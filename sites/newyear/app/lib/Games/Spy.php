<?php

namespace NY\Games;

use NY\Content;
use NY\Oops;

/** «Шпион»: все знают место, кроме одного. */
final class Spy extends Game
{
    public function start(): void
    {
        $this->g['rounds'] = 3;
        $this->g['spies'] = [];
        $this->next();
    }

    private function next(): void
    {
        $this->g['round']++;
        $ids = $this->active();
        // Шпион не повторяется, пока им не побывали все.
        $fresh = array_values(array_diff($ids, $this->g['spies'])) ?: $ids;
        $this->g['spy'] = $fresh[array_rand($fresh)];
        $this->g['spies'][] = $this->g['spy'];
        $places = $this->pick('spy', 14);
        $this->g['place'] = $places[0]['p'];
        $roles = $places[0]['r'];
        shuffle($roles);
        $this->g['roles'] = [];
        foreach ($ids as $i => $id) {
            $this->g['roles'][$id] = $roles[$i % count($roles)];
        }
        // Следующие раунды не должны терять места из-за списка вариантов: помечаем использованным только загаданное.
        $all = array_column(Content::all('spy'), 'p');
        $this->s['used']['spyplaces'][] = array_search($this->g['place'], $all, true);
        $this->s['used']['spy'] = $this->s['used']['spyplaces'];
        $list = array_column($places, 'p');
        sort($list);
        $this->g['list'] = $list;
        $this->g['first'] = $ids[array_rand($ids)];
        $this->g['votes'] = $this->g['gain'] = [];
        $this->g['guess'] = $this->g['caught'] = null;
        $this->phase('talk', 60 * max(4, count($ids)), true);
    }

    public function need(): array
    {
        return match ($this->g['phase']) {
            'talk', 'vote' => $this->active(),
            'last' => in_array($this->g['spy'], $this->active(), true) ? [$this->g['spy']] : [],
            default => [],
        };
    }

    public function left(string $id): void
    {
        if ($id === $this->g['spy'] && $this->g['phase'] !== 'reveal') {
            $this->result('left');
            return;
        }
        $this->act2();
        $this->checkAll();
    }

    private function act2(): void
    {
        if ($this->g['phase'] === 'talk' && count(array_intersect($this->g['done'], $this->active())) * 2 > count($this->active())) {
            $this->phase('vote', 45, true);
        }
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $ph = $this->g['phase'];
        if (isset($d['place'])) {
            if ($id !== $this->g['spy'] || $ph === 'vote') {
                throw new Oops('Сейчас угадывать место нельзя.');
            }
            if (!in_array($d['place'], $this->g['list'], true)) {
                throw new Oops('Такого места нет в списке.');
            }
            $this->g['guess'] = $d['place'];
            $this->g['caught'] = $ph === 'last';
            $this->result($d['place'] === $this->g['place'] ? 'guessed' : 'missed');
            return;
        }
        if ($ph === 'talk') {
            // «Готов голосовать»: больше половины — и начинаем.
            $on = in_array($id, $this->g['done'], true);
            $this->g['done'] = $on ? array_values(array_diff($this->g['done'], [$id])) : [...$this->g['done'], $id];
            $this->act2();
            return;
        }
        if ($ph !== 'vote') {
            throw new Oops('Выберите место из списка.');
        }
        $p = $this->player($d['p'] ?? null);
        if ($p === $id) {
            throw new Oops('За себя голосовать нельзя.');
        }
        $this->g['votes'][$id] = $p;
        $this->done($id);
    }

    public function advance(): void
    {
        switch ($this->g['phase']) {
            case 'talk':
                $this->phase('vote', 45, true);
                break;
            case 'vote':
                $n = array_count_values($this->g['votes']);
                $top = $n ? array_keys($n, max($n), true) : [];
                if ($top === [$this->g['spy']]) {
                    $this->g['caught'] = true;
                    $this->phase('last', 40, true);
                } else {
                    $this->g['caught'] = false;
                    $this->result('hidden');
                }
                break;
            case 'last':
                $this->result('missed');
                break;
            default:
                $this->g['round'] < $this->g['rounds'] && count($this->active()) >= 3 ? $this->next() : $this->finish();
        }
    }

    private function result(string $how): void
    {
        $this->g['how'] = $how;
        if ($how === 'guessed' || $how === 'hidden') {
            $this->g['gain'][$this->g['spy']] = 3;
        } elseif ($how === 'missed') {
            foreach ($this->active() as $id) {
                if ($id !== $this->g['spy']) {
                    $this->g['gain'][$id] = 1 + (int) (($this->g['votes'][$id] ?? '') === $this->g['spy']);
                }
            }
        }
        foreach ($this->g['gain'] as $id => $n) {
            $this->add($id, $n);
        }
        $this->phase('reveal', 20);
    }

    public function view(?string $id): array
    {
        $ph = $this->g['phase'];
        $v = ['list' => $this->g['list'], 'first' => $this->g['first'], 'pick' => $this->active(), 'my' => $id === null ? null : $this->g['votes'][$id] ?? null];
        if ($id !== null && isset($this->g['roles'][$id])) {
            $spy = $id === $this->g['spy'];
            $v += ['spy' => $spy, 'place' => $spy ? null : $this->g['place'], 'role' => $spy ? null : $this->g['roles'][$id]];
        }
        if ($ph === 'last') {
            $v['who'] = $this->g['spy'];
        }
        if ($ph === 'reveal') {
            $v = ['who' => $this->g['spy'], 'place' => $this->g['place'], 'how' => $this->g['how'], 'guess' => $this->g['guess'], 'caught' => $this->g['caught'],
                'votes' => (object) $this->g['votes'], 'gain' => (object) $this->g['gain']];
        }
        return $v;
    }
}
