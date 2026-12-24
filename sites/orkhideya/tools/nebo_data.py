#!/usr/bin/env python3
"""Звёзды для «Неба этого дня»: python3 tools/nebo_data.py <папка data из npm-пакета d3-celestial> -> public/nebo/stars.json и milky.webp.
Каталог: d3-celestial, © 2015 Olaf Frohn, лицензия BSD 3-Clause (public/nebo/LICENSE-d3-celestial.txt)."""
import base64, json, pathlib, struct, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
src, out = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent / '../public/nebo'
load = lambda f: json.loads((src / f).read_text())['features']
# звезда: прямое восхождение u16, склонение i16, величина u8, цвет u8
rows = []
for f in load('stars.6.json'):
    ra, de = f['geometry']['coordinates']; m = f['properties']['mag']; bv = float(f['properties']['bv'] or 0.6)
    rows.append((m, struct.pack('<HhBB', round((ra % 360) / 360 * 65536) % 65536, round(de / 90 * 32767), max(0, min(255, round((m + 2) * 30))), max(0, min(255, round((bv + 0.5) * 90))))))
rows.sort(key=lambda r: r[0])
lines = {f['id']: [[c for p in l for c in (round(p[0] % 360, 2), round(p[1], 2))] for l in f['geometry']['coordinates']] for f in load('constellations.lines.json')}
names = []
for f in load('constellations.json'):
    p = f['properties']; ra, de = f['geometry']['coordinates']; names.append([f['id'], p['ru'], round(ra % 360, 1), round(de, 1), int(p['rank']), lines.pop(f['id'], [])])
(out / 'stars.json').write_text(json.dumps({'stars': base64.b64encode(b''.join(r[1] for r in rows)).decode(), 'figures': names}, ensure_ascii=False, separators=(',', ':')))
# Млечный Путь: пять слоёв яркости -> мягкая карта, x — прямое восхождение 0..360, y — склонение 90..-90
W, H = 2048, 1024; total = Image.new('L', (W * 2, H), 0)
for i, f in enumerate(load('mw.json')):
    m = Image.new('1', (W * 2, H), 0)
    for ring in (r for poly in f['geometry']['coordinates'] for r in poly):  # чётное-нечётное: полоса между двумя краями, дырки остаются дырками
        pts, prev, off = [], None, 0
        for ra, de in ring:
            x = ra % 360
            if prev is not None: off += 360 if x - prev < -180 else -360 if x - prev > 180 else 0
            prev = x; pts.append((x + off, (90 - de) / 180 * H))
        if abs(pts[0][0] - pts[-1][0]) > 180: pts += [(pts[-1][0], -5), (pts[0][0], -5)]  # край опоясывает всё небо: закрываем через северный полюс
        one = Image.new('1', (W * 2, H), 0); d = ImageDraw.Draw(one)
        for s in (-720, -360, 0, 360, 720): d.polygon([((x + s) / 360 * W, y) for x, y in pts], fill=1)
        m = ImageChops.logical_xor(m, one)
    m = m.convert('L')
    m = m.filter(ImageFilter.GaussianBlur([26, 15, 11, 8, 6][i])); total = ImageChops.add(total, Image.eval(m, lambda v: int(v * 0.2)))
half = Image.new('L', (W, H)); half.paste(total.crop((W, 0, W + W // 2, H)), (0, 0)); half.paste(total.crop((W // 2, 0, W, H)), (W // 2, 0))
half.resize((1024, 512), 1).save(out / 'milky.webp', quality=80); print((out / 'stars.json').stat().st_size, (out / 'milky.webp').stat().st_size, len(rows), len(names))
