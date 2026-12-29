<?php

namespace NY\Games;

use NY\Oops;

/** «Пары»: двадцать карточек рубашкой вверх. Открыл две одинаковые — забрал и ходишь ещё. */
final class Pairs extends Game
{
    private const KINDS = 10; // столько ёлочных игрушек нарисовано в art.js

    public function start(): void
    {
        $map = [...range(0, self::KINDS - 1), ...range(0, self::KINDS - 1)];
        shuffle($map);
        $this->g['map'] = $map;
        $this->g['own'] = array_fill(0, count($map), null);
        $this->g['turn'] = 0;
        $this->next();
    }

    private function next(): void
    {
        $this->g['open'] = [];
        $this->phase('turn', 30, true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'turn' ? [$this->g['order'][$this->g['turn']]] : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $c = $d['c'] ?? null;
        if (!is_int($c) || !isset($this->g['map'][$c]) || $this->g['own'][$c] !== null || in_array($c, $this->g['open'], true)) {
            throw new Oops('Выберите закрытую карточку.');
        }
        $this->g['open'][] = $c;
        if (count($this->g['open']) === 2) {
            $this->done($id);
        }
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'turn') {
            $o = $this->g['open'];
            if (count($o) === 2 && $this->g['map'][$o[0]] === $this->g['map'][$o[1]]) {
                $me = $this->g['order'][$this->g['turn']];
                $this->g['own'][$o[0]] = $this->g['own'][$o[1]] = $this->g['turn'];
                $this->add($me, 1);
                in_array(null, $this->g['own'], true) ? $this->next() : $this->phase('reveal', 6);
                return;
            }
            $this->phase('peek', $o ? 4 : 1); // соперник должен успеть увидеть карточки
        } elseif ($this->g['phase'] === 'peek') {
            $this->g['turn'] = 1 - $this->g['turn'];
            $this->next();
        } else {
            $this->finish();
        }
    }

    /** Закрытые карточки не отдаём никому, даже тому, кто ходит. */
    public function view(?string $id): array
    {
        $see = [];
        foreach ($this->g['map'] as $i => $kind) {
            $see[] = $this->g['own'][$i] !== null || in_array($i, $this->g['open'], true) ? $kind : null;
        }
        return ['map' => $see, 'own' => $this->g['own'], 'turn' => $this->g['order'][$this->g['turn']]];
    }
}
