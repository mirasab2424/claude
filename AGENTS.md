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

## Пятый проект: цветочный магазин «Орхидея» (`sites/orkhideya/`)
Статический сайт → orkhideya.likesyou.org (тот же FTP-аккаунт), языки ru/kz. Контакты и идеи букетов — только в `public/data/shop.json`,
пустые поля не показываются; факты о магазине не выдумывать. Цветы — процедурные 3D-модели (`public/assets/flowers.js`), картинки из них
делает `tools/render.cjs`. Пока магазин не подтвердил данные: `demo: true` и `noindex`. Деплой `.github/workflows/deploy-orkhideya.yml`.

Букеты этого сайта — `assets/blooms.js` (22 вида, коробка, корзина, ваза, мишка и шары `gifts`; в азбуке имён — первые 18) и `assets/bouquet.js`, картинки `pics/` из `tools/bukety.cjs`; общие `flowers.js`/`scenes.js` не трогать: каталог должен остаться как есть.
«Букет из имени» — `sites/orkhideya/public/imya/` (только на первом сайте; буква = цветок, письмо ссылкой `?k=…`, порядок в `letters.js` не менять, азбук две — старые письма читаются по первой, иначе сломаются ссылки).
«Поле с посланием» — там же, `public/pole/` (рисунок и слово цветами на лугу, `?k=…`, порядок в `codec.js`, `decor.js`, `land.js` тоже не менять;
декор — `props.js`, рельеф и вода — `land.js`, готовые поля — `examples.js`, места (луг, Север, парк, город, горы) — `places.js` и `scenery.js`, порядок мест не менять).
«Панно с именем» — там же, `public/panno/` (имя 3D-буквами в цветах; «Готовые» — шаблоны, «Продвинутый» — цветы по одному; `?k=…`; порядок всех списков в `codec.js` не менять, новое — в конец;
раскладка и формы — `layout.js`, цветы, цвета и палитры — `craft.js`, контуры букв — `fonts.json` из `tools/panno_font.py`, карточки — `tools/panno_shots.cjs`).
«Цветы под стеклом» — там же, `public/shar/` (стеклянный шар или колба, имя на табличке, иней, мелодия; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
композиции — `inside.js`, стекло и снег — `scene.js`, картинки — `tools/shar_shots.cjs`, проверка — `tools/check_shar.mjs`; стили берёт из `imya/imya.css`).

«Объёмная открытка» — там же, `public/otkrytka/` (бумажная pop-up открытка: слои держатся параллельно задней странице и честно складываются; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
сюжеты — `views.js`, свет и сгиб — `scene.js`, цветы и буквы берёт из `panno/craft.js`, картинки — `tools/otkrytka_shots.cjs`, проверка — `tools/check_otkrytka.mjs`).

«Салют с именем» — там же, `public/salut/` (чистый WebGL2 без Three.js, искры — функции времени в шейдере; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
места — `places.js`, звук — `sound.js`, картинки — `tools/salut_shots.cjs`, проверка — `tools/check_salut.mjs`).
«Торт со свечами» — там же, `public/tort/` (3D-торт с именем и возрастом, свечи задувают микрофоном, пальцем или кнопкой; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
модель — `cake.js`, сцена — `scene.js`, картинки — `tools/tort_shots.cjs`, проверка — `tools/check_tort.mjs`).
«Музыкальная шкатулка» — там же, `public/shkatulka/` (имя внутри крышки, ключ, механизм по нотам, фигурка кружится; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
корпус — `case.js`, узор — `ornament.js`, фигурки — `dancer.js` и `shar/inside.js`, картинки — `tools/shkatulka_shots.cjs`, проверка — `tools/check_shkatulka.mjs`).
«Коробки с сюрпризами» — там же, `public/syurpriz/` (1–5 коробок одной ссылкой, у каждой свой час; внутри готовые подарки `GIFTS` или свои из «Моих подарков», открываются в iframe;
`?k=…`; порядок списков в `codec.js` не менять, новое — в конец; коробки — `boxes.js`, картинки — `tools/syurpriz_shots.cjs`, проверка — `tools/check_syurpriz.mjs`).
«Цветок, который растёт» — там же, `public/rostok/` (горшок с именем на подоконнике; получатель поливает каждый день, читает записку дня, в назначенный день цветок распускается; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
растения — `plant.js`, горшок и лейка — `pot.js`, сцена — `scene.js`, картинки — `tools/rostok_shots.cjs`, проверка — `tools/check_rostok.mjs`).
«Небо этого дня» — там же, `public/nebo/` (карта звёзд для даты, часа и города: постер с венком и живое 3D-небо; `?k=…`; порядок списков в `codec.js` и городов в `sky.js` не менять, новое — в конец;
расчёт неба — `sky.js`, постер на 2D-холсте — `poster.js`, живое небо — `scene.js`, звёзды — `stars.json` из `tools/nebo_data.py`, венки — `tools/nebo_wreath.cjs`, картинки — `tools/nebo_shots.cjs`, проверка — `tools/check_nebo.mjs`).
«Портрет из цветов» — там же, `public/portret/` (фото → мозаика из головок цветов; маленькая копия фото едет в самой ссылке `?k=…`; порядок списков, `W`, `H` и сжатие в `codec.js` не менять, новое — в конец;
раскладка и рисование — `mosaic.js`, головки `img/heads.webp` и `heads.json` — `tools/portret_flowers.cjs`, картинки — `tools/portret_shots.cjs`, проверка — `tools/check_portret.mjs`).
«Кольцо в розах» — там же, `public/kolco/` (предложение: бархатная коробочка, кольцо или серьги, вопрос и ответ в WhatsApp; `?k=…`; порядок списков и `WORDS` в `codec.js` не менять, новое — в конец;
камень с честным ходом луча — `gem.js`, украшения — `jewel.js`, коробочка и розы — `box.js`, сцена — `scene.js`, картинки — `tools/kolco_shots.cjs`, проверка — `tools/check_kolco.mjs`).
«Ёлка с именами» — там же, `public/yolka/` (3D-ёлка, на шарах имена близких, внутри каждого пожелание; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
ёлка, шары, цветы — `tree.js`, сцена — `scene.js`, картинки — `tools/yolka_shots.cjs`, проверка — `tools/check_yolka.mjs`).
«Календарь с датами» — там же, `public/kalendar/` (лист на год А4/А3 и обои на телефон на 2D-холсте, свои даты, файл для календаря телефона; `?k=…`; порядок `STYLES` в `codec.js` не менять, новое — в конец;
рисование — `page.js`, цветы и цвета берёт из `toi/`, картинки — `tools/kalendar_shots.cjs`, проверка — `tools/check_kalendar.mjs`).
«Атлас цветов» — там же, `public/atlas/` (22 вида в 3D в стеклянной вазе: срок, вода, месяцы, кошки, увядание по дням; адрес `?f=rose&c=red`; сведения — только `facts.js`, без цен и наличия;
сцена — `scene.js`, картинки — `tools/atlas_shots.cjs`, проверка — `tools/check_atlas.mjs`).
«Пазл с посланием» — там же, `public/pazl/` (картинка из цветов с именем и словами, 12/20/30 деталей; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
картинка и контур деталей — `picture.js`, игра — `game.js`, головки цветов из `portret/`, картинки — `tools/pazl_shots.cjs`, проверка — `tools/check_pazl.mjs`).
«Ромашка с причинами» — там же, `public/romashka/` (цветок, у которого снимают лепестки: каждый открывает строку «за что», в конце главные слова; `?k=…`; порядок списков в `codec.js` не менять, новое — в конец;
цветок и луг — `scene.js`, картинки — `tools/romashka_shots.cjs`, проверка — `tools/check_romashka.mjs`).
«Письмо в бутылке» — там же, `public/pismo/` (3D-бутылка на берегу, свиток с письмом; `?k=…`; сцена — `scene.js`, картинки — `tools/pismo_shots.cjs`, проверка — `tools/check_pismo.mjs`; списки в `codec.js` не менять, новое — в конец).
«Книжка обещаний» — там же, `public/kupony/` (отрывные купоны, оторванные помнит браузер получателя; `?k=…`; лист А4 — `sheet.js`, картинки — `tools/kupony_shots.cjs`, проверка — `tools/check_kupony.mjs`; списки в `codec.js` не менять, новое — в конец).
«Наша история» — там же, `public/istoriya/` (ветвь с датами, на каждой раскрывается цветок; `?k=…`; рисование — `branch.js`, картинки — `tools/istoriya_shots.cjs`, проверка — `tools/check_istoriya.mjs`; списки в `codec.js` не менять, новое — в конец).
«Семейное дерево» — там же, `public/derevo/` (имена близких по поколениям на цветущем дереве; `?k=…`; рисование — `tree.js`, картинки — `tools/derevo_shots.cjs`, проверка — `tools/check_derevo.mjs`; списки в `codec.js` не менять, новое — в конец).
«Газета в честь человека» — там же, `public/gazeta/` (праздничная полоса с именем; `?k=…`; порядок заметок в `texts.js` тоже не менять; своё фото только в печать, не в ссылку; полоса — `page.js`, картинки — `tools/gazeta_shots.cjs`, проверка — `tools/check_gazeta.mjs`; списки в `codec.js` не менять, новое — в конец).
«Благодарность в рамке» — там же, `public/gramota/` (лист А4 с цветочной рамкой, без гербов и печатей; `?k=…`; лист — `sheet.js`, тексты — `words.js`, картинки — `tools/gramota_shots.cjs`, проверка — `tools/check_gramota.mjs`; списки в `codec.js` не менять, новое — в конец).
«Билет на свидание» — там же, `public/bilet/` (отрывной корешок, ответ в WhatsApp, `.ics`; `?k=…`; холст — `picture.js`, картинки — `tools/bilet_shots.cjs`, проверка — `tools/check_bilet.mjs`; списки в `codec.js` не менять, новое — в конец).
«Мелодия имени» — там же, `public/melodiya/` (буква = нота, вместо нот цветы; `?k=…`; порядок `ALPHABET` в `codec.js` не менять; звук — `music.js`, картинки — `tools/melodiya_shots.cjs`, проверка — `tools/check_melodiya.mjs`; списки в `codec.js` не менять, новое — в конец).
«Бирки и карточки рассадки» — там же, `public/birki/` (печать по списку имён, имена не покидают браузер; адрес `?type=place`; лист — `sheet.js`, раскладка — `grid.js`, картинки — `tools/birki_shots.cjs`, проверка — `tools/check_birki.mjs`).
«Слова к букету» — там же, `public/slova/` (готовые тексты по поводам и открытка А6 к живым цветам; адрес `?for=mother`; тексты — только `words.js`, по пять на повод на двух языках;
открытка — `leaf.js`, цветы берёт из `toi/`, текст уходит в конструктор через `localStorage` `orkh-note`, картинки — `tools/slova_shots.cjs`, проверка — `tools/check_slova.mjs`).
«Приглашение на той» — там же, `public/toi/` (конверт с печатью → лист с датой, картой, программой и ответом гостя в WhatsApp; `?k=…`, имя гостя `?g=…`; порядок списков и `WORDS` в `codec.js` не менять, новое — в конец; карты только из списка `mapUrl`;
тексты — `texts.js`, картинка, открытка А5 и видео — `card.js`, цветы и печати — `tools/toi_flowers.cjs`, картинки — `tools/toi_shots.cjs`, проверка — `tools/check_toi.mjs`).
Общее для всех разделов: `assets/kartochka.js` + `assets/qr.js` (карточка А6 с QR в живой букет), `assets/srok.js` (подарок открывается в назначенный час, `?o=…`) и `assets/spasibo.js` (кнопка «Сказать спасибо» у получателя).
На главной: `assets/povod.js` (повод → готовые варианты, картинки `tools/povod_shots.cjs`, проверка `tools/check_povod.mjs`) и `assets/moi.js` («Мои подарки», только в браузере человека), `assets/daty.js` (дата в календарь телефона, проверка `tools/check_daty.mjs`), `assets/primerka.js` (собранный букет на своём фото, проверка `tools/check_primerka.mjs`), `assets/vopros.js` («Букет за три вопроса» → конструктор, картинки `tools/vopros_shots.cjs`, проверка `tools/check_vopros.mjs`).

Объединённый сайт `sites/orkhideya-catalog/` → orkhideya.loveslife.biz: каталог с живыми фото + 3D-конструктор + общая корзина. Товары —
`public/data/catalog.json` (`price: null` = «Цена по запросу»; `spec` — похожий букет для 3D), фото пока стоковые (`img/CREDITS.txt`), в карточках только
фото, не 3D. `flowers.js`, `scenes.js`, three, `shop.json` — symlink на первый сайт: правка там меняет оба, поднимайте `?v=` в обоих.
Админка `/admin` (PHP, `public/admin/`, инструкция внутри): правки магазина живут на сервере (`admin/storage`, `uploads`) и важнее `data/*.json`; сайт читает
их через `content.php`. Списки в `admin/lib/Dict.php` и `assets/catalog.js` держать одинаковыми. Паролей в репозитории нет, только хеш.
Логотип — по вывеске магазина, буквы из шрифта Great Vibes (`sites/orkhideya/tools/logo.py` → SVG и `data/logo.json` для 3D-баннера); обводка от руки не понравилась.
Брендбук и печатные макеты — `sites/orkhideya/brand/`, собирает `tools/brand.cjs` (не править руками).
Хостинг иногда сохраняет файл пустым: оба деплоя сверяют размеры (`sites/orkhideya/tools/ftp_verify.py`) и открывают живой сайт (`smoke.cjs`).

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
| Наш дом (miras.page.gd) | `deploy-miras.yml` | только вручную: Actions → Run workflow (`clean_slate` = false) |

- Пуш в `main` = выкладка на рабочий сайт. Пушим только проверенное: перед пушем `php artisan test`
  (тесты также гоняет `tests.yml` на каждый пуш и pull request).
- Недоделанное не пушим: держим в своей ветке или в pull request до готовности.
- Не делать `migrate:fresh` на рабочей базе; миграции на хостинге применяет `App\Support\PostDeploy`.
- Сайты `sites/*` для проверки — статический сервер или `php -S` из их `public/`; 3D «Нашего дома» проверять в браузере.
- В коммитах и коде не указывать, какая модель ИИ их писала.
