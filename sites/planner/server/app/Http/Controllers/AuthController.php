<?php

namespace App\Http\Controllers;

use App\Support\ApiException;
use App\Support\Devices;
use App\Support\Time;
use App\Sync\Starter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;

class AuthController
{
    private const PASSWORD = ['required', 'string', 'min:10', 'max:72'];

    public function ping(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'contract' => 1,
            'server_time' => Time::now(),
            'needs_setup' => config('planner.setup_code') !== '' && ! DB::table('users')->exists(),
        ]);
    }

    /** Первый и единственный аккаунт. Регистрации для других пока нет. */
    public function setup(Request $request, Starter $starter): JsonResponse
    {
        $data = $request->validate([
            'code' => ['required', 'string'],
            'login' => ['required', 'string', 'max:80'],
            'name' => ['required', 'string', 'max:80'],
            'password' => self::PASSWORD,
        ]);
        $this->limit('setup', $request->ip(), 10);
        $expected = (string) config('planner.setup_code');
        if ($expected === '' || ! hash_equals($expected, $data['code'])) {
            throw new ApiException(403, 'code', 'Неверный код установки');
        }

        $id = (string) Str::uuid();
        $hash = Hash::make($data['password']);
        DB::transaction(function () use ($id, $data, $hash, $starter) {
            if (DB::table('users')->exists()) {
                throw new ApiException(409, 'exists', 'Аккаунт уже создан, войдите');
            }
            DB::table('users')->insert([
                'id' => $id,
                'login' => self::normalize($data['login']),
                'name' => trim($data['name']),
                'password' => $hash,
                'created_at' => Time::now(),
            ]);
            $starter->defaultAreas($id);
        });

        return $this->enter($request, $id);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['login' => ['required', 'string', 'max:80'], 'password' => ['required', 'string', 'max:200']]);
        $login = self::normalize($data['login']);
        $key = $this->limit('login', $request->ip().'|'.$login, 5);
        $this->limit('login-all', $login, 50);

        $user = DB::table('users')->where('login', $login)->first();
        // Проверяем пароль и для неизвестного логина, чтобы по времени ответа нельзя было угадать логин.
        $ok = Hash::check($data['password'], $user->password ?? self::dummyHash());
        if (! $user || ! $ok) {
            throw new ApiException(422, 'credentials', 'Неверный логин или пароль');
        }
        RateLimiter::clear($key);

        return $this->enter($request, $user->id);
    }

    public function pair(Request $request): JsonResponse
    {
        $code = str_pad((string) random_int(0, 99_999_999), 8, '0', STR_PAD_LEFT);
        $expires = Time::format(now()->addMinutes(5));
        DB::table('pairings')->where('user_id', $request->attributes->get('user_id'))->orWhere('expires_at', '<', Time::now())->delete();
        DB::table('pairings')->insert([
            'code_hash' => self::codeHash($code),
            'user_id' => $request->attributes->get('user_id'),
            'expires_at' => $expires,
        ]);

        return response()->json(['code' => $code, 'expires_at' => $expires]);
    }

    public function claim(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'string', 'max:20']]);
        $this->limit('claim', $request->ip(), 5);
        $this->limit('claim-all', 'all', 30);
        $hash = self::codeHash(preg_replace('/\D/', '', $data['code']));
        $row = DB::table('pairings')->where('code_hash', $hash)->where('expires_at', '>', Time::now())->first();
        // Удаление решает, кто успел первым: код срабатывает один раз.
        if (! $row || DB::table('pairings')->where('code_hash', $hash)->delete() !== 1) {
            throw new ApiException(422, 'code', 'Код не подошёл или устарел, получите новый на сайте');
        }

        return $this->enter($request, $row->user_id);
    }

    public function logout(Request $request): JsonResponse
    {
        DB::table('devices')->where('id', $request->attributes->get('device')->id)->delete();

        return response()->json(['ok' => true])->withCookie(Devices::cookie(''));
    }

    public function me(Request $request): JsonResponse
    {
        $current = $request->attributes->get('device');

        return response()->json([
            'user' => $this->user($current->user_id),
            'devices' => DB::table('devices')->where('user_id', $current->user_id)->orderByDesc('last_used_at')->get()
                ->map(fn ($d) => ['id' => $d->id, 'name' => $d->name, 'kind' => $d->kind, 'last_used_at' => $d->last_used_at, 'current' => $d->id === $current->id]),
        ]);
    }

    public function password(Request $request): JsonResponse
    {
        $data = $request->validate(['current' => ['required', 'string', 'max:200'], 'password' => self::PASSWORD]);
        $device = $request->attributes->get('device');
        $this->limit('password', $device->user_id, 5);
        if (! Hash::check($data['current'], DB::table('users')->where('id', $device->user_id)->value('password'))) {
            throw new ApiException(422, 'credentials', 'Текущий пароль не подошёл');
        }
        DB::table('users')->where('id', $device->user_id)->update(['password' => Hash::make($data['password'])]);
        DB::table('devices')->where('user_id', $device->user_id)->where('id', '!=', $device->id)->delete();
        DB::table('pairings')->where('user_id', $device->user_id)->delete();

        return response()->json(['ok' => true]);
    }

    public function revoke(Request $request): JsonResponse
    {
        $data = $request->validate(['id' => ['required', 'string']]);
        DB::table('devices')->where('user_id', $request->attributes->get('user_id'))->where('id', $data['id'])->delete();

        return response()->json(['ok' => true]);
    }

    private function enter(Request $request, string $userId): JsonResponse
    {
        $data = $request->validate(['device' => ['nullable', 'string', 'max:80'], 'kind' => ['nullable', 'in:web,android']]);
        $kind = $data['kind'] ?? 'web';
        $token = Devices::create($userId, $data['device'] ?? 'Устройство', $kind);
        $user = $this->user($userId);

        return $kind === 'web'
            ? response()->json(['user' => $user])->withCookie(Devices::cookie($token))
            : response()->json(['user' => $user, 'token' => $token]);
    }

    private function user(string $id): object
    {
        return DB::table('users')->where('id', $id)->first(['id', 'login', 'name']);
    }

    /** Не больше $max попыток за 5 минут. */
    private function limit(string $name, string $who, int $max): string
    {
        $key = "$name:".hash('sha256', $who);
        if (RateLimiter::tooManyAttempts($key, $max)) {
            throw new ApiException(429, 'limit', 'Слишком много попыток, подождите 5 минут');
        }
        RateLimiter::hit($key, 300);

        return $key;
    }

    private static function normalize(string $login): string
    {
        return mb_strtolower(trim($login));
    }

    private static function codeHash(string $code): string
    {
        return hash('sha256', "pair:$code");
    }

    private static function dummyHash(): string
    {
        static $hash;

        return $hash ??= Hash::make('нет такого пользователя');
    }
}
