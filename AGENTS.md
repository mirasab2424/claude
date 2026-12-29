# success: правила для ИИ-агентов (Codex и другие)

Тот же свод правил, что в `CLAUDE.md` (его читает Claude Code). Меняешь правила — меняй оба файла.

Личный сайт-трекер пользователя: цели, задачи, метрики, карта мест и аналитика
прогресса. Регистрация открыта и для других людей. Общаемся на русском,
пользователь — веб-разработчик (раньше работал на October CMS).

## Стек
Laravel 13 + Filament 5, SQLite, PHP 8.3. Публичная часть на Blade, без сборщика.
Библиотеки лежат в `public/vendor` (Three.js 0.160, Chart.js 4.4.1, Leaflet 1.9.4, шрифты Inter и Unbounded).

## Главное
- Две панели Filament: `admin` (`/admin`, только `users.is_admin`) и `cabinet` (`/cabinet`, регистрация и профиль).
- Формы и таблицы общие, лежат в `app/Filament/Shared/*` и принимают флаг `admin`.
  Ресурсы кабинета фильтруют записи по `user_id = auth()->id()` в `getEloquentQuery()`
  и подставляют `user_id` при создании.
- `is_admin` намеренно **не** в `$fillable`. В админке он ставится через `forceFill`.
- В Filament-замыканиях параметры внедряются по имени: пишем `$query`, `$record`, `$state`, а не `$q`.
- Аналитика вся в `App\Services\UserStats`. Параметр `publicOnly` скрывает приватные записи.
- Публичная страница `/u/{username}`. Владелец видит на ней и приватные данные.
- Логотип только из `design/logo.blend`, ничего не рисуем вручную: `public/models/logo.glb` (экспорт
  `design/export_glb.py`, 17 клипов склеиваются в один в `public/js/logo3d.js`), `public/img/logo.png`
  и `favicon.png` — рендер `design/render_logo.py`. Blender ставится как `pip install bpy`.
- Все строки в HTML всплывающих окон карты проходят через `escapeHtml`.
- Данные пользователя — дневник из Telegram (`database/data/telegram/diary.json`, сид `TelegramDiarySeeder`).
  Демо-данных больше нет, ничего не выдумываем. Всё публично и только на `/u/miras`, не на главной.
- Импорт Samsung Health: кнопка на странице метрик кабинета → `App\Services\SamsungHealthImport` (CSV или zip выгрузки;
  шаги, сон, пульс, тренировки, бег, вес). Метрики создаются приватными, ручные записи не перезаписываются.
  Медицинские данные в репозиторий не кладём — он публичный, загружает сам пользователь.
- Кабинет: робот-тренер на инфопанели (`App\Services\Coach`, только правила по данным) и страница «Здоровье»
  (`App\Filament\Cabinet\Pages\Health`, `App\Services\HealthStats`: графики, недели, связи).
- Привычки: `habits` + `habit_checks` (одна отметка в день), ресурс кабинета `Habits`, виджет «Привычки на сегодня»,
  публичные привычки — сетка 30 дней на `/u/{username}`. Новые привычки приватные.
- «Как прошёл день» (`day_logs`: настроение/энергия 1–5, заметка, одна запись в день) — всегда приватно, виджет на инфопанели;
  используется тренером и в связях на странице «Здоровье». Ещё в кабинете (группа «Обзор»): «Календарь», «Лента дней»,
  «Итоги недели» (`App\Services\WeekReview`). На публичной странице: «Итоги года» и «Достижения» (`UserStats::yearReviews/badges`).
- «Хочу всё» (`/cabinet/interests`, `App\Services\InterestPlan`): `interests` + `interest_sessions`, часы в неделю — `users.interest_hours`.
  Интересу даётся проба на N часов, в фокусе 1–3 (зависит от часов), остальные в очереди с примерной датой. Всегда приватно.
  Связано с кабинетом: виджет `InterestNow`, совет тренера, «Итоги недели», «Лента дней», оставленный интерес → привычка.
- Метрики с `is_duration` хранят секунды, показываются как м:сс (`Metric::format`, `Metric::parseDuration`).
- Хостинг — InfinityFree (to-do-miras.page.gd), без SSH. Деплой автоматический: пуш → `.github/workflows/deploy.yml`
  → FTP (секреты `FTP_*` в GitHub). Миграции применяет первый запрос (`App\Support\PostDeploy`, метка `deploy-version`).
  Запасной ручной путь: `deploy/build-update.sh` + `deploy/import-telegram.php`. Из этой среды FTP недоступен.

## Второй проект: сайт SMART WAY (`sites/smartway/`)
Сайт образовательного центра клиента → smart.is-best.net (тот же FTP-аккаунт). PHP + Twig, три языка
(`/`, `/kz/`, `/en/`), админка `/admin` (заявки, контент, тексты, пароль).
Факты только в `sites/smartway/app/content/default.json` (из PDF-буклетов, Instagram @smartschool_ast, 2ГИС) — не выдумывать.
Тексты всегда `{"ru","kz","en"}`; строки интерфейса — `app/lang/*.php` с одинаковыми ключами.
Правки админки, заявки и фото живут на сервере (`app/storage`, `public/uploads`) и в репозиторий не попадают.
Диагностика по математике `/test` (5–11 кл.): тесты и ключи в `app/content/diagnostics.json`, проверка `app/lib/Diag/*`,
результаты в `diag_attempts` (storage/leads.sqlite) + заявка; демо-прохождения помечены `demo = 1`.
Тест по английскому `/test/english` — там же, тесты с `subject: english` (коды 104/106/108/121/131, ключи вручную).
Выгрузка в админке `/admin/export` (`lib/Export.php`): заявки и результаты в Excel/PDF/CSV и полный ZIP-архив — на случай потери хостинга.
Деплой `.github/workflows/deploy-smartway.yml` (composer → dist → FTP). Трекерный деплой игнорирует `sites/**`.

## Третий проект: тесты Kostobe (`sites/kostobe/`)
Сайт онлайн-тестов → kostobe.site.je (тот же FTP-аккаунт). PHP + Twig + SQLite, три языка (`/`, `/kz/`, `/en/`),
кабинет учителя `/admin` (тесты, 7 видов заданий, статистика, предметы, учителя). Ответы проверяются только на сервере
по снимку вопросов в попытке. Примеры тестов — `app/content/samples.json` (загружаются в пустую базу).
База `app/storage/tests.sqlite` живёт на сервере. Деплой `.github/workflows/deploy-kostobe.yml`.

## Четвёртый проект: «Наш дом» (`sites/miras/`)
Статический сайт → miras.page.gd (корень `/htdocs/` того же FTP). Все числа — только в `public/data/measurements.json`
(по видео, масштаб-гипотеза, статуса measured нет); план, таблицы и 3D строятся из него в браузере.
Округление: дом 0,5 м, комнаты 0,1 м, с «≈». assumed отличается от estimated, электрику — только списком по комнатам,
лестница — «предварительно». Без адреса и координат. Видео и evidence/ в git не класть. Деплой вручную: `deploy-miras.yml`.
Участок и мебель будущего дизайна — `public/assets/site.glb` (из старой модели) + `public/data/design.json` (привязка и комнаты; пристройка — `outbuilding`, машина в гараже — `garage.car`, размеры примерные).
Оформление «дизайн-вариант» — `public/assets/decor.js` (небо, текстуры участка, отделка дома, детали двора, свет режима «Вечер»): только внешний вид, чисел не меняет.
Ориентация: x вправо, если смотреть с улицы; в 3D y плана = −z, на 2D-плане улица снизу.
Лестница — по эскизу владельца (`stair_to_attic.owner_sketch`, геометрия в `stairVariant()`); мансарда — вариант по прошлому плану
(`design.json → attic`); электрика в 3D — значки на стенах в условных местах (`placeElectric()` в `view3d.js`).
Ещё страницы: `smeta.html` (смета: площади, материалы и работа с ценами, этапы ремонта — всё в localStorage),
`zamery.html` (лист замеров → JSON для обновления `measurements.json`). В 3D: прогулка, линейка, «Вечер», примерка пола,
`?cam=…&layers=…` (ссылка на вид), `?room=id`. Ввод посетителя на сайте не меняет данные — только его браузер.

## Пятый проект: новогодние игры «Мандарин» (`sites/newyear/`)
Семейные игры на 2–8 человек (дуэли для двоих — `Room::DUELS`; большая комната `/class` до 60, ведущий не играет — `Room::BIG`) → new-year.page.gd (тот же FTP-аккаунт). Чистый PHP + SQLite, без Composer: комнаты по коду,
каждый со своего телефона, общий экран `/tv`. Правила — `app/lib/Games/*` (фазы с таймером), экраны — `public/js/games.js`,
вопросы — `app/content/*.php` (факты только настоящие, тексты для всей семьи: без пошлостей и намёков, но и не для малышей, проверка `tests/content.php`). Секреты ролей отдаёт только `view()`.
Опрос сервера редкий из-за лимитов хостинга. Проверка: `php sites/newyear/tests/simulate.php`. Деплой `deploy-newyear.yml`.

## Команды
- `php artisan migrate:fresh --seed`: база с демо-данными, админ `admin@example.com` / `password`.
- `php artisan test`: тесты в `tests/Feature`.
- `php artisan serve`: сайт на http://localhost:8000.

## Выкладка и работа с репозиторием
Репозиторий публичный. На хостинг напрямую не ходим: всё выкладывает GitHub Actions по FTP,
пароли лежат в секретах GitHub (`FTP_*`). Секреты, пароли, токены, `.env` в репозиторий не класть никогда.

| Сайт | Workflow | Когда выкладывается |
|---|---|---|
| Трекер (to-do-miras.page.gd) | `deploy.yml` | сам, при пуше в `main` или `claude/sharp-babbage-t64qnn` (кроме `sites/**`) |
| SMART WAY | `deploy-smartway.yml` | сам, при пуше, если менялась `sites/smartway/**` |
| Kostobe | `deploy-kostobe.yml` | сам, при пуше, если менялась `sites/kostobe/**` |
| Новогодние игры (new-year.page.gd) | `deploy-newyear.yml` | сам, при пуше, если менялась `sites/newyear/**` |
| Наш дом (miras.page.gd) | `deploy-miras.yml` | только вручную: Actions → Run workflow (`clean_slate` = false) |

- Пуш в `main` = выкладка на рабочий сайт. Пушим только проверенное: перед пушем `php artisan test`
  (тесты также гоняет `tests.yml` на каждый пуш и pull request).
- Недоделанное не пушим: держим в своей ветке или в pull request до готовности.
- Не делать `migrate:fresh` на рабочей базе; миграции на хостинге применяет `App\Support\PostDeploy`.
- Сайты `sites/*` для проверки — статический сервер или `php -S` из их `public/`; 3D «Нашего дома» проверять в браузере.
- В коммитах и коде не указывать, какая модель ИИ их писала.
