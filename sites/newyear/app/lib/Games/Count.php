<?php

namespace NY\Games;

/** «Сколько игрушек?»: картинка мелькает на четыре секунды, нужно назвать количество. */
final class Count extends Number
{
    /** Шесть секунд на подготовку (все телефоны узнают о раунде), четыре на картинку, остальное — на ответ. */
    private const READY = 6;
    private const SHOW = 4;
    private const ANSWER = 25;

    public function start(): void
    {
        $this->g['rounds'] = 6;
        $this->next();
    }

    protected function next(): void
    {
        $r = $this->g['round']++;
        $this->g['ans'] = $this->g['gain'] = [];
        // Клетки 7×5, в каждой не больше одной игрушки, со случайным сдвигом.
        $cells = range(0, 34);
        shuffle($cells);
        $kinds = array_rand(array_flip(range(0, 9)), 4);
        shuffle($kinds);
        $n = random_int(6 + $r, 9 + 2 * $r);
        $all = min(35, $n + random_int(5, 9 + $r * 2));
        $items = [];
        for ($i = 0; $i < $all; $i++) {
            $items[] = [$i < $n ? $kinds[0] : $kinds[random_int(1, 3)], $cells[$i] % 7, intdiv($cells[$i], 7), random_int(-18, 18), random_int(-18, 18), random_int(-25, 25)];
        }
        shuffle($items);
        $this->g['items'] = $items;
        $this->g['kind'] = $kinds[0];
        $this->g['q'][$r] = ['q' => '', 'a' => $n];
        $this->g['after'] = (self::SHOW + self::ANSWER) * 1000;
        $this->phase('ask', self::READY + self::SHOW + self::ANSWER);
        $this->g['t0'] = $this->s['deadline'] - $this->g['after'];
    }

    public function view(?string $id): array
    {
        return parent::view($id) + ['items' => $this->g['items'], 'kind' => $this->g['kind'], 't0' => $this->g['t0'], 'show' => self::SHOW * 1000];
    }
}
