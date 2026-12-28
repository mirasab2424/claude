# Воспроизведение ошибок из C-code.md

Ожидания в тестах описывают **правильное** поведение. Тест с номером `C-…` падает, пока ошибка есть, и зеленеет
после исправления. Уже зелёные: C-05, C-06 и «C-07 выход с неотправленными правками». Тесты «ок» (`test_ok_…`) зелёные уже сейчас. Код продукта тесты не меняют.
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

Второй круг, сборка `2e4d06a`: сайт с сервером 37 тестов (29 падают, 8 зелёные); без `QA_SERVER` 22 падают,
7 зелёные, 8 пропущены. Сервер: 18 тестов, 12 падают, 6 зелёные.

## C-01 в настоящем Chrome
Нужны Chrome и `playwright-core` (ставить в отдельную временную папку, браузер он не скачивает).

1. `bash docs/qa/repro/serve.sh 8100` из `sites/planner`.
2. Собранный сайт на `http://127.0.0.1:5299`: `vite build`, затем `vite preview` с `/api` и `/gate`, направленными на 8100.
   Для этого удобен свой конфиг во временной папке; адрес сайта меняется переменной `QA_SITE`.
3. Из папки, где установлен `playwright-core` (к `c01.mjs` указать полный путь):

```
node c01.mjs aim        # нажатие через 0–30 мс после ответа сервера
node c01.mjs aim 400    # то же, но в ответе ещё 400 чужих записей
node c01.mjs live       # обычный набор заметки
```

Получено: потеряно 4 из 72, 16 из 20 и 0 из 125. Числа зависят от скорости компьютера.
