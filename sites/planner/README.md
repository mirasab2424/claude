# Планирование жизни

Сайт, приложение для телефона и часов. Правила данных и API — в [CONTRACT.md](CONTRACT.md).

| Папка | Что внутри |
|---|---|
| `contract/` | схема, стартовые типы задач, тестовые данные |
| `server/` | Laravel + SQLite: вход, синхронизация |
| `web/` | сайт: Vue, работает без сети |
| `android/` | телефон и часы |

## Запуск
```
cd server && composer install && cp .env.example .env && php artisan key:generate
touch database/database.sqlite && php artisan migrate && php artisan serve
cd web && npm ci && npm run dev        # http://localhost:5173, код первого входа: local-setup
npm run dev:demo                       # только сайт, без сервера, на тестовых данных
```
Проверки: `php artisan test` в `server/`, `npm run typecheck && npm test && npm run build` в `web/`.

## Сборка для хостинга
Корень сайта = `web/dist` + `server/public`; остальное из `server/` — в `server/` (закрыто снаружи), туда же папка `contract/`.
Собирает `deploy/build.sh`, заливает и переключает `.github/workflows/deploy-planner.yml` (только вручную; порядок — в начале файла).
Рядом с кодом нужен файл `deploy-version`: первый запрос создаёт базу и применяет миграции.
В `.env` на сервере: `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY`, `APP_URL` (https), `PLANNER_SETUP_CODE`.
По этому коду создаётся первый и единственный аккаунт; пустой код — создание закрыто.
