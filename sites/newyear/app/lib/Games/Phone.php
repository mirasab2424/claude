<?php

namespace NY\Games;

use NY\Oops;

/** «Сломанный телефон»: фраза → рисунок → описание → рисунок… и показ альбомов. */
final class Phone extends Game
{
    public function start(): void
    {
        $o = $this->g['order'];
        $this->g['books'] = array_fill(0, count($o), []);
        $this->g['ideas'] = array_combine($o, array_chunk($this->pick('phone', count($o) * 3), 3));
        $this->g['step'] = 0;
        $this->g['rounds'] = count($o);
        $this->step();
    }

    private function step(): void
    {
        $this->g['round'] = $this->g['step'] + 1;
        $draw = $this->g['step'] % 2 === 1;
        $this->phase($draw ? 'draw' : 'write', $draw ? 100 : ($this->g['step'] ? 50 : 70), true);
    }

    private function book(string $id): int
    {
        $n = count($this->g['order']);
        return (array_search($id, $this->g['order'], true) - $this->g['step'] + $n * 2) % $n;
    }

    public function need(): array
    {
        return in_array($this->g['phase'], ['write', 'draw', 'like'], true) ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        if ($this->g['phase'] === 'like') {
            $i = $d['i'] ?? null;
            $page = is_int($i) ? $this->g['books'][$this->g['album']][$i] ?? null : null;
            if (!$page || $page['by'] === $id) {
                throw new Oops('Выберите чужую страницу.');
            }
            $this->g['votes'][$id] = $i;
        } else {
            $page = ['by' => $id];
            if ($this->g['phase'] === 'draw') {
                if (empty($d['pic'])) {
                    throw new Oops('Нарисуйте хотя бы одну линию.');
                }
                $page['pic'] = $d['pic'];
            } else {
                $page['t'] = self::text($d['t'] ?? '', 80);
            }
            $this->g['books'][$this->book($id)][$this->g['step']] = $page;
        }
        $this->done($id);
    }

    public function advance(): void
    {
        switch ($this->g['phase']) {
            case 'write':
            case 'draw':
                foreach ($this->g['order'] as $id) {
                    $b = $this->book($id);
                    $this->g['books'][$b][$this->g['step']] ??= ['by' => $id] + ($this->g['step'] === 0 ? ['t' => $this->g['ideas'][$id][0]] : ['lost' => true]);
                }
                if (++$this->g['step'] < count($this->g['order'])) {
                    $this->step();
                } else {
                    $this->g['album'] = -1;
                    $this->album();
                }
                break;
            case 'show':
                if ($this->g['shown'] < count($this->g['books'][$this->g['album']])) {
                    $this->g['shown']++;
                    $this->phase('show', 9);
                } else {
                    $this->g['votes'] = [];
                    $this->phase('like', 25, true);
                }
                break;
            case 'like':
                foreach ($this->g['votes'] as $i) {
                    $this->add($this->g['books'][$this->g['album']][$i]['by'], 1);
                }
                $this->phase('liked', 7);
                break;
            default:
                $this->album();
        }
    }

    private function album(): void
    {
        if (++$this->g['album'] >= count($this->g['books'])) {
            $this->finish();
            return;
        }
        $this->g['round'] = $this->g['album'] + 1;
        $this->g['shown'] = 1;
        $this->phase('show', 6);
    }

    public function view(?string $id): array
    {
        $ph = $this->g['phase'];
        if ($ph === 'write' || $ph === 'draw') {
            $v = ['step' => $this->g['step'], 'steps' => count($this->g['order'])];
            if ($id !== null && in_array($id, $this->g['order'], true)) {
                $book = $this->g['books'][$this->book($id)];
                $prev = $this->g['step'] ? $book[$this->g['step'] - 1] : null;
                $v['prev'] = $prev ? array_diff_key($prev, ['by' => 1]) : null;
                $v['ideas'] = $this->g['step'] ? [] : $this->g['ideas'][$id];
                $v['my'] = $book[$this->g['step']]['t'] ?? null;
            }
            return $v;
        }
        $book = $this->g['books'][$this->g['album']];
        $v = ['album' => $this->g['album'], 'owner' => $book[0]['by'], 'pages' => array_slice($book, 0, $this->g['shown']), 'len' => count($book),
            'my' => $id === null ? null : $this->g['votes'][$id] ?? null];
        if ($ph === 'liked') {
            $v['votes'] = (object) $this->g['votes'];
        }
        return $v;
    }
}
