"""Фото магазина → сайт: python3 tools/photos.py папка. Ужимает в WebP, убирает EXIF (там бывает геолокация), обновляет shop.json."""
import json, pathlib, sys
from PIL import Image, ImageOps

root = pathlib.Path(__file__).resolve().parent.parent / 'public'
out = root / 'img/photos'
out.mkdir(exist_ok=True)
files = sorted(p for p in pathlib.Path(sys.argv[1]).iterdir() if p.suffix.lower() in {'.jpg', '.jpeg', '.png', '.webp'})
photos = []
for i, p in enumerate(files, 1):
    im = ImageOps.exif_transpose(Image.open(p)).convert('RGB')
    im.thumbnail((1600, 1600))
    im.save(out / f'{i:02d}.webp', quality=82)
    photos.append({'src': f'img/photos/{i:02d}.webp'})
shop = root / 'data/shop.json'
data = json.loads(shop.read_text())
data['photos'] = photos
shop.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print(len(photos), 'фото')
