<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DataController;
use App\Http\Middleware\Authenticate;
use App\Http\Middleware\RequirePlannerHeader;
use Illuminate\Support\Facades\Route;

Route::middleware(RequirePlannerHeader::class)->group(function () {
    Route::get('/ping', [AuthController::class, 'ping']);
    Route::post('/auth/setup', [AuthController::class, 'setup']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::post('/auth/claim', [AuthController::class, 'claim']);

    Route::middleware(Authenticate::class)->group(function () {
        Route::post('/auth/pair', [AuthController::class, 'pair']);
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/me/password', [AuthController::class, 'password']);
        Route::post('/devices/revoke', [AuthController::class, 'revoke']);

        Route::post('/sync', [DataController::class, 'sync']);
        Route::post('/test-data/load', [DataController::class, 'loadTestData']);
        Route::post('/test-data/wipe', [DataController::class, 'wipeTestData']);
        Route::get('/export', [DataController::class, 'export']);
    });
});
