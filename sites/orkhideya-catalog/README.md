# «Орхидея», каталог — orkhideya.loveslife.biz

Спокойный каталог букетов: категории, поиск, фильтры, карточка букета (`#p=id`), корзина и заявка в WhatsApp. Статика, ru/kz.
Второй вариант сайта магазина; первый, с 3D-конструктором, — `sites/orkhideya`.

- `public/data/catalog.json` — товары. `price: null` → «Цена по запросу» (цены не выдумываем); `available: false` → «Нет в наличии»;
  `flowers`/`pack` — ключи словаря `W` в `app.js`; `photos` — одно или несколько фото 5:6 (900×1080 WebP).
- Фото сейчас стоковые (Unsplash, источники в `public/img/CREDITS.txt`), на сайте это подписано. Когда поставим фото магазина: `stock: false`.
  3D-изображения здесь не использовать — владелец хочет живые фотографии.
- `public/data/shop.json` — ссылка на общий файл контактов `sites/orkhideya/public/data/shop.json`.
- Пока `demo: true`, на сайте есть пометка, в `index.html` стоит `noindex`.

Деплой: `.github/workflows/deploy-orkhideya-catalog.yml` (собирает `dist`, сверяет файлы на FTP, открывает живой сайт).
