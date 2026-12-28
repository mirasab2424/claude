<?php

namespace Qa;

use App\Support\Time;
use App\Sync\SyncService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

/** Ожидания — правильное поведение: тесты с номером C-… падают, пока ошибка не исправлена; test_ok_… зелёные. */
class ReproTest extends TestCase
{
    private const LOGIN = ['login' => 'owner', 'password' => 'long-password', 'kind' => 'android'];

    private function fresh(): static
    {
        return $this->flushHeaders()->withHeader('X-Planner', '1');
    }

    public function test_c03_losing_edit_gets_the_current_record_back(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        $cursor = $this->sync($token, ['tasks' => [['id' => $id, 'updated_at' => Time::now(), 'title' => 'победила']]])['cursor'];
        $late = Time::format(now()->subMinutes(10));
        $res = $this->sync($token, ['tasks' => [['id' => $id, 'updated_at' => $late, 'title' => 'проиграла']]], $cursor);
        $this->assertSame('победила', $res['changes']['tasks'][0]['title'] ?? 'запись не вернулась, отказа тоже нет: '.json_encode($res['rejected']));
    }

    public function test_c09_half_of_an_emoji_does_not_block_other_records(): void
    {
        $token = $this->account();
        $row = fn (string $title) => '{"id":"'.Str::uuid().'","updated_at":"'.Time::now().'","title":"'.$title.'"}';
        $headers = $this->transformHeadersToServerVars(['Authorization' => "Bearer $token", 'X-Planner' => '1', 'Content-Type' => 'application/json', 'Accept' => 'application/json']);
        $res = $this->call('POST', '/api/v1/sync', [], [], [], $headers, '{"cursor":0,"changes":{"tasks":['.$row('Бег \ud83c').','.$row('обычная').']}}');
        $this->assertSame(200, $res->status(), $res->getContent());
        $this->assertContains('обычная', DB::table('tasks')->pluck('title')->all());
    }

    public function test_c15_web_cookie_is_prolonged_by_use(): void
    {
        $this->account();
        $cookie = $this->fresh()->postJson('/api/v1/auth/login', ['login' => 'owner', 'password' => 'long-password'])->getCookie('planner_token', false);
        $this->travel(300)->days();
        $res = $this->call('GET', '/api/v1/me', [], ['planner_token' => $cookie->getValue()])->assertOk();
        $this->assertNotNull($res->getCookie('planner_token', false), 'Cookie умрёт через год после входа, даже если сайтом пользуются каждый день');
    }

    public function test_c16_other_sites_are_not_allowed_by_cors(): void
    {
        $res = $this->flushHeaders()->call('OPTIONS', '/api/v1/auth/login', [], [], [], [
            'HTTP_ORIGIN' => 'https://evil.example', 'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'POST', 'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'x-planner,content-type',
        ]);
        $this->assertNull($res->headers->get('Access-Control-Allow-Origin'), 'Allow-Headers: '.$res->headers->get('Access-Control-Allow-Headers'));
    }

    public function test_c17_bad_setup_form_does_not_create_the_account(): void
    {
        $this->postJson('/api/v1/auth/setup', ['code' => 'test-code', 'login' => 'a', 'name' => 'А', 'password' => 'long-password', 'kind' => 'ios'])->assertStatus(422);
        $this->assertSame(0, DB::table('users')->count());
    }

    public function test_c17_bad_claim_form_does_not_burn_the_code(): void
    {
        $token = $this->account();
        $code = $this->withToken($token)->postJson('/api/v1/auth/pair')->json('code');
        $this->fresh()->postJson('/api/v1/auth/claim', ['code' => $code, 'device' => str_repeat('я', 81)])->assertStatus(422);
        $this->postJson('/api/v1/auth/claim', ['code' => $code, 'device' => 'Телефон'])->assertOk();
    }

    public function test_c20_whole_password_is_checked(): void
    {
        $password = str_repeat('пароль', 8); // 48 букв, 96 байт: проходит правило max:72
        $made = $this->postJson('/api/v1/auth/setup', ['code' => 'test-code', 'login' => 'owner', 'name' => 'А', 'password' => $password]);
        if ($made->status() === 422) {
            $this->addToAssertionCount(1); // отказать в таком пароле тоже правильно

            return;
        }
        $this->fresh()->postJson('/api/v1/auth/login', ['login' => 'owner', 'password' => mb_substr($password, 0, 36).'совсем другое'])->assertStatus(422);
    }

    public function test_c21_unknown_login_does_not_cost_an_extra_hash(): void
    {
        $this->account();
        $real = Hash::getFacadeRoot();
        $made = 0;
        Hash::shouldReceive('make')->andReturnUsing(function ($v) use ($real, &$made) {
            $made++;

            return $real->make($v);
        });
        Hash::shouldReceive('check')->andReturnUsing(fn ($v, $h) => $real->check($v, $h));
        $this->fresh()->postJson('/api/v1/auth/login', ['login' => 'nobody', 'password' => 'nope'])->assertStatus(422);
        $this->assertSame(0, $made, 'Для неизвестного логина bcrypt считается дважды: ответ заметно дольше');
    }

    public function test_c22_strangers_cannot_lock_the_owner_out(): void
    {
        $this->account();
        $this->fresh();
        for ($i = 0; $i < 50; $i++) {
            $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.'.intdiv($i, 5)])->postJson('/api/v1/auth/login', ['login' => 'owner', 'password' => 'nope'])->assertStatus(422);
        }
        $this->withServerVariables(['REMOTE_ADDR' => '198.51.100.7'])->postJson('/api/v1/auth/login', self::LOGIN)->assertOk();
    }

    public function test_c23_trailing_newline_is_not_a_valid_date_or_time(): void
    {
        $token = $this->account();
        foreach ([['date' => "2026-12-28\n"], ['start_time' => "09:30\n"], ['area_id' => Str::uuid()."\n"]] as $bad) {
            $res = $this->sync($token, ['tasks' => [['id' => (string) Str::uuid(), 'updated_at' => Time::now(), 'title' => 'а'] + $bad]]);
            $this->assertCount(1, $res['rejected'], json_encode($bad));
        }
    }

    public function test_c24_test_tasks_are_done_on_their_own_day_in_the_east(): void
    {
        $token = $this->account();
        $this->withToken($token)->postJson('/api/v1/test-data/load', ['today' => '2026-12-28'])->assertOk();
        foreach (DB::table('tasks')->where('status', 'done')->get() as $t) {
            $this->assertSame($t->date, Carbon::parse($t->done_at)->setTimezone('Asia/Tokyo')->toDateString(), $t->title);
        }
    }

    public function test_c24_reloading_test_data_resets_edited_fields(): void
    {
        $token = $this->account();
        $load = fn () => $this->withToken($token)->postJson('/api/v1/test-data/load', ['today' => '2026-12-28'])->assertOk();
        $load();
        $task = DB::table('tasks')->where('title', 'Тест: разобрать урок по Vue')->first();
        $this->sync($token, ['tasks' => [['id' => $task->id, 'updated_at' => Time::format(now()->addSecond()), 'repeat_rule' => 'FREQ=DAILY']]]);
        $load();
        $this->assertNull(DB::table('tasks')->where('id', $task->id)->value('repeat_rule'));
    }

    // Проверено, ошибок нет.

    public function test_ok_forwarded_header_does_not_bypass_the_limit(): void
    {
        $this->account();
        $this->fresh();
        for ($i = 0; $i < 5; $i++) {
            $this->withHeader('X-Forwarded-For', "203.0.113.$i")->postJson('/api/v1/auth/login', ['login' => 'owner', 'password' => 'nope'])->assertStatus(422);
        }
        $this->withHeader('X-Forwarded-For', '203.0.113.99')->postJson('/api/v1/auth/login', self::LOGIN)->assertStatus(429);
    }

    public function test_ok_every_post_needs_the_header_and_every_private_route_a_session(): void
    {
        $token = $this->account();
        $private = 0;
        foreach (app('router')->getRoutes() as $route) {
            if (! str_starts_with($route->uri(), 'api/v1/')) {
                continue;
            }
            $method = in_array('POST', $route->methods(), true) ? 'POST' : 'GET';
            if ($method === 'POST') {
                $this->flushHeaders()->withToken($token)->json('POST', '/'.$route->uri())->assertStatus(403);
            }
            if (! in_array($route->uri(), ['api/v1/ping', 'api/v1/auth/setup', 'api/v1/auth/login', 'api/v1/auth/claim'], true)) {
                $private++;
                $this->fresh()->json($method, '/'.$route->uri())->assertStatus(401);
            }
        }
        $this->assertSame(9, $private);
    }

    public function test_ok_token_is_stored_as_hash_and_expires_after_a_year_of_silence(): void
    {
        $token = $this->account();
        $this->assertStringNotContainsString($token, json_encode(DB::table('devices')->get()));
        $this->travel(364)->days();
        $this->withToken($token)->getJson('/api/v1/me')->assertOk();
        $this->travel(364)->days();
        $this->withToken($token)->getJson('/api/v1/me')->assertOk();
        $this->travel(366)->days();
        $this->withToken($token)->getJson('/api/v1/me')->assertStatus(401);
    }

    public function test_ok_users_do_not_see_or_change_each_other(): void
    {
        $token = $this->account();
        $other = (string) Str::uuid();
        DB::table('users')->insert(['id' => $other, 'login' => 'other', 'name' => 'Б', 'password' => 'x', 'created_at' => Time::now()]);
        $id = (string) Str::uuid();
        app(SyncService::class)->push($other, ['tasks' => [['id' => $id, 'updated_at' => Time::now(), 'title' => 'чужая']]]);
        $this->assertArrayNotHasKey('tasks', $this->sync($token)['changes']);
        $this->sync($token, ['tasks' => [['id' => $id, 'updated_at' => Time::now(), 'title' => 'моя']]]);
        $this->assertSame('чужая', DB::table('tasks')->where('user_id', $other)->value('title'));
    }

    public function test_ok_null_clears_a_field_and_unknown_table_is_refused(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        $this->sync($token, ['tasks' => [['id' => $id, 'updated_at' => Time::format(now()->subMinute()), 'title' => 'а', 'date' => '2026-12-28']]]);
        $this->assertNull($this->sync($token, ['tasks' => [['id' => $id, 'updated_at' => Time::now(), 'date' => null]]])['changes']['tasks'][0]['date']);
        foreach ([['users' => [[]]], ['tasks' => 'x'], ['tasks' => ['x' => 1]], [['id' => 1]]] as $bad) {
            $this->withToken($token)->postJson('/api/v1/sync', ['cursor' => 0, 'changes' => $bad])->assertStatus(422);
        }
    }

    public function test_ok_cursor_from_the_future_returns_everything(): void
    {
        $this->assertCount(7, $this->sync($this->account(), [], 9999)['changes']['areas']);
    }
}
