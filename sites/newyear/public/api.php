<?php
// API комнат. На хостинге код лежит в htdocs/app, локально — в ../app.
$root = is_dir(__DIR__ . '/app') ? __DIR__ . '/app' : dirname(__DIR__) . '/app';
require $root . '/boot.php';

(new NY\Api(new NY\Store(getenv('NY_DB') ?: $root . '/storage/rooms.sqlite')))->run();
