<?php

namespace NY\Games;

use NY\Oops;

/** «Верю — не верю»: придумать правдоподобную выдумку и найти правду среди чужих. */
class Bluff extends Game
{
    public function start(): void
    {
        $this->g['rounds'] = 5;
        $this->g['q'] = $this->pick('bluff', 5);
        $this->next();
    }

    protected function next(): void
    {
        $this->g['round']++;
        $this->g['ans'] = $this->g['votes'] = $this->g['opts'] = $this->g['gain'] = [];
        $this->phase('write', 80, true);
    }

    protected function truth(): string
    {
        return $this->g['q'][$this->g['round'] - 1]['a'];
    }

    protected function decoys(): array
    {
        return $this->g['q'][$this->g['round'] - 1]['d'];
    }

    /** Кто автор вопроса и потому не отвечает (в рисовалке — художник). */
    protected function author(): ?string
    {
        return null;
    }

    public function need(): array
    {
        return in_array($this->g['phase'], ['write', 'vote'], true) ? array_values(array_diff($this->active(), [$this->author()])) : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        if ($this->g['phase'] === 'write') {
            $t = self::text($d['t'] ?? '', 50);
            if (self::norm($t) === '') {
                throw new Oops('Нужны хотя бы буквы или цифры.');
            }
            if (self::norm($t) === self::norm($this->truth())) {
                throw new Oops('Ого, это и есть правда! Никому не говорите и придумайте что-нибудь другое.');
            }
            $this->g['ans'][$id] = $t;
        } else {
            $i = $d['i'] ?? null;
            if (!is_int($i) || !isset($this->g['opts'][$i])) {
                throw new Oops('Выберите один из вариантов.');
            }
            if (in_array($id, $this->g['opts'][$i]['by'], true)) {
                throw new Oops('Это ваш вариант. За него голосовать нельзя.');
            }
            $this->g['votes'][$id] = $i;
        }
        $this->done($id);
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'write') {
            $opts = [self::norm($this->truth()) => ['t' => $this->truth(), 'by' => [], 'true' => true]];
            foreach ($this->g['ans'] as $id => $t) {
                $k = self::norm($t);
                $opts[$k] ??= ['t' => $t, 'by' => [], 'true' => false];
                $opts[$k]['by'][] = (string) $id;
            }
            foreach ($this->decoys() as $t) {
                if (count($opts) >= 4) {
                    break;
                }
                $opts[self::norm($t)] ??= ['t' => $t, 'by' => [], 'true' => false];
            }
            $opts = array_values($opts);
            shuffle($opts);
            // Регистр первой буквы выдавал бы автора: делаем одинаковым.
            foreach ($opts as &$o) {
                $o['t'] = mb_strtolower(mb_substr($o['t'], 0, 1)) . mb_substr(rtrim($o['t'], '. '), 1);
            }
            unset($o);
            $this->g['opts'] = $opts;
            $this->phase('vote', 45, true);
        } elseif ($this->g['phase'] === 'vote') {
            $this->count();
            $this->phase('reveal', 16);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    protected function gain(string $id, int $n): void
    {
        $this->add($id, $n);
        $this->g['gain'][$id] = ($this->g['gain'][$id] ?? 0) + $n;
    }

    protected function count(): void
    {
        foreach ($this->g['votes'] as $id => $i) {
            $o = $this->g['opts'][$i];
            if ($o['true']) {
                $this->gain($id, 2);
                if ($this->author()) {
                    $this->gain($this->author(), 1);
                }
            }
            foreach ($o['by'] as $by) {
                $this->gain($by, 1);
            }
        }
    }

    protected function question(): array
    {
        return ['q' => $this->g['q'][$this->g['round'] - 1]['q']];
    }

    public function view(?string $id): array
    {
        $v = $this->question();
        $phase = $this->g['phase'];
        if ($phase === 'write' && $id !== null) {
            $v['my'] = $this->g['ans'][$id] ?? null;
        }
        if ($phase === 'vote') {
            $v['opts'] = array_map(fn ($o) => ['t' => $o['t'], 'own' => $id !== null && in_array($id, $o['by'], true)], $this->g['opts']);
            $v['my'] = $id === null ? null : $this->g['votes'][$id] ?? null;
        }
        if ($phase === 'reveal') {
            $v['opts'] = $this->g['opts'];
            $v['votes'] = (object) $this->g['votes'];
            $v['gain'] = (object) $this->g['gain'];
            $v['n'] = $this->g['q'][$this->g['round'] - 1]['n'] ?? '';
        }
        return $v;
    }
}
