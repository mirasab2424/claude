<?php

/** 3D-конструктор и тексты блоков: что можно менять, разбор букета и исходные тексты (они остаются в index.html и app.js). */
final class Site
{
    // Те же виды, цвета и ключи, что COLORS, GREENS, WRAPS и N в assets/app.js (сверяет tools/check_dict.cjs). Новый вид цветка требует 3D-модели.
    const FLOWERS = [
        'rose' => ['Розы', ['red' => ['красные', '#b8142c'], 'pink' => ['розовые', '#ef94b3'], 'white' => ['белые', '#f8f1e2'], 'peach' => ['персиковые', '#f3ac82']]],
        'peony' => ['Пионы', ['pink' => ['розовые', '#ee82a9'], 'white' => ['белые', '#f8eee6'], 'crimson' => ['малиновые', '#a8164f']]],
        'tulip' => ['Тюльпаны', ['yellow' => ['жёлтые', '#f6c42c'], 'red' => ['красные', '#cf2323'], 'purple' => ['фиолетовые', '#7a3796'], 'white' => ['белые', '#f5f4ea']]],
        'chrys' => ['Хризантемы', ['white' => ['белые', '#f4f4e8'], 'yellow' => ['жёлтые', '#f2b91f'], 'lilac' => ['сиреневые', '#cf90d2']]],
        'gerbera' => ['Герберы', ['orange' => ['оранжевые', '#f36a1d'], 'pink' => ['розовые', '#ee4f8f'], 'yellow' => ['жёлтые', '#fcc419']]],
        'lily' => ['Лилии', ['pink' => ['розовые', '#f3a3c0'], 'white' => ['белые', '#fbfaf2']]],
        'orchid' => ['Орхидеи', ['white' => ['белые', '#fff5fa'], 'magenta' => ['пурпурные', '#cf3f9c'], 'lemon' => ['лимонные', '#f1ec9c']]],
    ];
    const GREENS = ['eucalyptus' => 'Эвкалипт', 'gypsophila' => 'Гипсофила', 'fern' => 'Папоротник'];
    const WRAPS = ['kraft' => ['Крафт', '#b98f63'], 'white' => ['Белая', '#f4f0ee'], 'lilac' => ['Сиреневая', '#c9a6d8'], 'green' => ['Зелёная', '#3f6b54'], 'black' => ['Чёрная', '#2b2430'], 'none' => ['Без упаковки', '']];
    const BLOCKS = ['builder' => 'Конструктор 3D', 'about' => 'О магазине', 'care' => 'Уход за цветами'];
    const MOST = 101; // столько цветов рисует 3D

    /** Блок → [ключ => [подпись, подсказка, строк]]. */
    const TEXTS = [
        'Первый экран' => ['lead' => ['Текст под логотипом', 'Одно-два коротких предложения.', 3], 'cta' => ['Первая кнопка', 'Ведёт в каталог.', 0], 'ext' => ['Жёлтая кнопка', 'Ведёт на расширенный вариант сайта.', 0], 'extSub' => ['Подпись на жёлтой кнопке', 'Несколько слов.', 0], 'cta2' => ['Вторая кнопка', 'Ведёт в конструктор 3D.', 0]],
        'Каталог' => ['catT' => ['Заголовок', '', 0]],
        'Конструктор 3D' => ['bTitle' => ['Заголовок', '', 0], 'startT' => ['Подпись над примерами', '', 0], 'drag' => ['Подсказка на 3D-букете', '', 0], 'even' => ['Замечание о чётном числе цветов', 'Появляется, когда выбрано чётное число.', 2], 'priceNote' => ['Примечание о цене', 'Стоит под кнопками заказа.', 2]],
        'О магазине' => ['aTitle' => ['Заголовок', '', 0]],
        'Уход за цветами' => ['cTitle' => ['Заголовок', '', 0], 'c1' => ['Первая колонка: заголовок', '', 0], 'care1' => ['Первая колонка: советы', 'Каждый совет с новой строки.', 6], 'c2' => ['Вторая колонка: заголовок', '', 0], 'care2' => ['Вторая колонка: советы', 'Каждый совет с новой строки.', 6]],
        'Контакты' => ['kTitle' => ['Заголовок', '', 0]],
    ];

    /** Исходные тексты: русские из index.html, казахские из app.js. */
    public static function texts(string $root): array
    {
        $ru = $kz = $out = [];
        preg_match_all('~data-t="(\w+)"[^>]*>([^<]*)<~u', (string) file_get_contents("$root/index.html"), $m, PREG_SET_ORDER);
        foreach ($m as [, $k, $v]) {
            $ru[$k] ??= html_entity_decode($v, ENT_QUOTES | ENT_HTML5);
        }
        $js = (string) file_get_contents("$root/assets/app.js");
        preg_match_all("~\\b(\\w+): '([^']*)'~u", substr($js, 0, (int) strpos($js, 'const RU')), $m, PREG_SET_ORDER);
        foreach ($m as [, $k, $v]) {
            $kz[$k] = $v;
        }
        foreach (self::TEXTS as $keys) {
            foreach ($keys as $k => $_) {
                $n = ['care1' => 'c1', 'care2' => 'c2'][$k] ?? '';
                $get = fn (array $l) => $n ? implode("\n", array_filter(array_map(fn ($i) => $l[$n . $i] ?? '', [1, 2, 3, 4]))) : ($l[$k] ?? '');
                $out[$k] = ['ru' => $get($ru), 'kz' => $get($kz)];
            }
        }

        return $out;
    }

    /** Код букета из формы («rose.pink.5~tulip.red.3!fern!kraft», как в ссылках сайта) → данные или null. */
    public static function spec(string $code): ?array
    {
        [$f, $g, $w] = explode('!', $code) + ['', '', ''];
        $flowers = [];
        $total = 0;
        foreach (array_filter(explode('~', $f)) as $one) {
            [$type, $color, $n] = explode('.', $one) + ['', '', ''];
            if (isset(self::FLOWERS[$type][1][$color]) && ctype_digit($n) && (int) $n > 0) {
                $n = min((int) $n, self::MOST - $total);
                $total += $n;
                $n > 0 && $flowers[] = ['type' => $type, 'color' => $color, 'count' => $n];
            }
        }

        return $flowers ? ['flowers' => $flowers, 'greens' => array_values(array_intersect(array_keys(self::GREENS), explode('~', $g))), 'wrap' => isset(self::WRAPS[$w]) ? $w : 'kraft'] : null;
    }

    public static function code(?array $s): string
    {
        return $s ? implode('~', array_map(fn ($f) => "$f[type].$f[color].$f[count]", $s['flowers'])) . '!' . implode('~', $s['greens'] ?? []) . '!' . ($s['wrap'] ?? 'kraft') : '';
    }

    /** «5 розовых роз» по-простому: «Розы розовые, 5; Пионы белые, 3». */
    public static function words(array $s): string
    {
        return implode('; ', array_map(fn ($f) => self::FLOWERS[$f['type']][0] . ' ' . self::FLOWERS[$f['type']][1][$f['color']][0] . ', ' . $f['count'], $s['flowers']));
    }
}
