# Телефон и часы

| Модуль | Что внутри |
|---|---|
| `mobile/` | телефон: «Сегодня», быстрый ввод, напоминания, виджет, обмен с сайтом; календарь, карта и итоги — экраны сайта в WebView |
| `wear/` | часы |
| `shared/` | разбор фразы, повторы, обмен телефона с часами |
| `e2e/` | проверка собранного приложения на эмуляторе с настоящим сервером |

Нужны JDK 21 и Android SDK. Проверки: `LC_ALL=C.UTF-8 ./gradlew testDebugUnitTest -Proborazzi.test.record=true` (снимки экранов — в `*/build/screens`).

Сборка: `./gradlew :mobile:assembleRelease :wear:assembleRelease`. Переменные: `PLANNER_BUILD` — номер версии, `PLANNER_SITE_URL` — адрес сайта,
`PLANNER_KEYSTORE` и `PLANNER_KEYSTORE_PASSWORD` — подпись (ключ `planner`). Телефон и часы видят друг друга только с одинаковой подписью.
Ключ в репозиторий не кладём: он в секретах `ANDROID_KEYSTORE_BASE64` и `ANDROID_KEYSTORE_PASSWORD`.

Проверка на эмуляторе — в начале `e2e/run.sh`. Всё это делает `.github/workflows/planner-android.yml`.

Обмен (`mobile/.../data/Store.kt`) повторяет правила `web/src/core/store.ts` и `sync.ts`: меняются там — менять и здесь.
Фразы и повторы проверяются на общих примерах из `contract/*-cases.json` и `contract/quick-entry.json`.
