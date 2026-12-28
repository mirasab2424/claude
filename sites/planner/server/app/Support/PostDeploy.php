<?php

namespace App\Support;

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Хостинг без консоли: выкладка кладёт рядом с кодом файл deploy-version,
 * первый запрос после неё создаёт базу (если её нет) и применяет миграции.
 * Тестовые данные здесь не создаются никогда.
 */
class PostDeploy
{
    public static function runIfNeeded(): void
    {
        $versionFile = base_path('deploy-version');
        $version = is_file($versionFile) ? trim((string) file_get_contents($versionFile)) : '';
        $doneFile = storage_path('framework/deployed-version');
        $isDone = fn () => is_file($doneFile) && trim((string) file_get_contents($doneFile)) === $version;
        if ($version === '' || $isDone()) {
            return;
        }

        foreach (['framework/cache/data', 'framework/views', 'logs'] as $dir) {
            is_dir(storage_path($dir)) || @mkdir(storage_path($dir), 0755, true);
        }
        // Остальные запросы ждут: без таблиц они всё равно упадут.
        $lock = fopen(storage_path('framework/post-deploy.lock'), 'c');
        if (! $lock || ! flock($lock, LOCK_EX)) {
            return;
        }
        try {
            clearstatcache();
            if ($isDone()) {
                return;
            }
            $file = config('database.connections.'.config('database.default').'.database');
            if ($file !== ':memory:' && ! is_file($file)) {
                touch($file);
            }
            Artisan::call('migrate', ['--force' => true]);
            file_put_contents($doneFile, $version);
        } catch (Throwable $e) {
            Log::error("Post-deploy $version: ".$e->getMessage());
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
}
