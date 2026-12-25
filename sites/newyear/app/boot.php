<?php

spl_autoload_register(function (string $c) {
    if (str_starts_with($c, 'NY\\')) {
        $f = __DIR__ . '/lib/' . str_replace('\\', '/', substr($c, 3)) . '.php';
        if (is_file($f)) {
            require $f;
        }
    }
});
mb_internal_encoding('UTF-8');
