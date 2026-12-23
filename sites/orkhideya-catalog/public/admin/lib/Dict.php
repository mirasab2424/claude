<?php

/** Списки для формы. Ключи те же, что в assets/catalog.js (L.ru и W): добавляете здесь — добавляйте и там (проверяет tools/check_dict.cjs). */
final class Dict
{
    // Хеш начального пароля. После смены в админке действует тот, что в storage/auth.php.
    const PASSWORD = '$2y$10$gT34.c7qF2O30dk2KHyQw.LRhJduaUCkDJOq89BMsRZeIOqUw.b0y';
    const CATS = ['mixed' => 'Сборные букеты', 'roses' => 'Розы', 'tulips' => 'Тюльпаны', 'peonies' => 'Пионы', 'chrys' => 'Хризантемы', 'single' => 'Поштучно', 'plants' => 'Комнатные растения', 'forever' => 'Искусственные и стабилизированные', 'gifts' => 'Игрушки, шары, подарки'];
    const OCCASIONS = ['birthday' => 'День рождения', 'love' => 'Любимому человеку', 'march8' => '8 Марта', 'teacher' => 'Учителю', 'wedding' => 'Свадьба'];
    const COLORS = ['red' => 'Красный и коралловый', 'pink' => 'Розовый', 'white' => 'Белый', 'peach' => 'Персиковый', 'yellow' => 'Жёлтый', 'purple' => 'Фиолетовый', 'mixed' => 'Разные цвета'];
    const FLOWERS = ['rose' => 'Розы', 'srose' => 'Кустовые розы', 'peony' => 'Пионы', 'tulip' => 'Тюльпаны', 'chrys' => 'Хризантемы', 'lily' => 'Лилии', 'orchid' => 'Орхидеи', 'gerbera' => 'Герберы', 'carnation' => 'Гвоздики', 'eustoma' => 'Эустома', 'sunflower' => 'Подсолнух', 'anemone' => 'Анемоны', 'protea' => 'Протея', 'daisy' => 'Ромашки', 'field' => 'Полевые цветы', 'eucalyptus' => 'Эвкалипт', 'greens' => 'Зелень', 'filler' => 'Мелкие цветы и зелень', 'gyps' => 'Гипсофила', 'fir' => 'Ель', 'hyper' => 'Ягоды гиперикума'];
    const PACKS = ['' => 'Не указывать', 'kraft' => 'Крафт', 'paper' => 'Белая или светлая бумага'];
}
