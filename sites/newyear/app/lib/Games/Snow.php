<?php

namespace NY\Games;

/** «Снежный ком»: правда или выдумка. Каждый верный ответ подряд дороже прошлого, ошибка — ком тает. */
final class Snow extends Quiz
{
    protected const TIME = 16;
    public const TOP = 5;

    public function start(): void
    {
        $this->g['rounds'] = 12;
        $this->g['row'] = [];
        $this->g['q'] = array_map(fn ($x) => ['q' => $x['q'], 'o' => ['Правда', 'Выдумка'], 'a' => $x['a'] ? 0 : 1, 'n' => $x['n']], $this->pick('truth', 12));
        $this->next();
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'ask') {
            foreach ($this->active() as $id) {
                $ok = ($this->g['ans'][$id] ?? null) === $this->q()['a'];
                $this->g['row'][$id] = $ok ? min(self::TOP, ($this->g['row'][$id] ?? 0) + 1) : 0;
                $this->g['gain'][$id] = $this->g['row'][$id];
            }
        }
        parent::advance();
    }

    public function view(?string $id): array
    {
        return parent::view($id) + ['row' => (object) $this->g['row']];
    }
}
