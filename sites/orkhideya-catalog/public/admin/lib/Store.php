<?php

/** Всё, что магазин меняет в админке: storage/content.json. Перед каждым изменением прежнее состояние уходит в storage/history. */
final class Store
{
    const KEEP = 40;
    private string $dir;

    public function __construct(private string $root)
    {
        $this->dir = $root . '/admin/storage';
    }

    /** Исходные данные сайта из репозитория. */
    public function defaults(): array
    {
        $shop = self::json("$this->root/data/shop.json") ?? [];

        return ['items' => self::json("$this->root/data/catalog.json")['items'] ?? [], 'trash' => [], 'contacts' => $shop['contacts'] ?? [], 'about' => $shop['about'] ?? ['ru' => '', 'kz' => ''], 'photos' => $shop['photos'] ?? [], 'demo' => $shop['demo'] ?? false,
            'ideas' => $shop['ideas'] ?? [], 'start' => ['flowers' => [['type' => 'rose', 'color' => 'pink', 'count' => 5], ['type' => 'peony', 'color' => 'white', 'count' => 3], ['type' => 'orchid', 'color' => 'magenta', 'count' => 1]], 'greens' => ['eucalyptus'], 'wrap' => 'kraft'],
            'builder' => ['off' => [], 'price' => []], 'texts' => [], 'hide' => []];
    }

    public function read(): array
    {
        // Хостинг изредка портит файлы: берём вторую копию, затем последнюю из истории и только потом исходные данные
        foreach (['content', 'content.bak'] as $name) {
            $d = self::json("$this->dir/$name.json");
            if (isset($d['items'])) {
                return $d + $this->defaults(); // в старых сохранениях новых разделов ещё нет
            }
        }
        foreach ($this->history() as $h) {
            return $h['data'] + $this->defaults();
        }

        return $this->defaults();
    }

    /** Выполняет $job, пока другие запросы ждут. */
    public function locked(callable $job): mixed
    {
        $lock = fopen("$this->dir/lock", 'c');
        if (!$lock || !flock($lock, LOCK_EX)) {
            throw new RuntimeException('Не получилось сохранить: сервер занят. Подождите минуту и нажмите «Сохранить» ещё раз.');
        }
        try {
            return $job();
        } finally {
            flock($lock, LOCK_UN);
        }
    }

    /** $change получает данные по ссылке. $label — что произошло, для списка изменений. $quick — правка из списка: подряд идущие складываются в одну запись. */
    public function update(string $label, callable $change, bool $quick = false): void
    {
        $this->locked(function () use ($label, $change, $quick) {
            $data = $this->read();
            $before = $data;
            $change($data);
            if ($data == $before && isset(self::json("$this->dir/content.json")['items'])) {
                return;
            }
            @mkdir("$this->dir/history");
            $last = $this->historyFiles()[0] ?? '';
            $prev = $quick && $last ? self::json($last) : null;
            if (!empty($prev['quick']) && $prev['time'] > time() - 900) {
                self::put($last, self::encode(['label' => 'Изменены цены и наличие'] + $prev));
            } else {
                self::put("$this->dir/history/" . sprintf('%.4F', microtime(true)) . '.json', self::encode(['label' => $label, 'time' => time(), 'quick' => $quick, 'data' => $before]));
            }
            self::put("$this->dir/content.json", self::encode($data));
            self::put("$this->dir/content.bak.json", self::encode($data));
            foreach (array_slice($this->historyFiles(), self::KEEP) as $old) {
                @unlink($old);
            }
        });
    }

    /** @return array<string, array{label:string,time:int,data:array}> сначала новые */
    public function history(): array
    {
        $out = [];
        foreach ($this->historyFiles() as $f) {
            $h = self::json($f);
            if (isset($h['data']['items'])) {
                $out[basename($f, '.json')] = $h;
            }
        }

        return $out;
    }

    private function historyFiles(): array
    {
        $f = glob("$this->dir/history/*.json") ?: [];
        rsort($f, SORT_NATURAL);

        return $f;
    }

    /** То, что читает сайт: пустой казахский текст заменяется русским. */
    public function publicData(): array
    {
        $d = $this->read();
        $fill = fn ($t) => is_array($t) ? ['ru' => $t['ru'] ?? '', 'kz' => ($t['kz'] ?? '') !== '' ? $t['kz'] : ($t['ru'] ?? '')] : $t;
        foreach ($d['items'] as &$i) {
            $i['name'] = $fill($i['name']);
            isset($i['desc']) && $i['desc'] = $fill($i['desc']);
        }
        unset($i);
        foreach (['address', 'hours', 'delivery', 'payment'] as $k) {
            isset($d['contacts'][$k]) && $d['contacts'][$k] = $fill($d['contacts'][$k]);
        }
        foreach ($d['photos'] as &$p) {
            $p['alt'] = $fill($p['alt'] ?? '');
        }
        unset($p);
        foreach ($d['ideas'] as &$x) {
            $x['name'] = $fill($x['name']);
        }
        unset($x);
        $shop = self::json("$this->root/data/shop.json") ?? [];

        return ['shop' => ['ideas' => $d['ideas'], 'start' => $d['start'], 'builder' => $d['builder'], 'texts' => (object) array_map($fill, $d['texts']), 'hide' => $d['hide'], 'contacts' => $d['contacts'], 'about' => $fill($d['about']), 'photos' => $d['photos'], 'demo' => $d['demo'] ?? $shop['demo'] ?? false] + $shop, 'catalog' => ['items' => $d['items']] + (self::json("$this->root/data/catalog.json") ?? [])];
    }

    /** Служебные данные (пароль, попытки входа) — .php с выходом в первой строке, чтобы их нельзя было прочитать из браузера. */
    public function secret(string $name): array
    {
        $found = false;
        foreach ([$name, "$name.bak"] as $n) {
            if (is_file("$this->dir/$n.php")) {
                $found = true;
                $d = json_decode(substr((string) file_get_contents("$this->dir/$n.php"), strlen('<?php exit; ?>')), true);
                if (is_array($d)) {
                    return $d;
                }
            }
        }
        // Файлы есть, но не читаются: начальный пароль в этом случае возвращать нельзя
        if ($found) {
            throw new RuntimeException('Сервер не смог прочитать настройки входа. Попробуйте через несколько минут. Если не поможет, напишите разработчику сайта.');
        }

        return [];
    }

    public function putSecret(string $name, array $value): void
    {
        foreach ([$name, "$name.bak"] as $n) {
            self::put("$this->dir/$n.php", '<?php exit; ?>' . json_encode($value));
        }
    }

    public static function encode(array $d): string
    {
        return json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR);
    }

    /** Запись через временный файл с проверкой размера: оборванная запись не испортит рабочий файл. */
    public static function put(string $file, string $body): void
    {
        $tmp = $file . '.tmp';
        for ($i = 0; $i < 3; $i++) {
            if (@file_put_contents($tmp, $body) === strlen($body) && @file_get_contents($tmp) === $body && @rename($tmp, $file)) {
                return;
            }
            usleep(200000);
        }
        @unlink($tmp);
        throw new RuntimeException('Не получилось сохранить на сервере. Попробуйте ещё раз через минуту. Прежние данные не пропали.');
    }

    private static function json(string $f): ?array
    {
        $d = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;

        return is_array($d) ? $d : null;
    }
}
