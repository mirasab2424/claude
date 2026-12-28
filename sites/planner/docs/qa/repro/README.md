# Воспроизведение ошибок из C-code.md

Ожидания в тестах описывают **правильное** поведение. Тест с номером `C-…` падает, пока ошибка есть, и зеленеет
после исправления. Какие уже зелёные, видно в таблице `C-code.md`. Тесты «ок» (`test_ok_…`) зелёные всегда. Код продукта тесты не меняют.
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

Базу для `QA_SERVER` берите новую (без `QA_TMP` она создаётся сама): после `c01.mjs aim 400` в старой лежат сотни записей, и тесты не укладываются в 15 с.

Завершающий круг, сборка `38e26a7`: сайт с сервером 40 тестов (17 падают, 23 зелёные); без `QA_SERVER` 13 падают,
18 зелёные, 9 пропущены. Сервер: 18 тестов, 11 падают, 7 зелёные.

## Тесты проекта на Windows
`tests/sync-simulation.test.ts` сам запускает PHP. Если SQLite выключен в `php.ini`, положите в отдельную временную папку файл `qa.ini`:

```
extension=pdo_sqlite
extension=sqlite3
zend_extension=opcache
opcache.enable_cli=1
```

и запустите с `PHP_INI_SCAN_DIR`, равным этой папке. На Windows тест всё равно зависает до предела в 10 минут, и сайт тут ни при чём:
тест не дочитывает «потерянные» ответы, а `php -S` закрывает соединение, и `fetch` в Node падает с `assert(!this.paused)` (undici).
Во временной копии, где `realFetch` сделан на `node:http` и читает ответ целиком, а в `afterAll` стоит `php.kill()`, тест проходит:
700 шагов с SIM_SEED 1, 2, 3 и 2500 шагов с SIM_SEED 7, потерянных правок 0. Без правки в конце ещё будет `kill ESRCH`,
и `php -S` придётся закрыть вручную.
`LoginView.test.ts` на Windows падает из-за пути `file:///icon.svg`; с `transformAssetUrls: false` он зелёный.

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

Сборка `2e4d06a`: потеряно 4 из 72, 16 из 20 и 0 из 125. Сборка `38e26a7`: `aim 400` потерял 0 из 20, остальные режимы не повторялись.
