<?php

namespace App\Sync;

use App\Support\Time;
use Ramsey\Uuid\Uuid;

/** Читает contract/schema.json и проверяет по нему значения. */
class Schema
{
    public const UUID = '/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/';

    private static ?array $schema = null;

    public static function get(): array
    {
        return self::$schema ??= json_decode(file_get_contents(config('planner.contract').'/schema.json'), true, flags: JSON_THROW_ON_ERROR);
    }

    /** @return list<string> */
    public static function tables(): array
    {
        return array_keys(self::get()['tables']);
    }

    /** Поля, которые клиент может менять: свои поля таблицы, удаление и пометка «тест». */
    public static function writable(string $table): array
    {
        $common = self::get()['common'];

        return array_filter(self::get()['tables'][$table], fn ($f) => empty($f['readonly']))
            + ['deleted_at' => $common['deleted_at'], 'is_test' => $common['is_test']];
    }

    /** Все поля записи в том виде, в каком их получает клиент. */
    public static function fields(string $table): array
    {
        return self::get()['common'] + self::get()['tables'][$table];
    }

    /** UUID версии 5 в пространстве имён контракта. */
    public static function uuid(string $name): string
    {
        return Uuid::uuid5(self::get()['namespace'], $name)->toString();
    }

    /** Возвращает [значение для базы, null] или [null, текст ошибки]. */
    public static function check(array $field, mixed $value): array
    {
        if ($value === null) {
            return empty($field['nullable']) ? [null, 'не может быть пустым'] : [null, null];
        }
        $type = $field['type'];
        $ok = match ($type) {
            'uuid' => is_string($value) && preg_match(self::UUID, $value),
            'string' => is_string($value) && mb_strlen($value) <= $field['max'],
            'enum' => in_array($value, $field['values'], true),
            'integer' => is_int($value),
            'number' => (is_int($value) || is_float($value)) && is_finite((float) $value),
            'boolean' => is_bool($value),
            'date' => Time::isDate($value),
            'time' => is_string($value) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $value),
            'timestamp' => Time::parse($value) !== null,
            'json' => true,
        };
        if (! $ok || (isset($field['min']) && $value < $field['min']) || (isset($field['max']) && $type !== 'string' && $value > $field['max'])) {
            return [null, 'недопустимое значение'];
        }

        return [match ($type) {
            'timestamp' => Time::parse($value),
            'json' => json_encode($value, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
            'boolean' => (int) $value,
            default => $value,
        }, null];
    }

    public static function toJson(array $field, mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }

        return match ($field['type']) {
            'integer' => (int) $value,
            'number' => (float) $value,
            'boolean' => (bool) $value,
            'json' => json_decode($value, false),
            default => $value,
        };
    }
}
