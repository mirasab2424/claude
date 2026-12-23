# «Орхидея», каталог — orkhideya.loveslife.biz

Спокойный каталог букетов: категории, поиск, фильтры, карточка букета (`#p=id`), корзина и заявка в WhatsApp. Статика, ru/kz.
Второй вариант сайта магазина; первый, с 3D-конструктором, — `sites/orkhideya`.

- `public/data/catalog.json` — товары. `price: null` → «Цена по запросу» (цены не выдумываем); `available: false` → «Нет в наличии»;
  `photos: ["img/…webp"]` заменяет картинку-пример настоящими фото. `spec` — состав, по нему же строится картинка.
- `public/data/shop.json` — ссылка на общий файл контактов `sites/orkhideya/public/data/shop.json`.
- `tools/render.cjs [id …]` — картинки-примеры из 3D-моделей первого сайта.
- Пока `demo: true`, на сайте есть пометка, в `index.html` стоит `noindex`.

Деплой: `.github/workflows/deploy-orkhideya-catalog.yml` (собирает `dist`, сверяет файлы на FTP, открывает живой сайт).
