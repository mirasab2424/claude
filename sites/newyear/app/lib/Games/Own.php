<?php

namespace NY\Games;

use NY\Oops;
use NY\Room;

/** «Своя викторина»: вопросы про семью сочиняет ведущий. Он знает ответы, поэтому не играет, а читает вслух. */
final class Own extends Quiz
{
    public const MIN = 3;
    public const MAX = 20;
    private const AUTHOR_STARS = 3;

    public function start(): void
    {
        $this->g['author'] = $this->s['host'];
        $this->g['order'] = array_values(array_diff($this->g['order'], [$this->s['host']]));
        unset($this->g['score'][$this->s['host']]);
        $this->g['q'] = $this->mix(self::pack($this->s['pack'] ?? null));
        $this->g['rounds'] = count($this->g['q']);
        $this->next();
    }

    /** Набор пришёл из браузера ведущего: проверяем всё. Первый вариант — правильный. */
    public static function pack(mixed $raw, int $min = self::MIN): array
    {
        $out = [];
        foreach (is_array($raw) ? array_slice($raw, 0, self::MAX) : [] as $x) {
            $q = Room::text($x['q'] ?? '', 140);
            $o = is_array($x['o'] ?? null) ? array_map(fn ($t) => Room::text($t, 60), array_slice(array_values($x['o']), 0, 4)) : [];
            $right = $o[0] ?? '';
            $o = array_values(array_unique(array_filter($o, fn ($t) => $t !== '')));
            if ($q !== '' && $right !== '' && count($o) >= 2) {
                $out[] = ['q' => $q, 'o' => $o];
            }
        }
        if (count($out) < $min) {
            throw new Oops('Для своей викторины нужно минимум три готовых вопроса.');
        }
        return $out;
    }

    protected function finish(array $extra = []): void
    {
        $author = $this->g['author'];
        $gone = $this->s['players'][$author]['gone'];
        if (!$gone) {
            $this->s['players'][$author]['stars'] += self::AUTHOR_STARS;
        }
        unset($this->s['pack']);
        parent::finish($gone ? $extra : $extra + ['author' => $author, 'authorStars' => self::AUTHOR_STARS]);
    }

    public function view(?string $id): array
    {
        return parent::view($id) + ['author' => $this->g['author']];
    }
}
