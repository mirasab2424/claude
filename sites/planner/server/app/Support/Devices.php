<?php

namespace App\Support;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Cookie;

/** Входы с устройств. Сам токен не хранится, только его хеш. */
class Devices
{
    public const COOKIE = 'planner_token';

    private const DAYS = 365;

    public static function create(string $userId, string $name, string $kind): string
    {
        $token = Str::random(64);
        DB::table('devices')->insert([
            'id' => (string) Str::uuid(),
            'user_id' => $userId,
            'name' => $name,
            'kind' => $kind,
            'token_hash' => hash('sha256', $token),
            'last_used_at' => Time::now(),
            'created_at' => Time::now(),
        ]);

        return $token;
    }

    public static function find(Request $request): ?object
    {
        $token = $request->bearerToken() ?: $request->cookie(self::COOKIE);
        if (! is_string($token) || $token === '') {
            return null;
        }
        $device = DB::table('devices')->where('token_hash', hash('sha256', $token))->first();
        if (! $device || $device->last_used_at < Time::ago(days: self::DAYS)) {
            return null;
        }
        if ($device->last_used_at < Time::ago(days: 1)) {
            DB::table('devices')->where('id', $device->id)->update(['last_used_at' => Time::now()]);
        }

        return $device;
    }

    public static function cookie(string $token): Cookie
    {
        // За прокси хостинга запрос может выглядеть как http, поэтому смотрим и на адрес сайта.
        $secure = request()->isSecure() || str_starts_with((string) config('app.url'), 'https://');

        return cookie(self::COOKIE, $token, $token === '' ? -1 : self::DAYS * 1440, '/', null, $secure, true, false, 'strict');
    }
}
