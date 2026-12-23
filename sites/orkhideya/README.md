# «Орхидея» — orkhideya.likesyou.org

Сайт цветочного магазина в Таразе. Статика без сборщика, языки: русский и казахский (переключатель, `?lang=kz`).

- `public/data/shop.json` — контакты и готовые идеи букетов. Пустые поля вне демо-режима не показываются. Впишите `whatsapp`,
  и кнопка «Скопировать заявку» станет «Отправить в WhatsApp». Факты о магазине не выдумываем.
- `demo: true` показывает в подвале пометку о демо-версии. Когда магазин всё подтвердит: `demo: false` и убрать
  `<meta name="robots" content="noindex">` в `public/index.html`.
- `public/assets/flowers.js` — цветы, зелень, упаковка и букет, построенные формулами (Three.js), без внешних моделей и фото.
- `public/assets/scenes.js` — ветка на первом экране и сцена конструктора; `app.js` — язык, конструктор, заявка, ссылка `#b=…`.
- `tools/render.cjs` — картинки `public/img` из тех же моделей. Запускать после правок цветов или идей.
- После правок CSS/JS увеличьте `?v=` в `index.html`, `app.js` (scenes.js) и `scenes.js` (flowers.js).
- Фото магазина: `python3 tools/photos.py папка_с_фото` → `public/img/photos/*.webp` и список `photos` в `shop.json`. Видео: `video.src`.
  В демо-режиме пустые места под фото и данные подписаны, при `demo: false` они исчезают.
- `tools/smoke.cjs` после деплоя открывает живой сайт и сверяет файлы (хостинг, бывает, сохраняет файл пустым, хотя деплой успешен).

Сервер ничего не хранит: заявку посетитель сам отправляет магазину.

```bash
python3 -m http.server 8098 -d sites/orkhideya/public
```

Деплой: `.github/workflows/deploy-orkhideya.yml` → `/orkhideya.likesyou.org/htdocs/` (тот же FTP-аккаунт, секреты `FTP_*`).
