#!/usr/bin/env bash
# Тестовый сервер во временной папке: bash docs/qa/repro/serve.sh [порт]. Остановка — Ctrl+C.
set -e
cd "$(dirname "$0")/../../../server"
export QA_TMP="${QA_TMP:-$(mktemp -d)}"
mkdir -p "$QA_TMP"/framework/{cache/data,views,sessions} "$QA_TMP/logs"
[ -f "$QA_TMP/db.sqlite" ] || : > "$QA_TMP/db.sqlite"
tmp="$(cygpath -m "$QA_TMP" 2>/dev/null || echo "$QA_TMP")"
export LARAVEL_STORAGE_PATH="$tmp" DB_DATABASE="$tmp/db.sqlite" DB_CONNECTION=sqlite CACHE_STORE=file SESSION_DRIVER=array \
  LOG_CHANNEL=single APP_ENV=local APP_DEBUG=false PLANNER_SETUP_CODE=local-setup BCRYPT_ROUNDS="${BCRYPT_ROUNDS:-12}"
php=(php -d variables_order=EGPCS -d extension=pdo_sqlite -d extension=sqlite3)
"${php[@]}" artisan migrate --force
cd public
exec "${php[@]}" -S "127.0.0.1:${1:-8100}" ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
