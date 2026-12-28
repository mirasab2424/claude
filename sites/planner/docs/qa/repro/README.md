# Воспроизведение ошибок из C-code.md

Ожидания в тестах описывают **правильное** поведение. Тест с номером `C-…` падает сейчас и должен позеленеть
после исправления. Тесты «ок» (`test_ok_…`) зелёные уже сейчас. Код продукта тесты не меняют.
Нужны установленные зависимости `web/node_modules` и `server/vendor`.

```
# Сайт, без сервера (из sites/planner/web)
npx vitest run --config ../docs/qa/repro/vitest.config.ts
npx vitest run --config ../docs/qa/repro/vitest.config.ts -t C-01     # одна ошибка

# Другой часовой пояс (обычная TZ в Git Bash до node не доходит)
QA_TZ=America/New_York npx vitest run --config ../docs/qa/repro/vitest.config.ts

# Сервер (из sites/planner/server); флаги нужны, если SQLite выключен в php.ini
php -d extension=pdo_sqlite -d extension=sqlite3 vendor/bin/phpunit -c ../docs/qa/repro/server/phpunit.xml

# Два устройства и настоящий сервер: база и кеш во временной папке, .env не нужен (из sites/planner)
bash docs/qa/repro/serve.sh 8100
cd web && QA_SERVER=http://127.0.0.1:8100 npx vitest run --config ../docs/qa/repro/vitest.config.ts

# Параллельные запросы: четыре сервера с одной папкой QA_TMP на портах 8100–8103
QA_TMP=/tmp/planner-qa bash docs/qa/repro/serve.sh 8100   # и так же 8101, 8102, 8103
node docs/qa/repro/server/parallel.mjs
```

Результат на момент проверки: сайт с сервером — 29 тестов, 26 падают, 3 зелёные; без `QA_SERVER` семь пропускаются.
Сервер — 18 тестов, 12 падают, 6 зелёные.
