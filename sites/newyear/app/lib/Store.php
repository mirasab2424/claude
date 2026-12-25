<?php

namespace NY;

use PDO;

/**
 * Комнаты в SQLite: одна строка = одна комната, состояние целиком в JSON.
 * Опрос (poll) читает только rev и deadline, поэтому почти ничего не стоит хостингу.
 */
final class Store
{
    public PDO $pdo;

    public function __construct(string $file)
    {
        if (!is_dir(dirname($file))) {
            mkdir(dirname($file), 0755, true);
        }
        $new = !is_file($file);
        $this->pdo = new PDO('sqlite:' . $file, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
        $this->pdo->exec('PRAGMA busy_timeout = 6000');
        $this->pdo->exec('PRAGMA synchronous = OFF');
        if ($new || !$this->pdo->query("SELECT 1 FROM sqlite_master WHERE name = 'hits'")->fetchColumn()) {
            $this->pdo->exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, state TEXT NOT NULL, rev INTEGER NOT NULL, deadline INTEGER NOT NULL DEFAULT 0, updated INTEGER NOT NULL, created INTEGER NOT NULL)');
            $this->pdo->exec('CREATE TABLE IF NOT EXISTS draws (id TEXT PRIMARY KEY, code TEXT NOT NULL, data TEXT NOT NULL)');
            $this->pdo->exec('CREATE INDEX IF NOT EXISTS draws_code ON draws(code)');
            $this->pdo->exec('CREATE TABLE IF NOT EXISTS hits (day TEXT PRIMARY KEY, n INTEGER NOT NULL)');
        }
    }

    public function head(string $code): ?array
    {
        $q = $this->pdo->prepare('SELECT rev, deadline FROM rooms WHERE code = ?');
        $q->execute([$code]);
        return $q->fetch() ?: null;
    }

    public function load(string $code): ?array
    {
        $q = $this->pdo->prepare('SELECT state, rev FROM rooms WHERE code = ?');
        $q->execute([$code]);
        $row = $q->fetch();
        if (!$row) {
            return null;
        }
        $s = json_decode($row['state'], true);
        $s['rev'] = (int) $row['rev'];
        return $s;
    }

    /** Меняет комнату под блокировкой записи. $fn получает состояние по ссылке и возвращает false, если менять нечего. */
    public function change(string $code, callable $fn): ?array
    {
        $this->pdo->exec('BEGIN IMMEDIATE');
        try {
            $s = $this->load($code);
            if ($s !== null && $fn($s) !== false) {
                $s['rev']++;
                $q = $this->pdo->prepare('UPDATE rooms SET state = ?, rev = ?, deadline = ?, updated = ? WHERE code = ?');
                $q->execute([json_encode($s, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), $s['rev'], $s['deadline'], time(), $code]);
            }
            $this->pdo->exec('COMMIT');
            return $s;
        } catch (\Throwable $e) {
            $this->pdo->exec('ROLLBACK');
            throw $e;
        }
    }

    public function create(array $s): string
    {
        $this->pdo->exec('BEGIN IMMEDIATE');
        try {
            $this->pdo->prepare('DELETE FROM draws WHERE code IN (SELECT code FROM rooms WHERE updated < ?)')->execute([time() - 86400]);
            $this->pdo->prepare('DELETE FROM rooms WHERE updated < ?')->execute([time() - 86400]);
            if ((int) $this->pdo->query('SELECT COUNT(*) FROM rooms')->fetchColumn() >= 300) {
                throw new Oops('Сегодня открыто слишком много комнат. Попробуйте позже.');
            }
            $has = $this->pdo->prepare('SELECT 1 FROM rooms WHERE code = ?');
            do {
                $code = (string) random_int(1000, 9999);
                $has->execute([$code]);
            } while ($has->fetchColumn());
            $s['code'] = $code;
            $this->pdo->prepare('INSERT INTO rooms (code, state, rev, deadline, updated, created) VALUES (?, ?, 1, 0, ?, ?)')
                ->execute([$code, json_encode($s, JSON_UNESCAPED_UNICODE), time(), time()]);
            $this->pdo->exec('COMMIT');
            return $code;
        } catch (\Throwable $e) {
            $this->pdo->exec('ROLLBACK');
            throw $e;
        }
    }

    public function saveDraw(string $code, string $json): string
    {
        $id = bin2hex(random_bytes(8));
        $this->pdo->prepare('INSERT INTO draws (id, code, data) VALUES (?, ?, ?)')->execute([$id, $code, $json]);
        return $id;
    }

    public function draw(string $id): ?string
    {
        $q = $this->pdo->prepare('SELECT data FROM draws WHERE id = ?');
        $q->execute([$id]);
        return $q->fetchColumn() ?: null;
    }

    /** Свои вопросы для переноса на другой телефон и записки «Тайного Санты»: живут 45 дней по случайному адресу. */
    public function savePack(array $pack): string
    {
        $this->pdo->exec('CREATE TABLE IF NOT EXISTS packs (id TEXT PRIMARY KEY, data TEXT NOT NULL, created INTEGER NOT NULL)');
        $this->pdo->prepare('DELETE FROM packs WHERE created < ?')->execute([time() - 45 * 86400]);
        if ((int) $this->pdo->query('SELECT COUNT(*) FROM packs')->fetchColumn() >= 1000) {
            throw new Oops('Ссылок уже слишком много. Попробуйте позже.');
        }
        $id = bin2hex(random_bytes(8));
        $this->pdo->prepare('INSERT INTO packs (id, data, created) VALUES (?, ?, ?)')->execute([$id, json_encode($pack, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), time()]);
        return $id;
    }

    public function pack(string $id): ?array
    {
        if (!$this->pdo->query("SELECT 1 FROM sqlite_master WHERE name = 'packs'")->fetchColumn()) {
            return null;
        }
        $q = $this->pdo->prepare('SELECT data FROM packs WHERE id = ?');
        $q->execute([$id]);
        $row = $q->fetchColumn();
        return $row ? json_decode($row, true) : null;
    }

    /** Примерный счётчик запросов за день (пишем каждый 25-й), чтобы не упереться в лимиты бесплатного хостинга. */
    public function hits(): int
    {
        $day = gmdate('Y-m-d');
        if (random_int(1, 25) === 1) {
            $this->pdo->prepare('INSERT INTO hits (day, n) VALUES (?, 25) ON CONFLICT(day) DO UPDATE SET n = n + 25')->execute([$day]);
        }
        $q = $this->pdo->prepare('SELECT n FROM hits WHERE day = ?');
        $q->execute([$day]);
        return (int) $q->fetchColumn();
    }
}
