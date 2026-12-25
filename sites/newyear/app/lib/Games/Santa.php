<?php

namespace NY\Games;

use NY\Oops;

/**
 * «Похищение Деда Мороза» — новогодняя мафия без ведущего.
 * Ночью отвечают все, даже гости (они делятся подозрением), поэтому по телефонам не понять, у кого какая роль.
 */
final class Santa extends Game
{
    public function start(): void
    {
        $o = $this->g['order'];
        $roles = array_merge(count($o) >= 8 ? ['grinch', 'grinch'] : ['grinch'], ['snegurka', 'snowman']);
        $roles = array_pad($roles, count($o), 'guest');
        shuffle($roles);
        $this->g['roles'] = array_combine($o, $roles);
        $this->g['alive'] = $o;
        $this->g['log'] = [];
        $this->g['known'] = [];
        $this->g['saved'] = null;
        $this->g['acts'] = $this->g['votes'] = [];
        $this->phase('roles', 30, true);
    }

    private function alive(): array
    {
        return array_values(array_intersect($this->g['alive'], $this->active()));
    }

    private function role(string $r): array
    {
        return array_values(array_filter($this->alive(), fn ($id) => $this->g['roles'][$id] === $r));
    }

    public function need(): array
    {
        return match ($this->g['phase']) {
            'roles' => $this->active(),
            'night', 'vote', 'talk' => $this->alive(),
            default => [],
        };
    }

    public function left(string $id): void
    {
        $this->g['alive'] = array_values(array_diff($this->g['alive'], [$id]));
        if (!$this->over()) {
            $this->checkAll();
        }
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $ph = $this->g['phase'];
        if ($ph === 'talk') {
            $on = in_array($id, $this->g['done'], true);
            $this->g['done'] = $on ? array_values(array_diff($this->g['done'], [$id])) : [...$this->g['done'], $id];
            if (count($this->g['done']) * 2 > count($this->alive())) {
                $this->advance();
            }
            return;
        }
        if ($ph === 'vote' || $ph === 'night') {
            $p = $d['p'] ?? null;
            if ($ph === 'vote' && $p === 'skip') {
                $this->g['votes'][$id] = 'skip';
                $this->done($id);
                return;
            }
            if (!is_string($p) || !in_array($p, $this->alive(), true)) {
                throw new Oops('Выберите того, кто ещё за столом.');
            }
            $role = $this->g['roles'][$id];
            if ($p === $id && !($ph === 'night' && $role === 'snowman')) {
                throw new Oops('Себя выбрать нельзя.');
            }
            if ($ph === 'vote') {
                $this->g['votes'][$id] = $p;
            } else {
                if (isset($this->g['acts'][$id])) {
                    throw new Oops('Выбор на эту ночь уже сделан.');
                }
                if ($role === 'grinch' && $this->g['roles'][$p] === 'grinch') {
                    throw new Oops('Это ваш сообщник.');
                }
                if ($role === 'snowman' && $p === $this->g['saved']) {
                    throw new Oops('Нельзя охранять одного и того же две ночи подряд.');
                }
                if ($role === 'snegurka') {
                    $this->g['known'][$p] = $this->g['roles'][$p] === 'grinch';
                }
                $this->g['acts'][$id] = $p;
            }
        }
        $this->done($id);
    }

    private function night(): void
    {
        $this->g['round']++;
        $this->g['rounds'] = $this->g['round'];
        $this->g['acts'] = $this->g['votes'] = [];
        $this->phase('night', 45, true);
    }

    private function over(): bool
    {
        $bad = count($this->role('grinch'));
        $good = count($this->alive()) - $bad;
        if ($bad && $bad < $good) {
            return false;
        }
        $win = $bad ? 'grinch' : 'guests';
        foreach ($this->g['order'] as $id) {
            if (($this->g['roles'][$id] === 'grinch') === ($win === 'grinch')) {
                $this->add($id, 3);
            }
            if (in_array($id, $this->alive(), true)) {
                $this->add($id, 1);
            }
        }
        $this->finish(['win' => $win, 'roles' => $this->g['roles']]);
        return true;
    }

    public function advance(): void
    {
        switch ($this->g['phase']) {
            case 'roles':
                $this->night();
                break;
            case 'night':
                $pick = array_values(array_intersect_key($this->g['acts'], array_flip($this->role('grinch'))));
                $n = array_count_values($pick);
                $top = $n ? array_keys($n, max($n), true) : [];
                // Первой ночью Гринч только присматривается: хотя бы один день играют все.
                $victim = $top && $this->g['round'] > 1 ? (string) $top[array_rand($top)] : null;
                $snow = $this->role('snowman')[0] ?? null;
                $this->g['saved'] = $snow ? $this->g['acts'][$snow] ?? null : null;
                $rescued = $victim !== null && $victim === $this->g['saved'];
                if ($victim !== null && !$rescued) {
                    $this->g['alive'] = array_values(array_diff($this->g['alive'], [$victim]));
                }
                $this->g['log'] = ['victim' => $rescued ? null : $victim, 'rescued' => $rescued];
                $this->phase('morning', 13);
                break;
            case 'morning':
                if (!$this->over()) {
                    $this->phase('talk', 60 + 20 * count($this->alive()), true);
                }
                break;
            case 'talk':
                $this->g['votes'] = [];
                $this->phase('vote', 45, true);
                break;
            case 'vote':
                $n = array_count_values($this->g['votes']);
                $top = $n ? array_map('strval', array_keys($n, max($n), true)) : [];
                $out = count($top) === 1 && $top[0] !== 'skip' ? $top[0] : null;
                if ($out) {
                    $this->g['alive'] = array_values(array_diff($this->g['alive'], [$out]));
                }
                $this->g['log'] = ['out' => $out];
                $this->phase('verdict', 14);
                break;
            default:
                if (!$this->over()) {
                    $this->night();
                }
        }
    }

    public function view(?string $id): array
    {
        $ph = $this->g['phase'];
        $alive = $this->alive();
        $v = ['alive' => $alive];
        if ($id !== null && isset($this->g['roles'][$id])) {
            $role = $this->g['roles'][$id];
            $v += ['role' => $role, 'out' => !in_array($id, $alive, true), 'my' => ($ph === 'night' ? $this->g['acts'] : $this->g['votes'])[$id] ?? null];
            if ($role === 'grinch') {
                $v['pals'] = array_values(array_diff(array_map('strval', array_keys($this->g['roles'], 'grinch', true)), [$id]));
            }
            if ($role === 'snegurka') {
                $v['known'] = (object) $this->g['known'];
            }
            if ($role === 'snowman') {
                $v['saved'] = $this->g['saved'];
            }
            if ($v['out']) {
                $v['all'] = $this->g['roles'];
            }
        }
        if ($ph === 'morning') {
            $v += $this->g['log'];
        }
        if ($ph === 'verdict') {
            $v['gone'] = $this->g['log']['out'];
            $v['was'] = $v['gone'] ? $this->g['roles'][$v['gone']] : null;
            $v['votes'] = (object) $this->g['votes'];
        }
        return $v;
    }
}
