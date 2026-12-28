<?php

namespace Tests;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Cache;

abstract class TestCase extends BaseTestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Cache::flush();
        $this->withHeader('X-Planner', '1');
    }

    /** Создаёт аккаунт и возвращает токен устройства. */
    protected function account(): string
    {
        return $this->postJson('/api/v1/auth/setup', [
            'code' => 'test-code', 'login' => 'Owner', 'name' => 'Владелец', 'password' => 'long-password', 'device' => 'Тест', 'kind' => 'android',
        ])->assertOk()->json('token');
    }

    protected function sync(string $token, array $changes = [], int $cursor = 0): array
    {
        return $this->withToken($token)->postJson('/api/v1/sync', ['cursor' => $cursor, 'changes' => $changes])->assertOk()->json();
    }
}
