<?php

namespace NY\Games;

use NY\Content;
use NY\Oops;
use NY\Room;

/**
 * Основа всех игр. Игра — это цепочка фаз: у фазы есть таймер и список тех, от кого ждём ответ.
 * Как только ответили все (или вышло время, или ведущий нажал «Дальше»), вызывается advance().
 */
abstract class Game
{
    protected ?array $g;

    public function __construct(protected array &$s)
    {
        $this->g = &$s['g'];
    }

    abstract public function start(): void;

    abstract public function advance(): void;

    abstract public function view(?string $id): array;

    /** Ответ игрока. По умолчанию в фазе отвечать нечего. */
    public function act(string $id, array $d): void
    {
        throw new Oops('Сейчас отвечать не нужно.');
    }

    /** От кого ждём ответ в этой фазе. */
    public function need(): array
    {
        return [];
    }

    /** true — не показывать, кто именно уже ответил. */
    public function secretDone(): bool
    {
        return false;
    }

    /** Игрок вышел посреди игры. */
    public function left(string $id): void
    {
        $this->checkAll();
    }

    public function active(): array
    {
        return array_values(array_filter($this->g['order'], fn ($id) => !$this->s['players'][$id]['gone']));
    }

    /** Новая фаза. $input — фаза, где думают и пишут: её удлиняет спокойный темп. */
    protected function phase(string $name, float $sec, bool $input = false): void
    {
        $ms = (int) ($sec * 1000 * ($input ? $this->s['pace'] : 1));
        if ($this->big() && $this->g['phase'] === '') {
            $ms += 7000; // шестьдесят телефонов узнают о начале игры не сразу
        }
        $this->g['phase'] = $name;
        $this->g['seq'] = $this->s['seq'] = $this->s['seq'] + 1;
        $this->g['done'] = [];
        $this->s['paused'] = 0;
        $this->s['total'] = $ms;
        $this->s['deadline'] = Room::now() + $ms;
    }

    /** Повторный ответ просто заменяет прежний, пока фаза не кончилась. */
    protected function done(string $id): void
    {
        if (!in_array($id, $this->g['done'], true)) {
            $this->g['done'][] = $id;
        }
        $this->checkAll();
    }

    protected function checkAll(): void
    {
        $need = $this->need();
        if ($need && !array_diff($need, $this->g['done'])) {
            $this->advance();
        }
    }

    protected function must(string $id): void
    {
        if (!in_array($id, $this->need(), true)) {
            throw new Oops('Сейчас ваш ответ не нужен.');
        }
    }

    protected function add(string $id, int $n): void
    {
        $this->g['score'][$id] = ($this->g['score'][$id] ?? 0) + $n;
    }

    protected function big(): bool
    {
        return !empty($this->s['big']);
    }

    /** Очки за место: в компании — трём лучшим, в большой комнате — лучшей половине. */
    protected function prize(int $i): int
    {
        if (!$this->big()) {
            return [3, 2, 1][$i] ?? 0;
        }
        $n = count($this->active());
        return $i < max(1, $n * .1) ? 3 : ($i < $n * .3 ? 2 : ($i < $n * .5 ? 1 : 0));
    }

    protected function pick(string $set, int $n): array
    {
        return Content::pick($this->s, $set, $n);
    }

    protected static function text(mixed $v, int $max = 60): string
    {
        $t = Room::text($v, $max);
        if ($t === '') {
            throw new Oops('Напишите хоть что-нибудь.');
        }
        return $t;
    }

    protected static function norm(string $t): string
    {
        return preg_replace('/[^\p{L}\p{N}]+/u', '', str_replace('ё', 'е', mb_strtolower($t)));
    }

    protected function player(mixed $id): string
    {
        if (!is_string($id) || !in_array($id, $this->active(), true)) {
            throw new Oops('Такого игрока нет.');
        }
        return $id;
    }

    /** Конец игры: места, звёзды вечера. */
    protected function finish(array $extra = []): void
    {
        $score = $this->g['score'];
        arsort($score);
        $rows = [];
        $place = $i = 0;
        $last = null;
        foreach ($score as $id => $n) {
            $i++;
            if ($n !== $last) {
                $place = $i;
                $last = $n;
            }
            $stars = [1 => 5, 2 => 3, 3 => 2][$place] ?? 1;
            $this->s['players'][$id]['stars'] += $stars;
            $this->s['log'][] = [$this->s['game'], (string) $id, $place];
            $rows[] = ['id' => (string) $id, 'score' => $n, 'place' => $place, 'stars' => $stars];
        }
        $this->s['final'] = ['game' => $this->s['game'], 'rows' => $rows] + $extra;
        $this->s['played'][] = $this->s['game'];
        $this->s['stage'] = 'final';
        $this->s['deadline'] = 0;
        $this->s['g'] = null;
    }
}
