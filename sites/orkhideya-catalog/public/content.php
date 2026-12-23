<?php

// Данные для сайта с учётом правок из админки. Если PHP недоступен, app.js берёт data/*.json.
ini_set('display_errors', '0');
require __DIR__ . '/admin/lib/Store.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache');
echo json_encode((new Store(__DIR__))->publicData(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
