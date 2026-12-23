<?php

// Админка «Орхидеи»: букеты, контакты, о магазине, помощь, настройки. Без базы и библиотек, данные — lib/Store.php.
ini_set('display_errors', '0');
require __DIR__ . '/lib/Dict.php';
require __DIR__ . '/lib/Site.php';
require __DIR__ . '/lib/Store.php';
require __DIR__ . '/lib/Auth.php';
date_default_timezone_set('Asia/Almaty');
mb_internal_encoding('UTF-8');
header('Cache-Control: no-store');
$nonce = bin2hex(random_bytes(12));
header("Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-$nonce'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'");

const ROOT = __DIR__ . '/..';
const V = 2; // версия admin.css и admin.js
set_exception_handler(function (Throwable $e) {
    error_log((string) $e);
    http_response_code(503);
    echo '<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:18px/1.5 system-ui;margin:30px 20px">' . h($e instanceof RuntimeException ? $e->getMessage() : 'Что-то пошло не так. Обновите страницу через минуту.') . '</p>';
});
$store = new Store(ROOT);
$auth = new Auth($store);
$page = is_string($_GET['p'] ?? null) ? $_GET['p'] : 'items';
$error = '';

function h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES); }
function txt(string $k, int $max = 200): string { $v = $_POST[$k] ?? ''; return is_string($v) ? mb_substr(trim(str_replace("\r", '', $v)), 0, $max) : ''; }
function picks(string $k, array $dict): array { return array_values(array_intersect(array_map('strval', array_keys($dict)), array_filter((array) ($_POST[$k] ?? []), 'is_string'))); }
function go(string $to): never { header('Location: ./' . $to, true, 303); exit; }
function reply(array $a, int $code = 200): never { http_response_code($code); header('Content-Type: application/json; charset=utf-8'); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
function money(?int $n): string { return $n ? number_format($n, 0, '', ' ') . ' ₸' : 'Цена по запросу'; }
/** Отпечаток букета: по нему видно, что его изменили, пока была открыта форма. */
function rev(array $x): string { return md5(json_encode($x)); }
function byId(array $items, string $id): ?int { foreach ($items as $i => $x) { if ($x['id'] === $id) { return $i; } } return null; }

/** «15 000 ₸» → 15000, пусто → null («Цена по запросу»). */
function price(string $s): ?int
{
    $s = preg_replace('/(тенге|тг\.?|₸|[\s\x{00A0}\x{202F}])/ui', '', $s);
    if ($s === '') {
        return null;
    }
    if (!preg_match('/^\d{1,8}$/', $s) || (int) $s === 0) {
        throw new DomainException('Цену нужно написать цифрами, например 15000. Если цены нет, оставьте поле пустым.');
    }

    return (int) $s;
}

function phone(string $s, string $what): string
{
    $d = preg_replace('/^8(?=\d{10}$)/', '7', preg_replace('/\D/', '', $s));
    if (strlen($d) === 10) {
        $d = '7' . $d;
    }
    if (!preg_match('/^7\d{10}$/', $d)) {
        throw new DomainException("$what: проверьте номер. Нужно 11 цифр, например +7 700 123 45 67.");
    }

    return preg_replace('/^7(\d{3})(\d{3})(\d\d)(\d\d)$/', '+7 $1 $2 $3 $4', $d);
}

/** Только фотографии, которые действительно лежат на сайте. */
function photoList(): array
{
    $ok = fn ($p) => is_string($p) && preg_match('~^(img/(photos/)?[a-z0-9-]+\.webp|uploads/[a-f0-9]+\.(webp|jpg))$~', $p) && is_file(ROOT . '/' . $p);

    return array_slice(array_values(array_unique(array_filter((array) ($_POST['photos'] ?? []), $ok))), 0, 12);
}

function slug(string $s, array $taken): string
{
    $map = ['а' => 'a', 'б' => 'b', 'в' => 'v', 'г' => 'g', 'д' => 'd', 'е' => 'e', 'ё' => 'e', 'ж' => 'zh', 'з' => 'z', 'и' => 'i', 'й' => 'j', 'к' => 'k', 'л' => 'l', 'м' => 'm', 'н' => 'n', 'о' => 'o', 'п' => 'p', 'р' => 'r', 'с' => 's', 'т' => 't', 'у' => 'u', 'ф' => 'f', 'х' => 'h', 'ц' => 'c', 'ч' => 'ch', 'ш' => 'sh', 'щ' => 'sch', 'ъ' => '', 'ы' => 'y', 'ь' => '', 'э' => 'e', 'ю' => 'yu', 'я' => 'ya'];
    $base = trim(substr(trim(preg_replace('/[^a-z0-9]+/', '-', strtr(mb_strtolower($s), $map)), '-'), 0, 40), '-') ?: 'tovar';
    for ($id = $base, $n = 2; in_array($id, $taken, true); $n++) {
        $id = "$base-$n";
    }

    return $id;
}

/** Принимает фото, поворачивает по EXIF, ужимает и сохраняет в uploads. Возвращает путь. */
function upload(): string
{
    $f = $_FILES['photo'] ?? null;
    if (!$f || is_array($f['error']) || $f['error'] !== UPLOAD_ERR_OK) {
        throw new DomainException('Фото не загрузилось. Проверьте интернет и попробуйте ещё раз.');
    }
    $size = @getimagesize($f['tmp_name']);
    if (!$size || !in_array($size[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) {
        throw new DomainException('Это не похоже на фотографию. Подойдут JPG, PNG и WebP.');
    }
    if ($size[0] * $size[1] > 25e6) {
        throw new DomainException('Фото слишком большое. Сделайте его снимок экрана и загрузите снимок.');
    }
    $im = @imagecreatefromstring((string) file_get_contents($f['tmp_name']));
    if (!$im) {
        throw new DomainException('Фото повреждено. Выберите другое.');
    }
    $turn = $size[2] === IMAGETYPE_JPEG && function_exists('exif_read_data') ? ([3 => 180, 6 => -90, 8 => 90][@exif_read_data($f['tmp_name'])['Orientation'] ?? 0] ?? 0) : 0;
    if ($turn) {
        $im = imagerotate($im, $turn, 0);
    }
    [$w, $hh] = [imagesx($im), imagesy($im)];
    $k = min(1, 1400 / max($w, $hh));
    $out = imagecreatetruecolor(max(1, (int) round($w * $k)), max(1, (int) round($hh * $k)));
    imagefill($out, 0, 0, imagecolorallocate($out, 255, 255, 255));
    imagecopyresampled($out, $im, 0, 0, 0, 0, imagesx($out), imagesy($out), $w, $hh);
    $webp = function_exists('imagewebp');
    ob_start();
    $webp ? imagewebp($out, null, 82) : imagejpeg($out, null, 84);
    $body = (string) ob_get_clean();
    if (strlen($body) < 100) {
        throw new RuntimeException('Сервер не смог обработать фото. Попробуйте другое.');
    }
    $path = 'uploads/' . bin2hex(random_bytes(8)) . ($webp ? '.webp' : '.jpg');
    Store::put(ROOT . '/' . $path, $body);

    return $path;
}

/* ---------- действия ---------- */
$in = $auth->check();
$post = $_SERVER['REQUEST_METHOD'] === 'POST';
$act = $post && is_string($_POST['a'] ?? null) ? $_POST['a'] : '';
$ajax = $act === 'price' || $act === 'stock' || $act === 'upload';

if ($post && !$in) {
    if ($ajax) {
        reply(['error' => 'Вы вышли из админки. Обновите страницу и войдите снова.'], 401);
    }
    if ($act === 'login') {
        try {
            $error = $auth->login(is_string($_POST['password'] ?? null) ? $_POST['password'] : '');
        } catch (RuntimeException $e) {
            $error = $e->getMessage();
        }
        $resume = txt('resume');
        if ($error === '' && in_array($resume, ['item', 'idea', 'builder', 'texts', 'contacts', 'about'], true)) {
            // Вход закончился посреди заполнения формы: возвращаем её с тем, что уже введено
            [$in, $act, $_POST['a']] = [true, $resume, $resume];
            $error = 'Вы снова вошли. Всё, что вы заполнили, на месте. Проверьте и нажмите кнопку сохранения.';
        } elseif ($error === '') {
            go('');
        }
    } elseif (in_array($act, ['item', 'idea', 'builder', 'texts', 'contacts', 'about'], true) && ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'same-origin') {
        $_POST['resume'] = $act;
        $error = 'Время входа закончилось. Введите пароль, и всё, что вы заполнили, вернётся.';
    }
} elseif ($post && !$act) {
    // Сервер отбрасывает всё, если файл больше его предела
    reply(['error' => 'Файл слишком большой. Выберите фото поменьше.'], 413);
} elseif ($post) {
    try {
        if (!hash_equals($auth->csrf(), txt('t'))) {
            throw new DomainException('Страница была открыта слишком долго. Обновите её и повторите.');
        }
        switch ($act) {
            case 'upload':
                reply(['path' => upload()]);
            case 'price':
            case 'stock':
                $id = txt('id');
                $value = $act === 'price' ? price(txt('value')) : txt('value') === '1';
                $i = byId($store->read()['items'], $id);
                if ($i === null) {
                    throw new DomainException('Этого букета уже нет. Обновите страницу.');
                }
                $name = $store->read()['items'][$i]['name']['ru'];
                $store->update($act === 'price' ? "Цена «{$name}»: " . money($value) : "«{$name}»: " . ($value ? 'в наличии' : 'нет в наличии'), function (&$d) use ($id, $act, $value) {
                    $i = byId($d['items'], $id);
                    $i !== null && $d['items'][$i][$act === 'price' ? 'price' : 'available'] = $value;
                }, true);
                reply(['ok' => true, 'text' => $act === 'price' ? ($value ? number_format($value, 0, '', ' ') : '') : '']);
            case 'item':
                $id = txt('id');
                $new = [
                    'name' => ['ru' => txt('name_ru', 80), 'kz' => txt('name_kz', 80)], 'desc' => ['ru' => txt('desc_ru', 600), 'kz' => txt('desc_kz', 600)],
                    'price' => price(txt('price')), 'available' => isset($_POST['available']), 'cats' => picks('cats', Dict::CATS), 'occasions' => picks('occasions', Dict::OCCASIONS),
                    'color' => isset(Dict::COLORS[txt('color')]) ? txt('color') : '', 'flowers' => picks('flowers', Dict::FLOWERS), 'pack' => txt('pack'), 'photos' => photoList(),
                ];
                if ($new['name']['ru'] === '') {
                    throw new DomainException('Напишите название букета на русском.');
                }
                if (!$new['photos']) {
                    throw new DomainException('Добавьте хотя бы одно фото. Без фото букет не выглядит в каталоге.');
                }
                if (!$new['cats']) {
                    throw new DomainException('Отметьте хотя бы один раздел каталога, чтобы букет можно было найти.');
                }
                if (isset($_POST['keep3d'])) {
                    $new['spec'] = Site::spec(txt('spec', 2000)) ?? throw new DomainException('Похожий букет в 3D пустой. Добавьте в него цветы или снимите галочку.');
                }
                $place = max(1, (int) txt('place'));
                $moved = $place !== (int) txt('place_was');
                $once = txt('once', 32);
                $saved = $id;
                $store->update(($id === '' ? 'Добавлен' : 'Изменён') . " «{$new['name']['ru']}»", function (&$d) use ($id, $new, $place, $moved, $once, &$saved) {
                    if ($id === '') {
                        // двойное нажатие «Добавить»: второй такой же букет не создаём
                        $twin = byId($d['items'], $d['once'][$once] ?? '');
                        if ($twin !== null && $d['items'][$twin]['name'] == $new['name']) {
                            $saved = $d['items'][$twin]['id'];

                            return;
                        }
                        $saved = slug($new['name']['ru'], array_column([...$d['items'], ...$d['trash']], 'id'));
                        $x = ['id' => $saved];
                        $d['once'] = array_slice(($d['once'] ?? []) + [$once => $saved], -10, null, true);
                    } else {
                        $i = byId($d['items'], $id);
                        if ($i === null) {
                            throw new DomainException('Этот букет удалили в другом окне. Ваши правки на месте: нажмите «Добавить в каталог», чтобы создать его заново.');
                        }
                        $now = $d['items'][$i];
                        if (rev($now) !== txt('rev')) {
                            throw new DomainException('Пока вы заполняли форму, этот букет изменили в другом окне. Сейчас на сайте: ' . money($now['price']) . ', ' . ($now['available'] ? 'в наличии' : 'нет в наличии') . '. Проверьте форму и сохраните ещё раз.');
                        }
                        if (!$moved) {
                            $place = $i + 1;
                        }
                        [$x] = array_splice($d['items'], $i, 1);
                    }
                    unset($x['spec']);
                    if ($new['pack'] !== ($x['pack'] ?? '') && !isset(Dict::PACKS[$new['pack']])) {
                        $new['pack'] = '';
                    }
                    array_splice($d['items'], $place - 1, 0, [array_merge($x, $new)]);
                });
                go('?p=items&ok=' . ($id === '' ? 'added' : 'item') . '&id=' . rawurlencode($saved));
            case 'delete':
                $id = txt('id');
                $i = byId($store->read()['items'], $id);
                $i !== null && $store->update('Удалён «' . $store->read()['items'][$i]['name']['ru'] . '»', function (&$d) use ($id) {
                    $i = byId($d['items'], $id);
                    if ($i !== null) {
                        [$x] = array_splice($d['items'], $i, 1);
                        $d['trash'] = array_slice([$x, ...$d['trash']], 0, 50);
                    }
                });
                go('?p=items&ok=deleted#trash');
            case 'restore':
                $id = txt('id');
                $store->update('Возвращён удалённый букет', function (&$d) use ($id) {
                    $i = byId($d['trash'], $id);
                    if ($i !== null) {
                        [$x] = array_splice($d['trash'], $i, 1);
                        array_unshift($d['items'], $x);
                    }
                });
                go('?p=items&ok=restored&id=' . rawurlencode($id));
            case 'contacts':
                $c = ['whatsapp' => phone(txt('whatsapp'), 'WhatsApp'), 'phone' => phone(txt('phone'), 'Телефон')];
                $insta = preg_replace('~^(https?://)?(www\.)?instagram\.com/|^@|[/?].*$~i', '', txt('instagram'));
                if (!preg_match('/^[\w.]{0,30}$/', $insta)) {
                    throw new DomainException('Instagram: напишите только имя страницы, например orkhideia_taraz.');
                }
                $gis = txt('gis', 500);
                if (!preg_match('~^https://(www\.)?2gis\.kz/\S+$|^https://go\.2gis\.com/\S+$~', $gis)) {
                    throw new DomainException('2ГИС: вставьте ссылку целиком, она начинается с https://2gis.kz/');
                }
                $c += ['instagram' => $insta, 'gis' => $gis];
                foreach (['address', 'hours', 'delivery', 'payment'] as $k) {
                    $c[$k] = ['ru' => txt("{$k}_ru", 300), 'kz' => txt("{$k}_kz", 300)];
                }
                $demo = !isset($_POST['sure']);
                $store->update('Изменены контакты', function (&$d) use ($c, $demo) { $d['demo'] = $demo; $d['contacts'] = array_merge($d['contacts'], $c); });
                go('?p=contacts&ok=saved');
            case 'builder':
                // в форме отмечено то, что есть; храним то, чего нет, чтобы новые цветы появлялись сами
                $all = [];
                foreach (Site::FLOWERS as $k => [, $colors]) {
                    foreach ($colors as $c => $_) {
                        $all["$k.$c"] = 1;
                    }
                }
                $has = ['flowers' => picks('flowers', $all), 'greens' => picks('greens', Site::GREENS), 'wraps' => picks('wraps', Site::WRAPS)];
                if (!$has['flowers']) {
                    throw new DomainException('Оставьте хотя бы один цветок. Если конструктор не нужен совсем, скройте его в разделе «Блоки и тексты».');
                }
                if (!$has['wraps']) {
                    throw new DomainException('Оставьте хотя бы один вид упаковки, например «Без упаковки».');
                }
                $b = ['off' => ['flowers' => array_values(array_diff(array_keys($all), $has['flowers'])), 'greens' => array_values(array_diff(array_keys(Site::GREENS), $has['greens'])), 'wraps' => array_values(array_diff(array_keys(Site::WRAPS), $has['wraps']))], 'price' => []];
                foreach (['flowers' => Site::FLOWERS, 'greens' => Site::GREENS, 'wraps' => Site::WRAPS] as $kind => $dict) {
                    foreach ($dict as $k => $_) {
                        $p = price(txt("p_{$kind}_$k"));
                        $p && $b['price'][$kind][$k] = $p;
                    }
                }
                $store->update('Изменены цветы и цены в конструкторе 3D', function (&$d) use ($b) { $d['builder'] = $b; });
                go('?p=builder&ok=saved');
            case 'idea':
                $id = txt('id');
                $spec = Site::spec(txt('spec', 2000)) ?? throw new DomainException('Букет пустой. Добавьте в него хотя бы один цветок.');
                if ($id === 'start') {
                    $store->update('Изменён букет, который виден в 3D сразу', function (&$d) use ($spec) { $d['start'] = $spec; });
                    go('?p=builder&ok=saved#ideas');
                }
                $name = ['ru' => txt('name_ru', 60), 'kz' => txt('name_kz', 60)];
                if ($name['ru'] === '') {
                    throw new DomainException('Напишите название примера на русском.');
                }
                $place = max(1, (int) txt('place'));
                $store->update(($id === '' ? 'Добавлен' : 'Изменён') . " пример 3D «{$name['ru']}»", function (&$d) use ($id, $name, $spec, $place) {
                    $i = $id === '' ? null : byId($d['ideas'], $id);
                    $x = ['id' => slug($name['ru'], [...array_column($d['ideas'], 'id'), 'start'])];
                    if ($i !== null) {
                        [$x] = array_splice($d['ideas'], $i, 1);
                    } elseif (array_filter($d['ideas'], fn ($o) => $o['name'] == $name && $o['spec'] == $spec)) {
                        return; // двойное нажатие
                    }
                    array_splice($d['ideas'], $place - 1, 0, [array_merge($x, ['name' => $name, 'spec' => $spec])]);
                });
                go('?p=builder&ok=saved#ideas');
            case 'idea_delete':
                $id = txt('id');
                $store->update('Удалён пример 3D', function (&$d) use ($id) { $d['ideas'] = array_values(array_filter($d['ideas'], fn ($x) => $x['id'] !== $id)); });
                go('?p=builder&ok=gone#ideas');
            case 'texts':
                $base = Site::texts(ROOT);
                $texts = [];
                foreach ($base as $k => $was) {
                    $one = ['ru' => txt("{$k}_ru", 1500), 'kz' => txt("{$k}_kz", 1500)];
                    // стёрли русский текст — вернулся исходный
                    if ($one['ru'] !== '' && $one != $was) {
                        $texts[$k] = $one;
                    }
                }
                $hide = array_values(array_diff(array_keys(Site::BLOCKS), picks('show', Site::BLOCKS)));
                $store->update('Изменены блоки и тексты', function (&$d) use ($texts, $hide) { $d['texts'] = $texts; $d['hide'] = $hide; });
                go('?p=texts&ok=saved');
            case 'about':
                $about = ['ru' => txt('about_ru', 2000), 'kz' => txt('about_kz', 2000)];
                if ($about['ru'] === '') {
                    throw new DomainException('Напишите несколько слов о магазине на русском.');
                }
                $list = photoList();
                $store->update('Изменён раздел «О магазине»', function (&$d) use ($about, $list) {
                    $old = array_column($d['photos'], null, 'src');
                    $d['about'] = $about;
                    $d['photos'] = array_map(fn ($p) => $old[$p] ?? ['src' => $p, 'alt' => ['ru' => 'Магазин «Орхидея»', 'kz' => '«Орхидея» дүкені']], $list);
                });
                go('?p=about&ok=saved');
            case 'password':
                $error = $auth->change(txt('old'), txt('new'), txt('again'));
                if ($error === '') {
                    go('?p=settings&ok=password');
                }
                break;
            case 'undo':
                $back = $store->history()[txt('id')] ?? null;
                if (!$back) {
                    throw new DomainException('Этой копии уже нет. Выберите другую.');
                }
                $store->update('Возвращено состояние на ' . date('d.m.Y H:i', $back['time']), function (&$d) use ($back) { $d = $back['data']; });
                go('?p=settings&ok=undone');
            case 'export':
                $zip = new ZipArchive();
                $tmp = tempnam(ROOT . '/admin/storage', 'zip');
                if ($zip->open($tmp, ZipArchive::OVERWRITE) !== true) {
                    throw new RuntimeException('Не получилось собрать архив. Попробуйте позже.');
                }
                $data = $store->read();
                $zip->addFromString('content.json', Store::encode($data));
                $csv = "\xEF\xBB\xBFНазвание;Цена;Наличие\r\n";
                foreach ($data['items'] as $x) {
                    // апостроф не даёт Excel принять название за формулу
                    $csv .= '"' . str_replace('"', '""', preg_replace('/^(?=[=+\-@])/', "'", $x['name']['ru'])) . '";' . ($x['price'] ?? '') . ';' . ($x['available'] ? 'есть' : 'нет') . "\r\n";
                }
                $zip->addFromString('bukety.csv', $csv);
                $files = array_unique(array_merge(array_column($data['photos'], 'src'), ...array_column($data['items'], 'photos')));
                foreach ($files as $f) {
                    is_file(ROOT . "/$f") && $zip->addFile(ROOT . "/$f", $f);
                }
                $zip->close();
                header('Content-Type: application/zip');
                header('Content-Length: ' . filesize($tmp));
                header('Content-Disposition: attachment; filename="orkhideya-' . date('Y-m-d') . '.zip"');
                readfile($tmp);
                unlink($tmp);
                exit;
            case 'logout':
                $auth->logout();
                go('');
        }
    } catch (DomainException|RuntimeException $e) {
        $error = $e->getMessage();
        if ($ajax) {
            reply(['error' => $error], 422);
        }
    }
}

/* ---------- части страниц ---------- */
$d = $in ? $store->read() : [];
$token = $in ? $auth->csrf() : '';
$hidden = fn (string $a, string $id = '') => '<input type="hidden" name="a" value="' . $a . '"><input type="hidden" name="t" value="' . $token . '">' . ($id !== '' ? '<input type="hidden" name="id" value="' . h($id) . '">' : '');
// после ошибки в форме остаётся то, что человек уже ввёл
$bad = $error !== '' && in_array($act, ['item', 'idea', 'builder', 'texts', 'contacts', 'about', 'password'], true);
$val = fn (string $k, $was) => $bad && isset($_POST[$k]) && is_string($_POST[$k]) ? $_POST[$k] : ($was ?? '');

function field(string $name, string $label, string $value, string $hint = '', string $attr = '', int|bool $area = false): void
{
    echo '<div class="f"><label for="' . $name . '">' . $label . '</label>' . ($hint ? '<p class="hint" id="' . $name . '-h">' . $hint . '</p>' : '');
    $a = 'id="' . $name . '" name="' . $name . '" ' . ($hint ? 'aria-describedby="' . $name . '-h" ' : '') . $attr;
    echo $area ? '<textarea rows="' . ($area === true ? 4 : $area) . "\" $a>" . h($value) . '</textarea>' : "<input $a value=\"" . h($value) . '">';
    echo '</div>';
}
function checks(string $name, array $dict, array $on): void
{
    echo '<div class="chips">';
    foreach ($dict as $k => $v) {
        echo '<label><input type="checkbox" name="' . $name . '[]" value="' . $k . '"' . (in_array((string) $k, $on, true) ? ' checked' : '') . '><span>' . h($v) . '</span></label>';
    }
    echo '</div>';
}
function photos(array $list, string $hint): void
{
    echo '<div class="f" data-photos><h2>Фото</h2><p class="hint">' . $hint . '</p><ul class="pics">';
    foreach ($list as $p) {
        echo '<li><img src="../' . h($p) . '" alt=""><input type="hidden" name="photos[]" value="' . h($p) . '"></li>';
    }
    echo '</ul><label class="btn ghost pick"><input type="file" accept="image/jpeg,image/png,image/webp" multiple>Добавить фото</label><p class="state" role="status"></p></div>';
}
function kz(callable $inner, bool $filled): void
{
    echo '<details class="kz"' . ($filled ? ' open' : '') . '><summary>На казахском (необязательно)</summary><p class="hint">Если оставить пустым, на казахской версии сайта покажется русский текст.</p>';
    $inner();
    echo '</details>';
}

/** Редактор букета: строки «цветок, цвет, количество», зелень, упаковка и 3D-просмотр. Данные уходят одним полем spec. */
function bouquet(string $code): void
{
    $data = ['flowers' => [], 'greens' => Site::GREENS, 'wraps' => array_map(fn ($w) => $w[0], Site::WRAPS), 'most' => Site::MOST];
    foreach (Site::FLOWERS as $k => [$name, $colors]) {
        foreach ($colors as $c => [$cn]) {
            $data['flowers'][] = ["$k.$c", "$name $cn"];
        }
    }
    // версия scenes.js та же, что на сайте
    preg_match('~scenes\.js\?v=\d+~', (string) file_get_contents(ROOT . '/assets/app.js'), $m);
    echo '<div class="b3d" data-bouquet="' . h(json_encode($data, JSON_UNESCAPED_UNICODE)) . '" data-scenes="../assets/' . h($m[0] ?? 'scenes.js') . '"><input type="hidden" name="spec" value="' . h($code) . '"><div class="view3d"><canvas role="img" aria-label="Букет в 3D"></canvas><p class="hint">Крутите букет пальцем или мышью</p></div><div class="parts"></div></div>';
}

$titles = ['items' => 'Букеты', 'builder' => '3D-букеты', 'texts' => 'Блоки и тексты', 'idea' => 'Пример', 'item' => 'Букет', 'contacts' => 'Контакты', 'about' => 'О магазине', 'help' => 'Инструкция', 'settings' => 'Настройки'];
if (!isset($titles[$page])) {
    $page = 'items';
}
$item = null;
if ($in && $page === 'item') {
    $id = is_string($_GET['id'] ?? null) ? $_GET['id'] : '';
    $at = $id === '' ? null : byId($d['items'], $id);
    if ($id !== '' && $at === null && !$bad) {
        go('?p=items');
    }
    $item = $at === null ? null : $d['items'][$at];
    $titles['item'] = $item ? $item['name']['ru'] : 'Новый букет';
}
$idea = null;
if ($in && $page === 'idea') {
    $id = is_string($_GET['id'] ?? null) ? $_GET['id'] : '';
    $at = $id === '' ? null : byId($d['ideas'], $id);
    $idea = $id === 'start' ? ['id' => 'start', 'name' => ['ru' => 'Букет, который виден сразу', 'kz' => ''], 'spec' => $d['start']] : ($at === null ? null : $d['ideas'][$at]);
    if ($id !== '' && !$idea && !$bad) {
        go('?p=builder');
    }
    $titles['idea'] = $idea ? $idea['name']['ru'] : 'Новый пример';
}
$okId = is_string($_GET['id'] ?? null) ? $_GET['id'] : '';
$ok = ['saved' => 'Сохранено. На сайте уже новые данные.', 'item' => 'Букет сохранён. На сайте уже новые данные.', 'added' => 'Букет добавлен в каталог.', 'deleted' => 'Букет удалён с сайта. Вернуть его можно внизу этой страницы.', 'restored' => 'Букет вернулся в каталог, он первый в списке.', 'gone' => 'Пример удалён. Вернуть его можно в «Настройках», в списке изменений.', 'password' => 'Пароль сменён. На других устройствах нужно войти заново с новым паролем.', 'undone' => 'Готово. Сайт выглядит как раньше.'][is_string($_GET['ok'] ?? null) ? $_GET['ok'] : ''] ?? '';
$site = '../';
?>
<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title><?= h($in ? $titles[$page] : 'Вход') ?>. Админка «Орхидея»</title>
<link rel="icon" href="../img/favicon.png?v=3">
<link rel="stylesheet" href="admin.css?v=<?= V ?>">
<script src="admin.js?v=<?= V ?>" defer></script>
<?php if ($in && ($page === 'item' || $page === 'idea')): ?><script type="importmap" nonce="<?= $nonce ?>">{"imports":{"three":"../vendor/three/three.module.min.js","three/addons/":"../vendor/three/addons/"}}</script>
<script type="module" src="bouquet.js?v=<?= V ?>"></script><?php endif ?>
</head>
<body data-t="<?= $token ?>">
<?php if (!$in): ?>
<main class="login">
  <img src="../img/logo.svg?v=3" alt="Орхидея" width="180" height="92">
  <h1>Вход для магазина</h1>
  <p>Здесь меняют букеты, цены и контакты на сайте.</p>
  <?php if ($error): ?><p class="msg bad" role="alert"><?= h($error) ?></p><?php endif ?>
  <form method="post"<?= isset($_POST['resume']) ? '' : ' action="./"' ?>>
    <input type="hidden" name="a" value="login">
    <?php if (isset($_POST['resume'])): foreach ($_POST as $k => $v): if (!in_array($k, ['a', 't', 'password', 'username'], true)): foreach ((array) $v as $one): if (is_string($one)): ?><input type="hidden" name="<?= h($k) . (is_array($v) ? '[]' : '') ?>" value="<?= h($one) ?>"><?php endif; endforeach; endif; endforeach; endif ?>
    <input type="text" name="username" value="orkhideya" autocomplete="username" hidden>
    <div class="f"><label for="password">Пароль</label><input id="password" name="password" type="password" autocomplete="current-password" required autofocus></div>
    <label class="see"><input type="checkbox" data-see="password"> Показать пароль</label>
    <button class="btn">Войти</button>
  </form>
  <p class="hint">Забыли пароль? Напишите разработчику сайта, он его сбросит.</p>
</main>
<?php else: ?>
<header class="top">
  <a class="brand" href="./"><img src="../img/logo.svg?v=3" alt="Орхидея, админка" width="100" height="51"></a>
  <nav aria-label="Разделы">
    <?php foreach (['items', 'builder', 'texts', 'about', 'contacts', 'help', 'settings'] as $p): ?><a href="?p=<?= $p ?>"<?= $p === $page || ($p === 'items' && $page === 'item') || ($p === 'builder' && $page === 'idea') ? ' aria-current="page"' : '' ?>><?= $titles[$p] ?></a><?php endforeach ?>
  </nav>
  <a class="view" href="<?= $site ?>" target="_blank" rel="noopener">Открыть сайт</a>
</header>
<main>
<?php if ($ok): ?><p class="msg good" role="status"><?= h($ok) ?><?php if (in_array($_GET['ok'], ['item', 'added', 'restored'], true) && byId($d['items'], $okId) !== null): ?> <a href="<?= $site ?>#p=<?= h($okId) ?>" target="_blank" rel="noopener">Посмотреть на сайте</a><?php endif ?></p><?php endif ?>
<?php if ($error): ?><p class="msg bad" role="alert"><?= h($error) ?></p><?php endif ?>

<?php if ($page === 'items'):
    $n = count($d['items']);
    $noPrice = count(array_filter($d['items'], fn ($x) => !$x['price']));
    $foreign = count(array_filter($d['items'], fn ($x) => empty($x['own']) && !array_filter($x['photos'], fn ($p) => str_starts_with($p, 'uploads/'))));
?>
  <div class="head"><h1>Букеты</h1><a class="btn" href="?p=item">Добавить букет</a></div>
  <?php if ($noPrice || $foreign): ?>
  <section class="todo">
    <h2>Что осталось сделать</h2>
    <ul>
      <?php if ($noPrice): ?><li><b>Поставить цены.</b> Без цены сейчас <?= $noPrice ?> из <?= $n ?>. Впишите число в поле «Цена», оно сохранится само.</li><?php endif ?>
      <?php if ($foreign): ?><li><b>Заменить фото на свои.</b> У <?= $foreign ?> из <?= $n ?> стоят фото для примера. Нажмите «Изменить» и добавьте снимок своего букета.</li><?php endif ?>
    </ul>
    <p>Не знаете, с чего начать? <a href="?p=help">Откройте инструкцию</a>.</p>
  </section>
  <?php endif ?>
  <?php if ($n > 8): ?><div class="f find"><label for="find">Найти букет</label><input id="find" type="search" placeholder="Например, тюльпаны"></div><?php endif ?>
  <ul class="items">
    <?php foreach ($d['items'] as $x): $id = h($x['id']) ?>
    <li data-id="<?= $id ?>" data-name="<?= h(mb_strtolower($x['name']['ru'])) ?>">
      <a class="pic" href="?p=item&amp;id=<?= $id ?>" tabindex="-1" aria-hidden="true"><img src="../<?= h($x['photos'][0] ?? 'img/branch.webp') ?>" alt="" loading="lazy" width="90" height="108"></a>
      <h2><?= h($x['name']['ru']) ?></h2>
      <div class="cost"><label for="c-<?= $id ?>">Цена, ₸</label><input id="c-<?= $id ?>" data-price inputmode="numeric" placeholder="по запросу" value="<?= $x['price'] ? number_format($x['price'], 0, '', ' ') : '' ?>" autocomplete="off"></div>
      <label class="sw"><input type="checkbox" data-stock<?= $x['available'] ? ' checked' : '' ?>><span></span><em><?= $x['available'] ? 'В наличии' : 'Нет в наличии' ?></em></label>
      <a class="btn ghost" href="?p=item&amp;id=<?= $id ?>">Изменить<span class="vh"> «<?= h($x['name']['ru']) ?>»</span></a>
      <p class="state" role="status"></p>
    </li>
    <?php endforeach ?>
  </ul>
  <p id="nofind" hidden>Такого букета нет. Проверьте, как написано слово.</p>
  <?php if (!$n): ?><p>В каталоге пусто. Нажмите «Добавить букет».</p><?php endif ?>
  <?php if ($d['trash']): ?>
  <details id="trash" class="box"<?= ($_GET['ok'] ?? '') === 'deleted' ? ' open' : '' ?>><summary>Удалённые букеты (<?= count($d['trash']) ?>)</summary>
    <ul class="rows"><?php foreach ($d['trash'] as $x): ?><li><span><?= h($x['name']['ru']) ?></span><form method="post"><?= $hidden('restore', $x['id']) ?><button class="btn ghost">Вернуть</button></form></li><?php endforeach ?></ul>
  </details>
  <?php endif ?>

<?php elseif ($page === 'item'):
    $x = ($item ?? []) + ['id' => '', 'name' => ['ru' => '', 'kz' => ''], 'desc' => ['ru' => '', 'kz' => ''], 'price' => null, 'available' => true, 'cats' => [], 'occasions' => [], 'color' => '', 'flowers' => [], 'pack' => '', 'photos' => []];
    if ($bad) {
        foreach (['cats' => Dict::CATS, 'occasions' => Dict::OCCASIONS, 'flowers' => Dict::FLOWERS] as $k => $dict) { $x[$k] = picks($k, $dict); }
        $x['photos'] = photoList();
        $x['available'] = isset($_POST['available']);
    }
    $total = count($d['items']) + ($item ? 0 : 1);
    $place = (int) $val('place', $item ? $at + 1 : 1);
?>
  <p><a href="?p=items">Назад ко всем букетам</a></p>
  <h1><?= h($titles['item']) ?></h1>
  <form method="post" class="edit" data-guard>
    <?= $hidden('item', $x['id']) ?><input type="hidden" name="rev" value="<?= $item ? rev($item) : '' ?>"><input type="hidden" name="place_was" value="<?= $item ? $at + 1 : 1 ?>"><input type="hidden" name="once" value="<?= bin2hex(random_bytes(8)) ?>">
    <section class="box"><?php photos($x['photos'], 'Снимайте букет вертикально, при дневном свете, на спокойном фоне. Первое фото главное, оно видно в каталоге.') ?></section>
    <section class="box">
      <h2>Главное</h2>
      <?php field('name_ru', 'Название', $val('name_ru', $x['name']['ru']), 'Коротко и понятно, например «25 красных роз».', 'maxlength="80" required') ?>
      <?php field('price', 'Цена, ₸', $val('price', $x['price']), 'Только число. Если оставить пустым, на сайте будет «Цена по запросу».', 'inputmode="numeric" autocomplete="off" class="short"') ?>
      <label class="sw"><input type="checkbox" name="available"<?= $x['available'] ? ' checked' : '' ?>><span></span><em><?= $x['available'] ? 'В наличии' : 'Нет в наличии' ?></em></label>
      <?php field('desc_ru', 'Описание (необязательно)', $val('desc_ru', $x['desc']['ru']), 'Размер, сколько цветов, что входит.', 'maxlength="600"', true) ?>
    </section>
    <section class="box">
      <h2>В каком разделе показывать</h2><p class="hint">Отметьте один или несколько.</p>
      <?php checks('cats', Dict::CATS, $x['cats']) ?>
      <h2>Что в букете</h2><p class="hint">Для игрушек и шаров можно не отмечать.</p>
      <?php checks('flowers', Dict::FLOWERS, $x['flowers']) ?>
    </section>
    <section class="box">
      <h2>Чтобы букет легче находили</h2><p class="hint">По этим отметкам покупатель выбирает букет в каталоге. Можно пропустить.</p>
      <h3>Повод</h3><?php checks('occasions', Dict::OCCASIONS, $x['occasions']) ?>
      <div class="two">
        <div class="f"><label for="color">Основной цвет</label><select id="color" name="color"><option value="">Не указывать</option><?php foreach (Dict::COLORS as $k => $v): ?><option value="<?= $k ?>"<?= $val('color', $x['color']) === $k ? ' selected' : '' ?>><?= $v ?></option><?php endforeach ?></select></div>
        <div class="f"><label for="pack">Упаковка</label><select id="pack" name="pack"><?php foreach (Dict::PACKS + ($x['pack'] === 'vase' ? ['vase' => 'Ваза'] : []) as $k => $v): ?><option value="<?= $k ?>"<?= $val('pack', $x['pack']) === $k ? ' selected' : '' ?>><?= $v ?></option><?php endforeach ?></select></div>
        <div class="f"><label for="place">Место в каталоге</label><select id="place" name="place"><?php for ($i = 1; $i <= $total; $i++): ?><option value="<?= $i ?>"<?= $i === $place ? ' selected' : '' ?>><?= $i === 1 ? '1, самый первый' : ($i === $total ? "$i, последний" : $i) ?></option><?php endfor ?></select></div>
      </div>
    </section>
    <section class="box"><h2>Похожий букет в 3D</h2>
      <label class="see"><input type="checkbox" name="keep3d" data-open="b3d"<?= ($bad ? isset($_POST['keep3d']) : !empty($item['spec'])) ? ' checked' : '' ?>> Показывать кнопку «Собрать похожий в 3D»</label>
      <p class="hint">Покупатель нажмёт её, и в конструкторе откроется букет, который вы соберёте здесь.</p>
      <div id="b3d"><?php bouquet($val('spec', Site::code($item['spec'] ?? null))) ?></div>
    </section>
    <section class="box"><?php kz(function () use ($val, $x) {
        field('name_kz', 'Название на казахском', $val('name_kz', $x['name']['kz']), '', 'maxlength="80" lang="kk"');
        field('desc_kz', 'Описание на казахском', $val('desc_kz', $x['desc']['kz']), '', 'maxlength="600" lang="kk"', true);
    }, false) ?></section>
    <div class="save"><button class="btn"><?= $item ? 'Сохранить букет' : 'Добавить в каталог' ?></button></div>
  </form>
  <?php if ($item): ?>
  <form method="post" data-ask="Удалить «<?= h($item['name']['ru']) ?>» с сайта? Потом его можно будет вернуть." class="danger"><?= $hidden('delete', $x['id']) ?><button class="link">Удалить букет</button><p class="hint">Закончился ненадолго? Не удаляйте, а выключите «В наличии».</p></form>
  <?php endif ?>

<?php elseif ($page === 'builder' || $page === 'idea' || $page === 'texts'): require __DIR__ . "/lib/page-$page.php" ?>

<?php elseif ($page === 'contacts'): $c = $d['contacts'] ?>
  <h1>Контакты</h1>
  <form method="post" data-guard><?= $hidden('contacts') ?>
    <section class="box">
      <?php field('whatsapp', 'WhatsApp для заказов', $val('whatsapp', $c['whatsapp'] ?? ''), 'Сюда приходят все заявки с сайта. После смены номера отправьте себе пробную заявку.', 'type="tel" required') ?>
      <?php field('phone', 'Телефон для звонков', $val('phone', $c['phone'] ?? ''), '', 'type="tel" required') ?>
      <?php field('instagram', 'Instagram', $val('instagram', $c['instagram'] ?? ''), 'Имя страницы или ссылка на неё.', 'autocapitalize="none"') ?>
      <?php field('gis', 'Ссылка на 2ГИС', $val('gis', $c['gis'] ?? ''), '', 'type="url" required') ?>
    </section>
    <section class="box">
      <?php $names = ['address' => ['Адрес', ''], 'hours' => ['Часы работы', 'Например: «Круглосуточно» или «Каждый день с 9:00 до 21:00».'], 'delivery' => ['Доставка', 'Куда возите и сколько стоит.'], 'payment' => ['Оплата', 'Например: «Наличные, QR-код».']];
      foreach ($names as $k => [$label, $hint]) { field("{$k}_ru", $label, $val("{$k}_ru", $c[$k]['ru'] ?? ''), $hint, 'maxlength="300"', 2); }
      kz(function () use ($names, $val, $c) { foreach ($names as $k => [$label]) { field("{$k}_kz", "$label на казахском", $val("{$k}_kz", $c[$k]['kz'] ?? ''), '', 'maxlength="300" lang="kk"', 2); } }, false) ?>
    </section>
    <section class="box"><label class="see"><input type="checkbox" name="sure"<?= ($bad ? isset($_POST['sure']) : !($d['demo'] ?? true)) ? ' checked' : '' ?>> Всё верно: цены и контакты проверены</label><p class="hint">Пока галочки нет, внизу сайта написано, что магазин ещё не подтвердил данные.</p></section>
    <div class="save"><button class="btn">Сохранить контакты</button></div>
  </form>

<?php elseif ($page === 'about'): ?>
  <h1>О магазине</h1>
  <form method="post" data-guard><?= $hidden('about') ?>
    <section class="box"><?php field('about_ru', 'Рассказ о магазине', $val('about_ru', $d['about']['ru'] ?? ''), 'Что у вас есть и чем вы удобны. Достаточно двух-трёх предложений.', 'maxlength="2000" required', true);
      kz(fn () => field('about_kz', 'Рассказ на казахском', $val('about_kz', $d['about']['kz'] ?? ''), '', 'maxlength="2000" lang="kk"', true), false) ?></section>
    <section class="box"><?php photos($bad ? photoList() : array_column($d['photos'], 'src'), 'Вход, витрина, букеты, продавцы за работой. Лучше три-четыре фото.') ?></section>
    <div class="save"><button class="btn">Сохранить</button></div>
  </form>

<?php elseif ($page === 'help'): require __DIR__ . '/lib/help.php' ?>

<?php else: ?>
  <h1>Настройки</h1>
  <section class="box"><h2>Сменить пароль</h2>
    <form method="post"><?= $hidden('password') ?><input type="text" name="username" value="orkhideya" autocomplete="username" hidden>
      <?php field('old', 'Текущий пароль', '', '', 'type="password" autocomplete="current-password" required') ?>
      <?php field('new', 'Новый пароль', '', 'Не меньше 8 символов. Номер магазина и слово «орхидея» не подойдут, их легко угадать.', 'type="password" autocomplete="new-password" minlength="8" required') ?>
      <?php field('again', 'Новый пароль ещё раз', '', '', 'type="password" autocomplete="new-password" minlength="8" required') ?>
      <label class="see"><input type="checkbox" data-see="old new again"> Показать пароли</label>
      <button class="btn">Сменить пароль</button></form></section>
  <section class="box"><h2>Копия на всякий случай</h2><p>Скачайте архив со всеми букетами, ценами, контактами и фото. Делайте это раз в месяц и храните у себя.</p>
    <form method="post"><?= $hidden('export') ?><button class="btn ghost">Скачать копию</button></form></section>
  <section class="box" id="history"><h2>Отменить изменения</h2>
    <?php $hist = $store->history(); if (!$hist): ?><p>Изменений пока не было.</p><?php else: ?>
    <p>Кнопка «Отменить» возвращает сайт к тому, каким он был до этого действия. Всё, что сделано позже, тоже отменится.</p>
    <ul class="rows"><?php foreach ($hist as $id => $e): ?><li><span><?= h($e['label']) ?><small><?= date('d.m.Y, H:i', $e['time']) ?></small></span><form method="post" data-ask="Вернуть сайт к состоянию до <?= date('d.m.Y, H:i', $e['time']) ?>? Более поздние изменения тоже отменятся."><?= $hidden('undo', $id) ?><button class="btn ghost">Отменить</button></form></li><?php endforeach ?></ul><?php endif ?></section>
  <form method="post"><?= $hidden('logout') ?><button class="btn ghost">Выйти из админки</button></form>
<?php endif ?>
</main>
<?php endif ?>
</body>
</html>
