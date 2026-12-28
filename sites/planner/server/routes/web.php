<?php

use Illuminate\Support\Facades\Route;

Route::get('/gate', fn () => response(file_get_contents(resource_path('gate.html')))
    ->header('Content-Type', 'text/html; charset=utf-8')
    ->header('Cache-Control', 'no-store')
    ->header('X-Frame-Options', 'SAMEORIGIN'));

// Обычно сайт отдаёт сам веб-сервер (public/.htaccess); это запасной путь.
Route::fallback(function () {
    abort_if(request()->is('api/*') || ! is_file(public_path('index.html')), 404);

    return response(file_get_contents(public_path('index.html')))
        ->header('Content-Type', 'text/html; charset=utf-8')
        ->header('Cache-Control', 'no-cache');
});
