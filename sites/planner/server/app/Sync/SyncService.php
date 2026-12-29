<?php

namespace App\Sync;

use App\Support\Time;
use Illuminate\Support\Facades\DB;

/**
 * Обмен изменениями. Для каждого поля помним время последней правки (field_times),
 * побеждает более поздняя. Номер ревизии растёт с каждым изменением и служит курсором.
 */
class SyncService
{
    public const MAX_IN = 2000;

    public const MAX_OUT = 500;

    /** @return list<array{table: string, id: mixed, code: string, message: string}> отклонённые записи */
    public function push(string $userId, array $changes): array
    {
        $rejected = [];
        DB::transaction(function () use ($userId, $changes, &$rejected) {
            $user = DB::table('users')->where('id', $userId)->first(['rev', 'last_number']);
            $rev = $user->rev;
            $number = $user->last_number;
            foreach (Schema::tables() as $table) {
                foreach ($this->group($table, $changes[$table] ?? [], $rejected) as $id => $edits) {
                    $error = $this->apply($userId, $table, (string) $id, $edits, $rev, $number);
                    if ($error) {
                        $rejected[] = ['table' => $table, 'id' => (string) $id] + $error;
                    }
                }
            }
            DB::table('users')->where('id', $userId)->update(['rev' => $rev, 'last_number' => $number]);
        });

        return $rejected;
    }

    /**
     * Собирает правки по записям: у одной записи может быть несколько строк с разным временем.
     *
     * @return array<string, array<string, array{0: mixed, 1: string}>> id → поле → [значение, время]
     */
    private function group(string $table, array $rows, array &$rejected): array
    {
        $limit = Time::format(now()->addMinutes(5));
        $out = [];
        foreach ($rows as $row) {
            $id = is_array($row) ? ($row['id'] ?? null) : null;
            $at = is_array($row) ? Time::parse($row['updated_at'] ?? null) : null;
            if (! is_string($id) || ! preg_match(Schema::UUID, $id) || $at === null) {
                $rejected[] = ['table' => $table, 'id' => $id, 'code' => 'invalid', 'message' => 'Нужны id и updated_at'];

                continue;
            }
            // Часы устройства спешат: иначе его правки побеждали бы всегда.
            $at = $at > $limit ? Time::now() : $at;
            $out[$id] ??= [];
            foreach ($row as $field => $value) {
                if (! isset($out[$id][$field]) || $at >= $out[$id][$field][1]) {
                    $out[$id][$field] = [$value, $at];
                }
            }
        }

        return $out;
    }

    private function apply(string $userId, string $table, string $id, array $edits, int &$rev, int &$number): ?array
    {
        $row = DB::table($table)->where('user_id', $userId)->where('id', $id)->first();
        $times = $row ? json_decode($row->field_times, true) : [];
        $set = [];
        $lost = false;
        foreach (Schema::writable($table) as $name => $field) {
            if (! isset($edits[$name])) {
                continue;
            }
            [$value, $at] = $edits[$name];
            [$clean, $error] = Schema::check($field, $value);
            if ($error) {
                return ['code' => 'invalid', 'message' => "Поле $name: $error"];
            }
            if (! $row || $at > ($times[$name] ?? '')) {
                $set[$name] = $clean;
                $times[$name] = $at;
            } elseif (json_encode(Schema::toJson($field, $clean)) !== json_encode(Schema::toJson($field, $row->$name))) {
                $lost = true;
            }
        }
        // Правка проиграла более новой, а та могла прийти на это устройство раньше и быть пропущена, пока поле ждало
        // отправки. Новая ревизия вернёт ему запись, иначе устройство навсегда осталось бы со своим значением.
        if ($row && ! $set && ! $lost) {
            return null;
        }

        if (! $row) {
            foreach (Schema::writable($table) as $name => $field) {
                if (array_key_exists($name, $set)) {
                    continue;
                }
                if (! array_key_exists('default', $field)) {
                    // Правка записи, которой на сервере нет: клиенту надо прислать её целиком.
                    return ['code' => 'missing', 'message' => "Новой записи не хватает поля $name"];
                }
                $set[$name] = Schema::check($field, $field['default'])[0];
            }
            $set['created_at'] = Time::parse($edits['created_at'][0] ?? null) ?? $edits['updated_at'][1];
            if ($table === 'tasks') {
                $set['number'] = ++$number;
            }
        }

        $set += ['rev' => ++$rev, 'updated_at' => max($times ?: [$edits['updated_at'][1]]), 'field_times' => json_encode($times)];
        $row
            ? DB::table($table)->where('user_id', $userId)->where('id', $id)->update($set)
            : DB::table($table)->insert($set + ['user_id' => $userId, 'id' => $id]);

        return null;
    }

    /** Изменения после курсора в порядке ревизий. */
    public function pull(string $userId, int $cursor): array
    {
        // Одна транзакция — один снимок: ревизия не может появиться «задним числом» между запросами к таблицам.
        return DB::transaction(function () use ($userId, $cursor) {
            $head = (int) DB::table('users')->where('id', $userId)->value('rev');
            // Курсор из будущего бывает после восстановления сервера из копии: отдаём всё заново.
            $cursor = $cursor > $head ? 0 : $cursor;
            $found = [];
            foreach (Schema::tables() as $table) {
                $rows = DB::table($table)->where('user_id', $userId)->where('rev', '>', $cursor)->orderBy('rev')->limit(self::MAX_OUT + 1)->get();
                foreach ($rows as $row) {
                    $found[$row->rev] = [$table, $row];
                }
            }
            ksort($found);
            $more = count($found) > self::MAX_OUT;
            $page = array_slice($found, 0, self::MAX_OUT, true);

            $changes = [];
            foreach ($page as [$table, $row]) {
                $changes[$table][] = $this->present($table, $row);
            }

            return ['cursor' => $more ? array_key_last($page) : $head, 'has_more' => $more, 'changes' => (object) $changes];
        });
    }

    /** Все неудалённые записи пользователя. */
    public function all(string $userId): array
    {
        $out = [];
        foreach (Schema::tables() as $table) {
            $out[$table] = DB::table($table)->where('user_id', $userId)->whereNull('deleted_at')->orderBy('rev')->get()
                ->map(fn ($row) => $this->present($table, $row))->all();
        }

        return $out;
    }

    private function present(string $table, object $row): array
    {
        $out = [];
        foreach (Schema::fields($table) as $name => $field) {
            $out[$name] = Schema::toJson($field, $row->$name);
        }

        return $out;
    }
}
