<?php

use App\Support\ApiException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Foundation\Http\Middleware\ConvertEmptyStringsToNull;
use Illuminate\Foundation\Http\Middleware\TrimStrings;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        apiPrefix: 'api/v1',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Сессий Laravel нет: вход — свой токен устройства, поэтому страницам не нужны cookie и CSRF-группа web.
        $middleware->group('web', []);
        // Пробелы в заметках и пустые строки — данные пользователя.
        $middleware->remove([
            TrimStrings::class,
            ConvertEmptyStringsToNull::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->render(function (Throwable $e, Request $request) {
            if (! $request->is('api/*') || $e instanceof ApiException) {
                return null;
            }
            if ($e instanceof ValidationException) {
                return ApiException::json(422, 'invalid', 'Проверьте заполненные поля', $e->errors());
            }
            $status = $e instanceof HttpExceptionInterface ? $e->getStatusCode() : 500;

            return ApiException::json($status, $status === 404 ? 'not_found' : 'server', $status === 404 ? 'Такого адреса нет' : 'Ошибка на сервере, попробуйте позже');
        });
    })->create();
