<?php

/** Вход по одному паролю. Подписанная cookie на 30 дней; смена пароля закрывает вход на всех устройствах. */
final class Auth
{
    const DAYS = 30;
    const TRIES = 8;

    public function __construct(private Store $store)
    {
    }

    private function hash(): string
    {
        return $this->store->secret('auth')['hash'] ?? Dict::PASSWORD;
    }

    private function key(): string
    {
        $a = $this->store->secret('auth');
        if (empty($a['key'])) {
            $a['key'] = bin2hex(random_bytes(32));
            $this->store->putSecret('auth', $a);
        }

        return $a['key'] . $this->hash();
    }

    private function sign(string $what): string
    {
        return hash_hmac('sha256', $what, $this->key());
    }

    public function check(): bool
    {
        [$till, $rnd, $sig] = $this->parts();
        if (!ctype_digit($till) || (int) $till <= time() || !hash_equals($this->sign("$till.$rnd"), $sig)) {
            return false;
        }
        if (isset($this->closed()[$rnd])) { // из этого входа уже вышли
            return false;
        }
        if ((int) $till < time() + self::DAYS * 43200) { // прошла половина срока: продлеваем
            $this->remember($rnd);
        }

        return true;
    }

    private function parts(): array
    {
        $c = $_COOKIE['orkadm'] ?? '';

        return explode('.', is_string($c) ? $c : '') + ['', '', ''];
    }

    public function csrf(): string
    {
        return $this->sign('csrf' . $this->parts()[1]);
    }

    /** @return string пусто — вошли, иначе текст ошибки */
    public function login(string $password): string
    {
        $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
        // Попытка записывается до проверки пароля: одновременные запросы предел не обойдут
        $allowed = $this->store->locked(function () use ($ip) {
            try {
                $was = $this->store->secret('tries');
            } catch (RuntimeException) {
                $was = [];
            }
            $all = array_filter(array_map(fn ($t) => array_values(array_filter($t, fn ($x) => $x > time() - 900)), $was));
            if (count($all[$ip] ?? []) >= self::TRIES) {
                return false;
            }
            $all[$ip][] = time();
            $this->store->putSecret('tries', $all);

            return true;
        });
        if (!$allowed) {
            return 'Слишком много попыток. Подождите 15 минут и попробуйте снова.';
        }
        if (!password_verify(trim($password), $this->hash())) {
            return 'Пароль не подошёл. Проверьте раскладку клавиатуры и большие буквы.';
        }
        $this->store->locked(function () use ($ip) {
            $all = $this->store->secret('tries');
            unset($all[$ip]);
            $this->store->putSecret('tries', $all);
        });
        $this->remember();

        return '';
    }

    private function remember(string $rnd = ''): void
    {
        $v = (time() + self::DAYS * 86400) . '.' . ($rnd ?: bin2hex(random_bytes(8)));
        $this->cookie("$v." . $this->sign($v), time() + self::DAYS * 86400);
    }

    /** Закрытые входы: номер входа → до какого времени помнить. Нечитаемый файл не должен запереть магазин снаружи. */
    private function closed(): array
    {
        try {
            return $this->store->secret('closed');
        } catch (RuntimeException) {
            return [];
        }
    }

    /** Выход закрывает именно этот вход: его cookie больше не подойдёт, другие устройства остаются. */
    public function logout(): void
    {
        $rnd = $this->parts()[1];
        if ($this->check()) {
            $this->store->locked(function () use ($rnd) {
                $all = array_filter($this->closed(), fn ($till) => $till > time());
                $all[$rnd] = time() + (self::DAYS + 1) * 86400;
                $this->store->putSecret('closed', $all);
            });
        }
        $this->cookie('', 1);
    }

    /** @return string пусто — сменили, иначе текст ошибки */
    public function change(string $old, string $new, string $again): string
    {
        if (!password_verify(trim($old), $this->hash())) {
            return 'Текущий пароль введён неверно.';
        }
        if (mb_strlen(trim($new)) < 8) {
            return 'Новый пароль слишком короткий. Нужно не меньше 8 символов.';
        }
        $digits = substr(preg_replace('/\D/', '', $this->store->read()['contacts']['phone'] ?? ''), -7);
        if (preg_match('/орхиде|or[kc]?hide|orchid/ui', $new) || ($digits && str_contains(preg_replace('/\D/', '', $new), $digits)) || preg_match('/^(.)\1*$|^12345678/u', trim($new))) {
            return 'Такой пароль легко угадать. Придумайте другой, без названия и телефона магазина.';
        }
        if (trim($new) !== trim($again)) {
            return 'Новый пароль в двух полях отличается. Введите одинаково.';
        }
        $this->store->putSecret('auth', ['key' => bin2hex(random_bytes(32)), 'hash' => password_hash(trim($new), PASSWORD_BCRYPT)]);
        $this->remember();

        return '';
    }

    private function cookie(string $v, int $till): void
    {
        $https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
        setcookie('orkadm', $v, ['expires' => $till, 'path' => '/admin', 'httponly' => true, 'samesite' => 'Lax', 'secure' => $https]);
        $_COOKIE['orkadm'] = $v;
    }
}
