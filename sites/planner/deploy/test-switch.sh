#!/usr/bin/env bash
# Проверка switch.sh на временном FTP-сервере (нужны lftp и pip install pyftpdlib): ничего вне своей папки не трогает.
set -euo pipefail
export LC_ALL=C.UTF-8
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); R="$W/root"; D="$R/site.test/htdocs"; O="$R/other.test/htdocs"
PORT=${PORT:-2199}
mkdir -p "$D/core/database" "$D/css" "$O"
echo old > "$D/index.php"; echo oldht > "$D/.htaccess"; echo olddb > "$D/core/database/database.sqlite"; echo c > "$D/css/a.css"; echo other > "$O/index.php"
python3 -m pyftpdlib -i 127.0.0.1 -p "$PORT" -d "$R" -u u -P 'p w$1' -w > "$W/log" 2>&1 & SRV=$!
trap 'kill $SRV; rm -rf "$W"' EXIT
sleep 1.5
export FTP_SERVER="ftp://127.0.0.1:$PORT" FTP_USERNAME=u FTP_PASSWORD='p w$1' FTP_SERVER_DIR=/site.test/htdocs/ ENV_FILE="$W/env"
echo KEY=1 > "$W/env"
S="$HERE/switch.sh"; snap() { (cd "$1" && find . -type f ! -path './_next/*' ! -path './_old/*' | sort | xargs -d '\n' sha256sum); }
ok() { echo "ok: $1"; }; fail() { echo "ОШИБКА: $1"; cat "$W/log" | tail -5; exit 1; }
before=$(snap "$D"); other=$(snap "$O")

"$S" switch > /dev/null 2>&1 && fail "переключился без нового сайта"; [ "$before" = "$(snap "$D")" ] || fail "старый сайт изменён"; ok "без нового сайта не переключает"
"$S" open; grep -q denied "$D/_next/.htaccess" || fail "_next открыт"
N="$D/_next/site"; B="$W/build"; mkdir -p "$B/server/vendor" "$B/server/config" "$B/assets"
for f in index.php index.html .htaccess sw.js assets/a1.js "assets/с пробелом.js" server/.htaccess server/deploy-version server/vendor/autoload.php server/config/a.php; do echo new > "$B/$f"; done
cp -r "$B" "$W/bad"; echo K > "$W/bad/server/.env"; "$S" push "$W/bad" next > /dev/null && fail "залил .env"; ok "сборку с .env не заливает"
"$S" push "$B" next > /dev/null; diff -r -x deploy-manifest "$B" "$N" || fail "залито не всё"; ok "первая заливка"
out=$("$S" push "$B" next); [[ "$out" == *"Залить: 0, удалить: 0"* ]] || fail "залил неизменное"; ok "неизменное не заливает"
"$S" switch > /dev/null 2>&1 && fail "переключился без .env"; [ "$before" = "$(snap "$D")" ] || fail "старый сайт изменён"; ok "без .env не переключает"
"$S" prepare > /dev/null; echo KEY=2 > "$W/env"; "$S" prepare > /dev/null; grep -q KEY=1 "$N/server/.env" || fail ".env перезаписан"; [ -d "$N/server/storage/framework/views" ] || fail "нет storage"; ok "готовый .env не перезаписывается"
new=$(snap "$N"); "$S" is-live > /dev/null && fail "is-live до переключения"
"$S" switch > /dev/null; [ "$new" = "$(snap "$D")" ] || fail "новый сайт неполон"; [ "$before" = "$(snap "$D/_old/site")" ] || fail "старый сайт неполон"; grep -q denied "$D/_old/.htaccess"; ok "переключение"
"$S" is-live || fail "is-live после переключения"
"$S" switch | grep -q "Уже" || fail "повтор"; ok "повтор ничего не ломает"
mkdir -p "$D/server/database"; echo newdb > "$D/server/database/database.sqlite"
rm "$B/assets/a1.js"; echo v2 > "$B/assets/a2.js"; echo nEw > "$B/server/config/a.php"
out=$("$S" push "$B" live); [[ "$out" == *"Залить: 2, удалить: 1"* ]] || fail "обновление"; [ ! -e "$D/assets/a1.js" ] && grep -q nEw "$D/server/config/a.php" && grep -q v2 "$D/assets/a2.js" || fail "обновление неполно"
grep -q KEY=1 "$D/server/.env" && grep -q newdb "$D/server/database/database.sqlite" && [ -d "$D/server/storage/logs" ] || fail "обновление задело данные"; ok "обновление: только изменённое, данные целы"
"$S" rollback > /dev/null; [ "$before" = "$(snap "$D")" ] || fail "возврат неполон"; [ ! -e "$D/_old" ] || fail "_old остался"; grep -q newdb "$N/server/database/database.sqlite" || fail "потеряна база нового сайта"; ok "возврат, база нового сайта цела"
# Обрыв посреди первой фазы: часть старого уже перенесена
mkdir -p "$D/_old/site"; mv "$D/css" "$D/_old/site/"; "$S" switch > /dev/null; [ "$before" = "$(snap "$D/_old/site")" ] || fail "обрыв 1"; ok "продолжение после обрыва в начале"
# Обрыв посреди второй фазы: часть нового ещё в _next
rm "$D/_old/done"; mv "$D/server" "$N/"; "$S" switch > /dev/null; [ -f "$D/server/.env" ] && [ "$before" = "$(snap "$D/_old/site")" ] || fail "обрыв 2"; ok "продолжение после обрыва в конце"
"$S" cleanup > /dev/null 2>&1 && fail "удалил без подтверждения"; [ -d "$D/_old/site" ] || fail "_old удалён"; ok "без подтверждения не удаляет"
CONFIRM=delete-old-site "$S" cleanup > /dev/null; [ ! -e "$D/_old" ] && [ ! -e "$D/_next" ] && [ -f "$D/index.php" ] || fail "очистка"; ok "очистка"
FTP_PASSWORD=wrong "$S" switch > /dev/null 2>&1 && fail "не заметил сбой связи"; ok "при сбое связи останавливается"
FTP_SERVER_DIR=/htdocs/ "$S" status > /dev/null 2>&1 && fail "принял общий корень"; ok "в общем корне не работает"
[ "$other" = "$(snap "$O")" ] || fail "затронут соседний сайт"; ok "соседний сайт не тронут"
