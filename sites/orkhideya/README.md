# «Орхидея» — orkhideya.likesyou.org

Сайт цветочного магазина в Таразе. Статика без сборщика, языки: русский и казахский (переключатель, `?lang=kz`).

- `public/data/shop.json` — контакты и готовые идеи букетов. **Пустое поле на сайте не показывается.** Впишите `whatsapp`,
  и кнопка «Скопировать заявку» станет «Отправить в WhatsApp». Факты о магазине не выдумываем.
- `demo: true` показывает в подвале пометку о демо-версии. Когда магазин всё подтвердит: `demo: false` и убрать
  `<meta name="robots" content="noindex">` в `public/index.html`.
- `public/assets/flowers.js` — цветы, зелень, упаковка и букет, построенные формулами (Three.js), без внешних моделей и фото.
- `public/assets/scenes.js` — ветка на первом экране и сцена конструктора; `app.js` — язык, конструктор, заявка, ссылка `#b=…`.
- `tools/render.cjs` — картинки `public/img` из тех же моделей. Запускать после правок цветов или идей.
- После правок CSS/JS увеличьте `?v=` в `index.html`.

Сервер ничего не хранит: заявку посетитель сам отправляет магазину.

```bash
python3 -m http.server 8098 -d sites/orkhideya/public
```

Деплой: `.github/workflows/deploy-orkhideya.yml` → `/orkhideya.likesyou.org/htdocs/` (тот же FTP-аккаунт, секреты `FTP_*`).
