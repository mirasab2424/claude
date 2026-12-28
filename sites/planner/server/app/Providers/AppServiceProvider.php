<?php

namespace App\Providers;

use App\Support\PostDeploy;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        if (! $this->app->runningInConsole()) {
            PostDeploy::runIfNeeded();
        }
    }
}
