<?php

namespace NY\Games;

use NY\Content;
use NY\Oops;
use NY\Room;

/** Викторина: четыре варианта, быстрый верный ответ дороже. */
class Quiz extends Game
{
    protected const SET = 'quiz';
    protected const TIME = 22;

    public function start(): void
    {
        $topic = static::SET === 'quiz' ? $this->s['opt']['topic'] ?? '' : '';
        $n = static::SET === 'quiz' ? $this->s['opt']['n'] ?? 10 : 10;
        $this->g['topic'] = $topic;
        $this->g['rounds'] = $n;
        $this->g['q'] = $this->mix($this->pick($topic === '' ? static::SET : "topics:$topic", $n));
        $this->next();
    }

    /** Выбор ведущего: тема (пустая — новогодняя) и число вопросов. */
    public static function opt(mixed $raw): array
    {
        $topic = is_array($raw) && is_string($raw['topic'] ?? null) ? $raw['topic'] : '';
        $n = is_array($raw) ? $raw['n'] ?? 10 : 10;
        return ['topic' => isset(Content::all('topics')[$topic]) ? $topic : '', 'n' => in_array($n, [10, 15, 20], true) ? $n : 10];
    }

    /** Перемешивает варианты: в наборах верный всегда первый. */
    protected function mix(array $set): array
    {
        return array_map(function ($q) {
            $keys = array_keys($q['o']);
            shuffle($keys);
            return ['q' => $q['q'], 'o' => array_map(fn ($k) => $q['o'][$k], $keys), 'a' => array_search(0, $keys, true), 'n' => $q['n'] ?? ''];
        }, $set);
    }

    protected function next(): void
    {
        $this->g['round']++;
        $this->g['ans'] = $this->g['gain'] = [];
        $this->phase('ask', static::TIME + (($this->g['topic'] ?? '') === 'logic' ? 10 : 0), true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'ask' ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $i = $d['i'] ?? null;
        if (!is_int($i) || $i < 0 || $i >= count($this->q()['o'])) {
            throw new Oops('Выберите один из вариантов.');
        }
        if (isset($this->g['ans'][$id])) {
            throw new Oops('Ответ уже принят.');
        }
        $rest = $this->s['deadline'] - Room::now();
        $total = $this->s['total'];
        if ($this->big()) {
            // Вопрос приходит на телефоны с разницей в несколько секунд: первые секунды стоят одинаково.
            $total -= $this->g['round'] === 1 ? 10000 : 6000;
        }
        $left = max(0, min(1, $rest / max(1, $total)));
        $this->g['ans'][$id] = $i;
        $this->g['gain'][$id] = $i === $this->q()['a'] ? 100 + 10 * (int) round($left * 10) : 0;
        $this->done($id);
    }

    protected function q(): array
    {
        return $this->g['q'][$this->g['round'] - 1];
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'ask') {
            $ok = 0;
            foreach ($this->g['gain'] as $id => $n) {
                $this->add((string) $id, $n);
                if (($this->g['ans'][$id] ?? null) === $this->q()['a']) {
                    $ok++;
                    $this->g['right'][$id] = ($this->g['right'][$id] ?? 0) + 1;
                }
            }
            $this->g['stat'][] = [$this->q()['q'], $this->q()['o'][$this->q()['a']], $ok, count($this->active())];
            $this->phase('reveal', $this->big() ? 12 : 9);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    /** В большой комнате ведущему нужно видеть, какие вопросы дались трудно и у кого сколько верных. */
    protected function finish(array $extra = []): void
    {
        $topic = $this->g['topic'] ?? '';
        $stat = $this->big() ? ['stat' => $this->g['stat'] ?? [], 'right' => (object) ($this->g['right'] ?? [])] : [];
        parent::finish($extra + $stat + ($topic === '' ? [] : ['topic' => $topic]));
    }

    public function view(?string $id): array
    {
        $q = $this->q();
        $v = ['q' => $q['q'], 'o' => $q['o'], 'my' => $id === null ? null : $this->g['ans'][$id] ?? null] + (empty($this->g['topic']) ? [] : ['topic' => $this->g['topic']]);
        if ($this->g['phase'] === 'reveal') {
            $v += ['a' => $q['a'], 'n' => $q['n'], 'ans' => (object) $this->g['ans'], 'gain' => (object) $this->g['gain']];
        }
        return $v;
    }
}
