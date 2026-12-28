<?php

namespace Tests\Feature;

use App\Support\Time;
use App\Sync\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class SyncTest extends TestCase
{
    private function at(int $seconds): string
    {
        return Time::format(now()->subHour()->startOfSecond()->addSeconds($seconds));
    }

    private function task(string $id, array $fields = [], int $at = 0): array
    {
        return ['tasks' => [['id' => $id, 'updated_at' => $this->at($at)] + $fields]];
    }

    public function test_database_matches_the_contract(): void
    {
        foreach (Schema::tables() as $table) {
            $expected = [...array_keys(Schema::fields($table)), 'user_id', 'rev', 'field_times'];
            $this->assertEqualsCanonicalizing($expected, DB::getSchemaBuilder()->getColumnListing($table), $table);
        }
    }

    public function test_new_account_gets_default_areas(): void
    {
        $areas = $this->sync($this->account())['changes']['areas'];
        $this->assertSame('Спорт', $areas[0]['name']);
        $this->assertSame(Schema::uuid('area:sport'), $areas[0]['id']);
        $this->assertFalse($areas[0]['is_test']);
    }

    public function test_cursor_returns_only_new_changes_and_numbers_are_given_by_the_server(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        $first = $this->sync($token, $this->task($id, ['title' => 'а', 'number' => 99]));
        $this->assertSame(1, $first['changes']['tasks'][0]['number']);
        $this->assertSame([], $this->sync($token, [], $first['cursor'])['changes']);
        $second = $this->sync($token, $this->task((string) Str::uuid(), ['title' => 'б']), $first['cursor']);
        $this->assertCount(1, $second['changes']['tasks']);
        $this->assertSame(2, $second['changes']['tasks'][0]['number']);
    }

    public function test_device_whose_edit_lost_gets_the_winning_record_back(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        $this->sync($token, $this->task($id, ['title' => 'а'], 0));
        $seen = $this->sync($token, $this->task($id, ['title' => 'новее'], 20))['cursor'];
        // Курсор уже дальше победившей правки, но устройство должно узнать, что его значение не принято.
        $lost = $this->sync($token, $this->task($id, ['title' => 'старее'], 10), $seen);
        $this->assertSame('новее', $lost['changes']['tasks'][0]['title']);
        // Повтор уже принятой правки ничего не меняет и никому не рассылается.
        $this->assertSame([], $this->sync($token, $this->task($id, ['title' => 'новее'], 20), $lost['cursor'])['changes']);
    }

    public function test_fields_merge_separately_and_the_later_edit_wins(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        $this->sync($token, $this->task($id, ['title' => 'а'], 0));
        $this->sync($token, $this->task($id, ['notes' => 'с сайта'], 20));
        $res = $this->sync($token, $this->task($id, ['status' => 'done', 'done_at' => $this->at(10), 'notes' => 'старое'], 10));
        $task = $res['changes']['tasks'][0];
        $this->assertSame(['done', 'с сайта', $this->at(20)], [$task['status'], $task['notes'], $task['updated_at']]);
    }

    public function test_one_record_may_come_in_several_rows(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        // Название исправили до первой отправки: строка создания пришла без него.
        $res = $this->sync($token, ['tasks' => [
            ['id' => $id, 'updated_at' => $this->at(0), 'importance' => 'must'],
            ['id' => $id, 'updated_at' => $this->at(5), 'title' => 'новое'],
        ]]);
        $this->assertSame([], $res['rejected']);
        $this->assertSame(['must', 'новое'], [$res['changes']['tasks'][0]['importance'], $res['changes']['tasks'][0]['title']]);
    }

    public function test_delete_and_restore(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        $this->sync($token, $this->task($id, ['title' => 'а'], 0));
        $this->sync($token, $this->task($id, ['deleted_at' => $this->at(1)], 1));
        $this->assertNotNull($this->sync($token)['changes']['tasks'][0]['deleted_at']);
        $this->sync($token, $this->task($id, ['deleted_at' => null], 2));
        $this->assertNull($this->sync($token)['changes']['tasks'][0]['deleted_at']);
    }

    public function test_bad_rows_are_rejected_without_blocking_good_ones(): void
    {
        $token = $this->account();
        $good = (string) Str::uuid();
        $res = $this->sync($token, ['tasks' => [
            ['id' => 'нет', 'updated_at' => $this->at(0), 'title' => 'а'],
            ['id' => (string) Str::uuid(), 'updated_at' => $this->at(0), 'title' => 'а', 'date' => '2026-02-30'],
            ['id' => (string) Str::uuid(), 'updated_at' => $this->at(0), 'status' => 'done'],
            ['id' => $good, 'updated_at' => $this->at(0), 'title' => 'хорошая', 'unknown' => 1],
        ]]);
        $this->assertSame(['invalid', 'invalid', 'missing'], array_column($res['rejected'], 'code'));
        $this->assertSame([$good], array_column($res['changes']['tasks'], 'id'));
    }

    public function test_clock_from_the_future_does_not_win_forever(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        $this->sync($token, ['tasks' => [['id' => $id, 'updated_at' => '2099-01-01T00:00:00.000Z', 'title' => 'спешит']]]);
        $this->travel(1)->minutes();
        $res = $this->sync($token, ['tasks' => [['id' => $id, 'updated_at' => Time::now(), 'title' => 'верно']]]);
        $this->assertSame('верно', $res['changes']['tasks'][0]['title']);
    }

    public function test_long_answers_come_in_pages(): void
    {
        $token = $this->account();
        $rows = array_map(fn ($i) => ['id' => (string) Str::uuid(), 'updated_at' => $this->at(0), 'title' => "т$i"], range(1, 700));
        $res = $this->sync($token, ['tasks' => $rows]);
        $this->assertTrue($res['has_more']);
        $seen = count($res['changes']['tasks']);
        $res = $this->sync($token, [], $res['cursor']);
        $this->assertFalse($res['has_more']);
        $this->assertSame(700, $seen + count($res['changes']['tasks']));
    }

    public function test_json_fields_keep_their_shape(): void
    {
        $token = $this->account();
        $id = (string) Str::uuid();
        $body = json_encode(['cursor' => 0, 'changes' => ['templates' => [['id' => $id, 'updated_at' => $this->at(0), 'name' => 'ш', 'payload' => (object) []]]]]);
        $res = $this->withToken($token)->call('POST', '/api/v1/sync', [], [], [], $this->transformHeadersToServerVars(['Authorization' => "Bearer $token", 'X-Planner' => '1', 'Content-Type' => 'application/json', 'Accept' => 'application/json']), $body);
        $this->assertStringContainsString('"payload":{}', $res->getContent());
    }

    public function test_test_data_loads_and_wipes_without_touching_real_records(): void
    {
        $token = $this->account();
        $this->withToken($token)->postJson('/api/v1/test-data/load', ['today' => '2026-12-28'])->assertOk();
        $data = $this->sync($token)['changes'];
        $this->assertTrue(collect($data['tasks'])->every(fn ($t) => $t['is_test']));

        $this->assertContains('Тест: гончарный круг', array_column(array_column($data['settings'], 'value'), 'title'));

        $mine = (string) Str::uuid();
        $comment = (string) Str::uuid();
        $soon = Time::format(now()->addSecond());
        $this->sync($token, [
            'tasks' => [['id' => $mine, 'updated_at' => $soon, 'title' => 'моя', 'place_id' => $data['places'][0]['id'], 'parent_id' => $data['tasks'][0]['id']]],
            'task_comments' => [['id' => $comment, 'updated_at' => $soon, 'task_id' => $data['tasks'][0]['id'], 'body' => 'к тестовой']],
        ]);
        $this->withToken($token)->postJson('/api/v1/test-data/wipe')->assertOk();
        $left = $this->withToken($token)->getJson('/api/v1/export')->json('tables');
        $this->assertSame([$mine], array_column($left['tasks'], 'id'));
        $this->assertNull($left['tasks'][0]['place_id']);
        $this->assertNull($left['tasks'][0]['parent_id']);
        $this->assertSame([], [...$left['places'], ...$left['task_comments'], ...$left['visits'], ...$left['time_logs'], ...$left['settings']]);
        $this->assertCount(7, $left['areas']);

        // Загрузить снова после стирания тоже можно.
        $this->withToken($token)->postJson('/api/v1/test-data/load', ['today' => '2026-12-28'])->assertOk();
        $this->assertGreaterThan(20, count($this->withToken($token)->getJson('/api/v1/export')->json('tables.tasks')));
    }
}
