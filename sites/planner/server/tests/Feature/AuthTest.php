<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class AuthTest extends TestCase
{
    public function test_setup_works_once_and_only_with_the_code(): void
    {
        $this->getJson('/api/v1/ping')->assertOk()->assertJson(['needs_setup' => true]);
        $form = ['code' => 'wrong', 'login' => 'a', 'name' => 'А', 'password' => 'long-password'];
        $this->postJson('/api/v1/auth/setup', $form)->assertStatus(403);
        $this->account();
        $this->getJson('/api/v1/ping')->assertJson(['needs_setup' => false]);
        $this->postJson('/api/v1/auth/setup', ['code' => 'test-code'] + $form)->assertStatus(409);
        $this->assertSame(1, DB::table('users')->count());
    }

    public function test_setup_is_closed_without_a_configured_code(): void
    {
        config(['planner.setup_code' => '']);
        $this->postJson('/api/v1/auth/setup', ['code' => '', 'login' => 'a', 'name' => 'А', 'password' => 'long-password'])->assertStatus(422);
        $this->postJson('/api/v1/auth/setup', ['code' => 'x', 'login' => 'a', 'name' => 'А', 'password' => 'long-password'])->assertStatus(403);
    }

    public function test_web_login_uses_an_http_only_cookie(): void
    {
        $this->account();
        $res = $this->postJson('/api/v1/auth/login', ['login' => ' owner ', 'password' => 'long-password'])->assertOk()->assertJsonMissingPath('token');
        $cookie = $res->getCookie('planner_token', false);
        $this->assertTrue($cookie->isHttpOnly());
        $this->assertSame('strict', $cookie->getSameSite());
        $this->flushHeaders()->withHeader('X-Planner', '1');
        $this->call('GET', '/api/v1/me', [], ['planner_token' => $cookie->getValue()])->assertOk()->assertJsonPath('user.login', 'owner');
    }

    public function test_requests_without_session_or_header_are_refused(): void
    {
        $token = $this->account();
        $this->getJson('/api/v1/me')->assertStatus(401);
        $this->postJson('/api/v1/sync', ['cursor' => 0])->assertStatus(401);
        $this->flushHeaders()->withToken($token)->postJson('/api/v1/sync', ['cursor' => 0])->assertStatus(403);
    }

    public function test_guessing_is_limited(): void
    {
        $this->account();
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/auth/login', ['login' => 'owner', 'password' => 'nope'])->assertStatus(422);
        }
        $this->postJson('/api/v1/auth/login', ['login' => 'owner', 'password' => 'long-password'])->assertStatus(429);
    }

    public function test_pairing_code_works_once_and_expires(): void
    {
        $token = $this->account();
        $code = $this->withToken($token)->postJson('/api/v1/auth/pair')->assertOk()->json('code');
        $this->flushHeaders()->withHeader('X-Planner', '1');
        $phone = $this->postJson('/api/v1/auth/claim', ['code' => $code, 'device' => 'Телефон', 'kind' => 'android'])->assertOk()->json('token');
        $this->withToken($phone)->getJson('/api/v1/me')->assertOk()->assertJsonCount(2, 'devices');
        $this->postJson('/api/v1/auth/claim', ['code' => $code])->assertStatus(422);

        $code = $this->withToken($token)->postJson('/api/v1/auth/pair')->json('code');
        $this->travel(6)->minutes();
        $this->postJson('/api/v1/auth/claim', ['code' => $code])->assertStatus(422);
    }

    public function test_new_password_and_revoke_sign_out_other_devices(): void
    {
        $first = $this->account();
        $login = fn () => $this->postJson('/api/v1/auth/login', ['login' => 'owner', 'password' => 'long-password', 'kind' => 'android'])->json('token');
        $second = $login();
        $devices = $this->withToken($first)->getJson('/api/v1/me')->json('devices');
        $other = collect($devices)->firstWhere('current', false);
        $this->withToken($first)->postJson('/api/v1/devices/revoke', ['id' => $other['id']])->assertOk();
        $this->withToken($second)->getJson('/api/v1/me')->assertStatus(401);

        $third = $login();
        $this->withToken($first)->postJson('/api/v1/me/password', ['current' => 'bad', 'password' => 'another-password'])->assertStatus(422);
        $this->withToken($first)->postJson('/api/v1/me/password', ['current' => 'long-password', 'password' => 'another-password'])->assertOk();
        $this->withToken($third)->getJson('/api/v1/me')->assertStatus(401);
        $this->withToken($first)->getJson('/api/v1/me')->assertOk();
    }
}
