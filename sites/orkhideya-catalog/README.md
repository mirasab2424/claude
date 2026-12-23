# «Орхидея», объединённый сайт — orkhideya.loveslife.biz

3D-орхидея на первом экране, каталог с фото (поиск, фильтры, карточка `#p=id`), 3D-конструктор (`#b=код`), общая корзина
и заявка в WhatsApp. Статика, ru/kz. Первый сайт, только с конструктором, — `sites/orkhideya`.

- `public/data/catalog.json` — товары. `price: null` → «Цена по запросу» (цены не выдумываем); `available: false` → «Нет в наличии»;
  `flowers`/`pack` — ключи словаря `W` в `catalog.js`; `photos` — одно или несколько фото 5:6 (900×1080 WebP);
  `spec` — похожий букет для кнопки «Собрать похожий в 3D», без него кнопки нет.
- Фото стоковые (Unsplash, `public/img/CREDITS.txt`), на сайте это подписано. Когда поставим фото магазина: `stock: false`.
  В карточках только живые фотографии, 3D — лишь на первом экране и в конструкторе.
- `public/assets/catalog.js` — каталог и корзина, `app.js` — язык, конструктор, сведения о магазине.
- Symlink на `sites/orkhideya/public`: `data/shop.json` (контакты, примеры букетов, `demo`), `assets/flowers.js`, `assets/scenes.js`,
  `vendor/three`, `img/branch.webp`. Деплой разворачивает их в `dist` (`cp -rL`).
- Пока магазин не подтвердил данные: `demo: true` и `noindex` в `index.html`.

Деплой: `.github/workflows/deploy-orkhideya-catalog.yml` (сверяет файлы на FTP, открывает живой сайт).
