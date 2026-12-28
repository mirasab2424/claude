<?php

namespace App\Sync;

use App\Support\Time;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/** Стартовые типы задач и тестовые данные. Те же записи без сервера создаёт web/src/core/seed.ts. */
class Starter
{
    public function __construct(private SyncService $sync) {}

    public function defaultAreas(string $userId): void
    {
        $rows = [];
        foreach ($this->read('default-areas.json') as $sort => $area) {
            $key = $area['key'];
            unset($area['key']);
            $rows[] = ['id' => Schema::uuid("area:$key"), 'updated_at' => Time::now(), 'sort' => $sort] + $area;
        }
        $this->push($userId, ['areas' => $rows]);
    }

    public function loadTestData(string $userId, string $today): int
    {
        return DB::transaction(function () use ($userId, $today) {
            $this->wipeTestData($userId);
            $at = $this->after($userId);
            $mark = ['updated_at' => $at, 'is_test' => true, 'deleted_at' => null];
            $area = fn (?string $key) => $key ? Schema::uuid("area:$key") : null;
            $test = fn (?string $key) => $key ? Schema::uuid("test:$key") : null;
            $day = fn (int $shift) => Carbon::parse($today)->addDays($shift)->toDateString();
            $data = $this->read('test-data.json');
            $out = [];

            foreach ($data['places'] as $p) {
                $out['places'][] = $mark + ['id' => $test($p['key']), 'area_id' => $area($p['area'])] + array_intersect_key($p, array_flip(['name', 'lat', 'lng', 'note']));
            }
            foreach ($data['tasks'] as $sort => $t) {
                $horizon = $t['horizon'] ?? 'day';
                $date = match ($horizon) {
                    'year' => substr($today, 0, 4).'-01-01',
                    'month' => substr($today, 0, 7).'-01',
                    'week' => Carbon::parse($today)->startOfWeek(Carbon::MONDAY)->toDateString(),
                    'day' => isset($t['day']) ? $day($t['day']) : null,
                };
                $done = ($t['status'] ?? 'open') === 'done' ? Time::format(Carbon::parse("$date 15:00:00", 'UTC')) : null;
                $id = $test($t['key']);
                $plain = ['title', 'importance', 'start_time', 'duration_min', 'remind_min', 'repeat_rule', 'notes', 'status', 'moved_count'];
                $out['tasks'][] = $mark + [
                    'id' => $id, 'horizon' => $horizon, 'date' => $date, 'sort' => $sort, 'done_at' => $done,
                    'area_id' => $area($t['area'] ?? null), 'parent_id' => $test($t['parent'] ?? null), 'series_id' => $test($t['series'] ?? null), 'place_id' => $test($t['place'] ?? null),
                ] + array_intersect_key($t, array_flip($plain)) + ['status' => 'open', 'moved_count' => 0, 'notes' => '', 'start_time' => null];
                if ($done && isset($t['spent_min'])) {
                    $out['time_logs'][] = $mark + [
                        'id' => $test($t['key'].':log'), 'task_id' => $id, 'source' => 'web', 'duration_sec' => $t['spent_min'] * 60,
                        'started_at' => Time::format(Carbon::parse($done)->subMinutes($t['spent_min'])),
                    ];
                }
                if (isset($t['rating'])) {
                    $out['task_comments'][] = $mark + ['id' => $test($t['key'].':comment'), 'task_id' => $id, 'body' => $t['comment'] ?? '', 'rating' => $t['rating']];
                }
            }
            foreach ($data['visits'] as $v) {
                $out['visits'][] = $mark + ['id' => $test($v['key']), 'place_id' => $test($v['place']), 'date' => $day($v['day']), 'note' => $v['note']];
            }
            $setting = function (string $key, array $value) use (&$out, $mark) {
                $out['settings'][] = $mark + ['id' => Schema::uuid("setting:$key"), 'key' => $key, 'value' => $value];
            };
            foreach ($data['habits'] as $key) {
                $setting('habit:'.$test($key), ['added' => $today]);
            }
            foreach ($data['wishes'] as $w) {
                $setting('wish:'.$test("wish:{$w['key']}"), [
                    'title' => $w['title'], 'note' => '', 'area_id' => $area($w['area']), 'added' => $today, 'task_id' => $test($w['task'] ?? null), 'answer' => null,
                ]);
            }
            $this->push($userId, $out);

            return array_sum(array_map('count', $out));
        });
    }

    /** Удаляет тестовые записи и всё, что к ним привязано; из настоящих записей убирает ссылки на них. */
    public function wipeTestData(string $userId): int
    {
        return DB::transaction(function () use ($userId) {
            $live = fn (string $table) => DB::table($table)->where('user_id', $userId)->whereNull('deleted_at');
            $ids = [];
            foreach (Schema::tables() as $table) {
                $ids[$table] = $live($table)->where('is_test', 1)->pluck('id')->flip()->all();
            }
            $links = [
                'task_comments' => ['task_id' => 'tasks'],
                'time_logs' => ['task_id' => 'tasks'],
                'visits' => ['place_id' => 'places'],
            ];
            foreach ($links as $table => $columns) {
                foreach ($columns as $column => $target) {
                    foreach ($live($table)->get(['id', $column]) as $row) {
                        if (isset($ids[$target][$row->$column])) {
                            $ids[$table][$row->id] = true;
                        }
                    }
                }
            }

            $at = $this->after($userId);
            $out = [];
            foreach ($ids as $table => $set) {
                foreach (array_keys($set) as $id) {
                    $out[$table][] = ['id' => $id, 'updated_at' => $at, 'deleted_at' => $at];
                }
            }
            $refs = [
                'tasks' => ['parent_id' => 'tasks', 'place_id' => 'places', 'area_id' => 'areas'],
                'visits' => ['task_id' => 'tasks'],
                'places' => ['area_id' => 'areas'],
            ];
            foreach ($refs as $table => $columns) {
                foreach ($columns as $column => $target) {
                    foreach ($live($table)->whereNotNull($column)->get(['id', $column]) as $row) {
                        if (isset($ids[$target][$row->$column]) && ! isset($ids[$table][$row->id])) {
                            $out[$table][] = ['id' => $row->id, 'updated_at' => $at, $column => null];
                        }
                    }
                }
            }
            $this->push($userId, $out);

            return array_sum(array_map('count', $ids));
        });
    }

    /** Время строго позже всех правок, иначе победила бы она. */
    private function after(string $userId): string
    {
        $last = Time::now();
        foreach (Schema::tables() as $table) {
            $last = max($last, (string) DB::table($table)->where('user_id', $userId)->max('updated_at'));
        }

        return Time::format(Carbon::parse($last)->addMillisecond());
    }

    private function push(string $userId, array $changes): void
    {
        if ($rejected = $this->sync->push($userId, $changes)) {
            throw new RuntimeException('Записи не приняты: '.json_encode($rejected, JSON_UNESCAPED_UNICODE));
        }
    }

    private function read(string $file): array
    {
        return json_decode(file_get_contents(config('planner.contract')."/$file"), true, flags: JSON_THROW_ON_ERROR);
    }
}
