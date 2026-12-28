#!/usr/bin/env bash
# Проверяет и собирает «Планирование жизни» для хостинга без SSH:
#   sites/planner/deploy/build.sh [папка]   (по умолчанию build/planner в корне репозитория)
# Корень сайта = web/dist + server/public, остальной сервер и contract/ — в server/ (закрыто .htaccess).
# .env, базы и storage в сборке НЕТ: они живут только на сервере.
# Папка называется server/, а не core/, как у старого трекера: иначе сразу после переключения PHP берёт из кеша
# (opcache помнит файлы по пути) старый код и запускает его на новой базе.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
SRC="$ROOT/sites/planner"
OUT=$(realpath -m "${1:-$ROOT/build/planner}")
APP="$OUT/server"
rm -rf "$OUT"; mkdir -p "$APP"

echo "== Сайт"
(cd "$SRC/web" && npm ci --no-audit --no-fund --silent && npm test && npm run build)

echo "== Проверки сервера"
(cd "$SRC/server" && composer install --no-interaction --prefer-dist --quiet
  [ -f .env ] || { cp .env.example .env; php artisan key:generate --quiet; }
  php artisan test)

echo "== Сборка"
git -C "$ROOT" archive HEAD:sites/planner/server | tar -x -C "$APP"
cp -r "$SRC/contract" "$APP/contract"
cd "$APP"
composer install --no-dev --optimize-autoloader --no-interaction --prefer-dist --quiet
find vendor -name .git -type d -prune -exec rm -rf {} +
find vendor -mindepth 3 -maxdepth 3 -type d \( -name tests -o -name Tests -o -name docs -o -name .github \) -prune -exec rm -rf {} +
composer dump-autoload --optimize --no-dev --quiet
rm -rf storage tests phpunit.xml .env .env.example .gitignore database/*.sqlite*
git -C "$ROOT" rev-parse HEAD > deploy-version

shopt -s dotglob
mv public/* "$OUT/"; rmdir public
cp -r "$SRC/web/dist/"* "$OUT/"
shopt -u dotglob

# Точка входа: сервер лежит в server/, публичная папка — корень сайта.
sed -i "s#__DIR__\.'/\.\./#__DIR__.'/server/#; s#^\$app->handleRequest#\$app->usePublicPath(__DIR__);\n\n&#" "$OUT/index.php"
grep -q "server/bootstrap/app.php" "$OUT/index.php" && grep -q usePublicPath "$OUT/index.php"
! grep -q "'/\.\./" "$OUT/index.php"
php -l "$OUT/index.php" > /dev/null

# Код, .env и база недоступны из браузера: и папкой, и правилом в корне.
cat > "$APP/.htaccess" <<'HT'
<IfModule mod_authz_core.c>
    Require all denied
</IfModule>
<IfModule !mod_authz_core.c>
    Order deny,allow
    Deny from all
</IfModule>
HT
sed -i 's#^    RewriteEngine On#&\n\n    \# Сервер недоступен снаружи\n    RewriteRule ^server(/|$) - [F,L]#' "$OUT/.htaccess"
grep -q '\^server' "$OUT/.htaccess"
test -f "$OUT/index.html" -a -f "$OUT/sw.js"

echo "Готово: $OUT ($(find "$OUT" -type f | wc -l) файлов)"
