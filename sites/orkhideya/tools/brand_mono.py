"""Одноцветный логотип и знак (штамп, гравировка, плёнка): из public/img/logo.svg в brand/logo. Лепестки разделены просветами, белых заливок нет.
python3 tools/brand_mono.py   (нужен shapely)"""
import math, pathlib, re
from shapely import affinity as A
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
root = pathlib.Path(__file__).parent.parent
svg = (root / 'public/img/logo.svg').read_text()
GAP = 5


def poly(d):
    """Контуры из M/L/C/Z с правилом even-odd."""
    out = Polygon()
    for sub in re.findall(r'M[^M]+', d):
        pts, cur = [], None
        for cmd, args in re.findall(r'([MLCQZ])([^MLCQZ]*)', sub):
            v = [float(x) for x in re.findall(r'-?\d+\.?\d*', args)]
            if cmd in 'ML':
                for i in range(0, len(v), 2):
                    cur = (v[i], v[i + 1]); pts.append(cur)
            elif cmd == 'C':
                for i in range(0, len(v), 6):
                    p = [cur, (v[i], v[i + 1]), (v[i + 2], v[i + 3]), (v[i + 4], v[i + 5])]
                    pts += [tuple(sum(c * q[k] for c, q in zip(((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3), p)) for k in (0, 1)) for t in (j / 24 for j in range(1, 25))]
                    cur = p[3]
            elif cmd == 'Q':
                raise SystemExit('Q не поддерживается')
        if len(pts) > 3:
            out = out.symmetric_difference(Polygon(pts).buffer(0))
    return out


plain = [poly(d) for d in re.findall(r'<path fill="[^"]+"(?: fill-rule="evenodd")? d="([^"]+)"/>', svg)][:5]
ring, word, edges, leaves, veins = plain
flowers = Polygon()


def lay(shape):
    global flowers
    flowers = flowers.difference(shape.buffer(GAP)).union(shape)


for m in re.finditer(r'<ellipse cx="([\d.-]+)" cy="([\d.-]+)" rx="([\d.-]+)" ry="([\d.-]+)" transform="rotate\(([\d.-]+)', svg):
    x, y, rx, ry, a = map(float, m.groups()); lay(A.rotate(A.scale(Point(x, y).buffer(1, 48), rx, ry), a, origin=(x, y)))
for m in re.finditer(r'<g transform="translate\(([\d.-]+) ([\d.-]+)\) rotate\(([\d.-]+)\) scale\(([\d.-]+) 1\)"[^>]*>(.*?)</g>', svg, re.S):
    x, y, a, sx = map(float, m.groups()[:4]); place = lambda s: A.translate(A.rotate(A.scale(s, sx, 1, origin=(0, 0)), a, origin=(0, 0)), x, y)
    for r, d in re.findall(r'<path transform="rotate\(([\d.-]+)\)" d="([^"]+)"', m[5]):
        lay(place(A.rotate(poly(d), float(r), origin=(0, 0))))
    r, cy = re.search(r'<circle r="([\d.]+)" cy="([\d.]+)"', m[5]).groups()
    flowers = flowers.difference(place(Point(0, float(cy)).buffer(float(r) * .9, 24)))
o = unary_union([ring.difference(edges), leaves.difference(veins)]).difference(flowers.buffer(GAP * 2)).union(flowers)
full = o.union(word.difference(flowers.buffer(GAP * 2)))


def path(g):
    polys = [p for p in getattr(g, 'geoms', [g]) if p.area > 20]
    return ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in r.coords[:-1]) + 'Z' for p in polys for r in (p.exterior, *p.interiors))


for name, g in (('logo', full), ('znak', o)):
    x0, y0, x1, y1 = g.bounds
    for tone, c in (('temnyj', '#4a0d3a'), ('belyj', '#ffffff')):
        (root / f'brand/logo/{name}-odnocvetnyj-{tone}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.1f} {y0:.1f} {x1 - x0:.1f} {y1 - y0:.1f}"><path fill="{c}" fill-rule="evenodd" d="{path(g)}"/></svg>\n')
print('ok', full.bounds, o.bounds)
