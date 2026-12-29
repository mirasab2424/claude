<?php

namespace NY\Games;

use NY\Oops;

/** «Одним словом»: все пишут по слову, очки — за совпадения. Самое частое слово дороже. */
final class Crowd extends Game
{
    /** Слова видны всем на общем экране, поэтому грубые не принимаем. */
    private const RUDE = '/\b(на|по|о|а|ни)?ху[йеёяи]|пизд|\b(за|на|по|у|вы|до|от|об|разъ?|съ?|отъ|объ)?[её]б[аиуол]|\bбля|\bмуд[аио]|\bсук[аи]\b|говн|жоп|дерьм|шлюх|гандон|пид[оа]р|\bсекс|\bпорн|сиськ|\bчлен\b|\bкотак|\bқотақ|\bамың|\bсіг|\bсиге/iu';

    public function start(): void
    {
        $this->g['rounds'] = 8;
        $this->g['q'] = $this->pick('crowd', 8);
        $this->next();
    }

    private function next(): void
    {
        $this->g['round']++;
        $this->g['ans'] = $this->g['gain'] = [];
        $this->phase('ask', 30, true);
    }

    public function need(): array
    {
        return $this->g['phase'] === 'ask' ? $this->active() : [];
    }

    public function act(string $id, array $d): void
    {
        $this->must($id);
        $t = self::text($d['t'] ?? '', 24);
        if (self::stem($t) === '') {
            throw new Oops('Нужно слово, а не знаки.');
        }
        if (self::rude($t)) {
            throw new Oops('Это слово увидят все. Придумайте другое.');
        }
        $this->g['ans'][$id] = $t;
        $this->done($id);
    }

    public static function rude(string $t): bool
    {
        return (bool) preg_match(self::RUDE, $t);
    }

    /** «Мандарин» и «мандарины», «ёлка» и «Елки» — одно и то же. */
    public static function stem(string $t): string
    {
        $t = self::norm($t);
        return mb_strlen($t) > 3 ? (preg_replace('/[аеиоуыэюяьй]{1,2}$/u', '', $t) ?: $t) : $t;
    }

    /** @return array<int, array{t: string, ids: string[]}> слова по убыванию числа совпавших */
    private function groups(): array
    {
        $by = [];
        foreach ($this->g['ans'] as $id => $t) {
            $by[self::stem($t)][] = [(string) $id, $t];
        }
        $out = [];
        foreach ($by as $list) {
            $names = array_count_values(array_map(fn ($x) => mb_strtolower($x[1]), $list));
            arsort($names);
            $out[] = ['t' => (string) array_key_first($names), 'ids' => array_column($list, 0)];
        }
        usort($out, fn ($a, $b) => count($b['ids']) <=> count($a['ids']));
        return $out;
    }

    public function advance(): void
    {
        if ($this->g['phase'] === 'ask') {
            $place = 0;
            $last = 0;
            foreach ($this->groups() as $x) {
                $n = count($x['ids']);
                if ($n < 2) {
                    break;
                }
                if ($n !== $last) {
                    $place++;
                    $last = $n;
                }
                foreach ($x['ids'] as $id) {
                    $this->g['gain'][$id] = max(1, 4 - $place);
                    $this->add($id, $this->g['gain'][$id]);
                }
            }
            $this->phase('reveal', 12);
        } elseif ($this->g['round'] < $this->g['rounds']) {
            $this->next();
        } else {
            $this->finish();
        }
    }

    public function view(?string $id): array
    {
        $v = ['q' => $this->g['q'][$this->g['round'] - 1], 'my' => $id === null ? null : $this->g['ans'][$id] ?? null];
        if ($this->g['phase'] === 'reveal') {
            $all = $this->groups();
            $v['list'] = array_slice($this->big() ? array_values(array_filter($all, fn ($x) => count($x['ids']) > 1)) : $all, 0, 8);
            $v['alone'] = count(array_filter($all, fn ($x) => count($x['ids']) === 1));
            $v['gain'] = (object) $this->g['gain'];
        }
        return $v;
    }
}
