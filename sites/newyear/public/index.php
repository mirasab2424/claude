<?php
// Одна страница на все адреса: дальше разбирается public/js/app.js.
if (PHP_SAPI === 'cli-server' && is_file(__DIR__ . parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH))) {
    return false;
}
$v = fn (string $f) => '/' . $f . '?v=' . filemtime(__DIR__ . '/' . $f);
header('Cache-Control: no-cache');
?>
<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Мандарин — новогодние игры для своих</title>
<meta name="description" content="Семейные новогодние игры для двоих, для компании и для класса до 60 человек: каждый играет со своего телефона, а общий экран можно вывести на телевизор.">
<meta property="og:title" content="Мандарин — новогодние игры для своих">
<meta property="og:description" content="31 игра на вечер: для двоих, для компании и для класса до 60 человек. Заходите с телефона по коду комнаты.">
<meta name="theme-color" content="#0f2d2b">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/dela-gothic-one-cyrillic-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="<?= $v('css/style.css') ?>">
</head>
<body>
<canvas id="sky" aria-hidden="true"></canvas>
<div id="app"><p class="boot">Чистим мандарины…</p></div>
<div id="toast" role="status" aria-live="polite"></div>
<dialog id="dlg"></dialog>
<noscript><p class="boot">Для игр нужен включённый JavaScript.</p></noscript>
<?php foreach (['qrcode', 'art', 'fx', 'draw', 'words', 'solo', 'games', 'family', 'santa', 'app'] as $f): ?>
<script src="<?= $v("js/$f.js") ?>" defer></script>
<?php endforeach ?>
</body>
</html>
