<?php

namespace NY;

/** /api.php: GET — опрос состояния и рисунки, POST (JSON) — действия. */
final class Api
{
    public function __construct(private Store $db)
    {
    }

    public function run(): void
    {
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        try {
            if ($_SERVER['REQUEST_METHOD'] === 'POST') {
                $raw = file_get_contents('php://input', false, null, 0, 200000);
                $d = json_decode($raw ?: '', true);
                $out = $this->post(is_array($d) ? $d : []);
            } elseif (isset($_GET['draw'])) {
                $pic = $this->db->draw((string) $_GET['draw']);
                header('Cache-Control: private, max-age=86400');
                echo $pic ?? '[]';
                return;
            } elseif (isset($_GET['pack'])) {
                $out = ['pack' => $this->db->pack(self::str($_GET, 'pack')) ?? []];
            } else {
                $out = $this->poll();
            }
        } catch (Oops $e) {
            $out = ['error' => $e->getMessage()];
        } catch (\Throwable $e) {
            error_log((string) $e);
            http_response_code(500);
            $out = ['error' => 'Что-то сломалось. Попробуйте ещё раз.'];
        }
        echo json_encode($out, JSON_UNESCAPED_UNICODE);
    }

    private static function str(array $d, string $k): string
    {
        return is_string($d[$k] ?? null) ? $d[$k] : '';
    }

    /** Чем больше запросов за день, тем реже просим опрашивать. */
    private function slow(): float
    {
        $n = $this->db->hits();
        return $n > 38000 ? 2.5 : ($n > 25000 ? 1.5 : 1);
    }

    private function poll(): array
    {
        $code = self::str($_GET, 'code');
        $head = $this->db->head($code);
        if (!$head) {
            return ['nocode' => true];
        }
        $slow = $this->slow();
        if ((int) $head['rev'] === (int) ($_GET['rev'] ?? 0) && !Room::due((int) $head['deadline'])) {
            return ['same' => true, 'now' => Room::now(), 'slow' => $slow];
        }
        $s = Room::due((int) $head['deadline'])
            ? $this->db->change($code, fn (array &$s) => Room::tick($s))
            : $this->db->load($code);
        return $this->view($s, self::str($_GET, 't')) + ['slow' => $slow];
    }

    private function view(array $s, string $token): array
    {
        $id = Room::pid($s, $token);
        return Room::view($s, $id) + ['kicked' => $token !== '' && $id === null];
    }

    private function post(array $d): array
    {
        $a = self::str($d, 'a');
        $code = self::str($d, 'code');
        $token = self::str($d, 't');

        if ($a === 'pack') {
            return ['id' => $this->db->savePack(Games\Own::pack($d['pack'] ?? null, 1))];
        }
        if ($a === 'gifts') {
            $note = Room::text($d['note'] ?? '', 140);
            $links = [];
            foreach (Gifts::draw($d['names'] ?? null, $d['apart'] ?? null) as $who => $to) {
                $links[] = ['who' => (string) $who, 'id' => $this->db->savePack(['who' => (string) $who, 'to' => $to, 'note' => $note])];
            }
            // Порядок жеребьёвки выдал бы, кто кому дарит.
            usort($links, fn ($x, $y) => strcmp($x['who'], $y['who']));
            return ['links' => $links];
        }
        if ($a === 'create') {
            $s = Room::fresh(!empty($d['big']) && empty($d['tv']));
            $id = null;
            if (empty($d['tv'])) {
                $id = Room::join($s, self::str($d, 'name'), (int) ($d['toy'] ?? 0));
                $token = $s['players'][$id]['token'];
            }
            $code = $this->db->create($s);
            return ['token' => $token] + $this->view($this->db->load($code), $token);
        }

        $err = null;
        $s = $this->db->change($code, function (array &$s) use ($a, $d, &$token, $code) {
            if ($a === 'join') {
                if ($id = Room::pid($s, $token)) {
                    return false;
                }
                $id = Room::join($s, self::str($d, 'name'), (int) ($d['toy'] ?? 0));
                $token = $s['players'][$id]['token'];
                return true;
            }
            $id = Room::pid($s, $token);
            if ($id === null) {
                throw new Oops('Вы не в этой комнате. Зайдите заново по коду.');
            }
            if ($a === 'act') {
                if ($s['stage'] !== 'game' || ($d['seq'] ?? 0) !== $s['g']['seq']) {
                    return false; // ответ опоздал: фаза уже сменилась, просто вернём свежее состояние
                }
                if ($s['paused']) {
                    throw new Oops('Игра на паузе.');
                }
                $x = is_array($d['d'] ?? null) ? $d['d'] : [];
                $x['pic'] = isset($x['pic']) ? $this->pic($code, $x['pic']) : null;
                Room::game($s)->act($id, $x);
                $s['idle'] = 0;
                return true;
            }
            if ($a === 'leave') {
                Room::leave($s, $id);
                return true;
            }
            if ($a === 'host') {
                Room::claim($s, $id);
                return true;
            }
            if ($s['host'] !== $id) {
                throw new Oops('Это может сделать только ведущий.');
            }
            switch ($a) {
                case 'start':
                    if ($s['stage'] === 'game') {
                        return false;
                    }
                    Room::start($s, self::str($d, 'game'), $d['pack'] ?? null, $d['opt'] ?? null);
                    return true;
                case 'next':
                    if ($s['stage'] !== 'game' || ($d['seq'] ?? 0) !== $s['g']['seq']) {
                        return false; // двойное нажатие не должно проскакивать две фазы
                    }
                    Room::game($s)->advance();
                    return true;
                case 'teams':
                    Room::teams($s, (int) ($d['n'] ?? 0));
                    return true;
                case 'pause':
                    Room::pause($s);
                    return true;
                case 'lobby':
                    Room::lobby($s);
                    return true;
                case 'evening':
                    if ($s['stage'] === 'game') {
                        return false;
                    }
                    Room::evening($s);
                    return true;
                case 'pace':
                    $s['pace'] = ($d['pace'] ?? 1) > 1 ? 1.6 : 1;
                    return true;
                case 'kick':
                    Room::leave($s, self::str($d, 'p'));
                    return true;
            }
            throw new Oops('Неизвестная команда.');
        });
        if ($s === null) {
            return ['nocode' => true, 'error' => 'Комнаты с таким кодом нет. Проверьте цифры.'];
        }
        return ($a === 'join' ? ['token' => $token] : []) + $this->view($s, $token);
    }

    /** Рисунок: список линий [цвет, толщина, x, y, x, y…], координаты 0–1000. Чистим и храним отдельно от комнаты. */
    private function pic(string $code, mixed $lines): ?string
    {
        if (!is_array($lines)) {
            return null;
        }
        $out = [];
        $n = 0;
        foreach (array_slice($lines, 0, 600) as $l) {
            if (!is_array($l) || count($l) < 4) {
                continue;
            }
            $l = array_map(fn ($v) => max(0, min(1000, (int) (is_numeric($v) ? $v : 0))), array_values($l));
            $n += count($l);
            if ($n > 24000) {
                break;
            }
            $out[] = $l;
        }
        return $out ? $this->db->saveDraw($code, json_encode($out)) : null;
    }
}
