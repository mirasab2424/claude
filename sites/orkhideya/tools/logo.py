"""Логотип магазина → img/logo.svg, logo-white.svg, mark.svg и data/logo.json (контуры для 3D-баннера).
«рхидея» — Great Vibes (SIL OFL): самый похожий на вывеску открытый шрифт, утолщён и поставлен прямее; «О» с листьями построена по ровным кривым.
Запуск: npm pack @fontsource/great-vibes, распаковать, pip install shapely fonttools brotli uharfbuzz;
python3 tools/logo.py путь/great-vibes-cyrillic-400-normal.woff2"""
import io, json, math, pathlib, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely import affinity
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
FINE = 0.12  # точность контуров

def bez(*p, n=40):
    """Кривая Безье любой степени."""
    out = []
    for k in range(n + 1):
        t, q = k / n, list(p)
        while len(q) > 1: q = [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b in zip(q, q[1:])]
        out.append(q[0])
    return out

def word(font, text, size, bold):
    f = TTFont(font); f.flavor = None; raw = io.BytesIO(); f.save(raw)
    hf = hb.Font(hb.Face(raw.getvalue())); buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(hf, buf)
    gs, names, k, x, parts = f.getGlyphSet(), f.getGlyphOrder(), size / f['head'].unitsPerEm, 0, []
    for i, p in zip(buf.glyph_infos, buf.glyph_positions):
        pen = DecomposingRecordingPen(gs); gs[names[i.codepoint]].draw(pen); rings, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'curveTo': cur += bez(cur[-1], *a, n=24)[1:]
            elif op == 'qCurveTo':
                pts = list(a)
                for j, c in enumerate(pts[:-1]):
                    e = pts[-1] if j == len(pts) - 2 else ((c[0] + pts[j + 1][0]) / 2, (c[1] + pts[j + 1][1]) / 2); cur += bez(cur[-1], c, e, n=16)[1:]
            elif op in ('closePath', 'endPath') and len(cur) > 2: rings.append(cur)
        area = lambda r: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1])) / 2
        main = max(rings, key=lambda r: abs(area(r))); sign = area(main) > 0
        g = unary_union([Polygon(r).buffer(0) for r in rings if (area(r) > 0) == sign])
        for r in rings:
            if (area(r) > 0) != sign: g = g.difference(Polygon(r).buffer(0))
        parts.append(affinity.affine_transform(g, [k, 0, 0, -k, (x + p.x_offset) * k, -p.y_offset * k])); x += p.x_advance + (52 / k if not i.cluster else 0)  # «р» и «х» чуть разводим, иначе сливаются
    return affinity.affine_transform(unary_union(parts), [0.95, 0.2, 0, 1, 0, 0]).buffer(bold, 24)  # наклон меньше, как на вывеске

def sweep(path, width):
    pts = [Point(*path(i / 160)).buffer(max(width(i / 160), 0.5) / 2, 24) for i in range(161)]
    return unary_union([a.union(b).convex_hull for a, b in zip(pts, pts[1:])])
def arc(cx, cy, rx, ry, a0, a1, tilt=7):
    def at(t):
        a, r = math.radians(a0 + (a1 - a0) * t), math.radians(tilt); x, y = rx * math.cos(a), ry * math.sin(a)
        return cx + x * math.cos(r) - y * math.sin(r), cy + x * math.sin(r) + y * math.cos(r)
    return at
ease = lambda t: t * t * (3 - 2 * t)
blade = lambda a, l1, l2, b, r1, r2: Polygon(bez(a, l1, l2, b) + bez(b, r1, r2, a)).buffer(0)

# «О»: кольцо с сужением, верхняя дуга и большой лист с двумя прорезями
C = (448, 905)
ring = [sweep(arc(*C, 186, 288, -50, 196), lambda t: 58 * ease(min(1, t / 0.4)) * (1 - 0.35 * ease(max(0, (t - 0.6) / 0.4)))),
        sweep(arc(C[0] + 16, C[1] - 20, 200, 318, 190, 322), lambda t: 44 * (1 - ease(max(0, (t - 0.3) / 0.7)))),
        blade((432, 272), (300, 400), (228, 640), (262, 905), (372, 800), (458, 560))]
ring[2] = ring[2].union(blade((262, 905), (225, 800), (250, 700), (300, 640), (330, 720), (290, 820)))
slits = [blade((352, 470), (312, 540), (285, 620), (292, 700), (330, 640), (352, 560)), blade((390, 566), (364, 620), (342, 662), (344, 700), (372, 668), (392, 616)),
         sweep(arc(C[0], C[1], 174, 274, 172, 104), lambda t: 7 * math.sin(math.pi * t) ** 0.6)]  # две прорези и линия по внутреннему краю
RING = unary_union(ring).difference(unary_union(slits)).buffer(1.5, 24).buffer(-1.5, 24)
# листья как на вывеске: белая кайма, зелёная пластина, белая прожилка от основания
LEAVES = [blade((235, 684), (190, 760), (210, 850), (265, 904), (302, 830), (286, 750)), blade((470, 690), (365, 700), (325, 790), (326, 856), (400, 845), (440, 765)), blade((309, 876), (270, 930), (270, 1012), (293, 1024), (320, 1012), (326, 930))]
VEINS = [sweep(lambda t, p=p: bez(*p, n=160)[round(t * 160)], lambda t, w=w: w * (1 - t) + 1) for *p, w in [((265, 906), (258, 850), (245, 782), 16), ((326, 858), (368, 812), (402, 748), 21), ((293, 1026), (288, 985), (299, 925), 13)]]
EDGES = [l.buffer(8, 24) for l in LEAVES]
BLOOMS = [(556, 420, 232, 0, 0), (706, 512, 204, 14, 0.5), (786, 634, 148, 30, 0.8)]  # центр, размах, наклон, разворот
BUDS = [(752, 722, 68, -14), (812, 762, 54, 12), (764, 792, 42, -10), (792, 826, 34, 5)]

polys = lambda g: list(g.geoms) if hasattr(g, 'geoms') else [g]
if __name__ == '__main__':
    w = word(sys.argv[1], 'рхидея', 1010, 6.5); bx = w.bounds
    WORD = affinity.translate(w, 640 - bx[0], 1180).simplify(FINE); RING = RING.simplify(FINE); LEAVES = [l.simplify(FINE) for l in LEAVES]; EDGES = [l.simplify(FINE) for l in EDGES]
    x0, y0, x1, y1 = unary_union([WORD, RING, *EDGES]).bounds
    cx, cy, k = (x0 + x1) / 2, (y0 + y1) / 2, 10 / (x1 - x0)
    P = lambda c: [[round((x - cx) * k, 4), round((cy - y) * k, 4)] for x, y in list(c)[:-1]]
    F = lambda g: [[P(p.exterior.coords)] + [P(i.coords) for i in p.interiors if Polygon(i).area > 12] for p in polys(g)]
    data = {'w': 10, 'h': round((y1 - y0) * k, 3), 'word': F(WORD), 'ring': F(RING), 'leaves': [F(l) for l in LEAVES], 'edges': [F(l)[0] for l in EDGES], 'veins': [F(v.simplify(FINE))[0] for v in VEINS],
            'blooms': [[round((x - cx) * k, 3), round((cy - y) * k, 3), round(d * k, 3), a, t] for x, y, d, a, t in BLOOMS],
            'buds': [[round((x - cx) * k, 3), round((cy - y) * k, 3), round(d * k, 3), a] for x, y, d, a in BUDS]}
    (ROOT / 'data/logo.json').write_text(json.dumps(data, separators=(',', ':')))
    d = lambda g: ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in list(r.coords)[:-1]) + 'Z' for p in polys(g) for r in [p.exterior, *p.interiors])
    petal = lambda a, l, w, fill: f'<path transform="rotate({a})" d="M0 0C{-w:.1f} {-l * .35:.1f} {-w:.1f} {-l:.1f} 0 {-l:.1f}C{w:.1f} {-l:.1f} {w:.1f} {-l * .35:.1f} 0 0Z" fill="{fill}"/>'
    def bloom(x, y, D, a, t):
        r = D / 2; sx = 1 - t * 0.32
        body = ''.join(petal(q, r * .95, r * .42, '#e58aa6') for q in (0, 128, -128)) + ''.join(petal(q, r * 1.02, r * .82, '#ef9db6') for q in (-78, 78))
        lip = petal(180, r * .55, r * .3, '#a3224f') + f'<circle r="{r * .11:.1f}" cy="{r * .04:.1f}" fill="#f7d9a0"/>'
        return f'<g transform="translate({x:.1f} {y:.1f}) rotate({a}) scale({sx:.2f} 1)">{body}{lip}</g>'
    fl = ''.join(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{D * .42:.1f}" ry="{D * .54:.1f}" transform="rotate({a} {x:.1f} {y:.1f})" fill="#e58aa6"/>' for x, y, D, a in BUDS) + ''.join(bloom(*b) for b in reversed(BLOOMS))
    pad = 14; vb = f'{x0 - pad:.0f} {y0 - pad:.0f} {x1 - x0 + 2 * pad:.0f} {y1 - y0 + 2 * pad:.0f}'
    leafs, edges, veins = (''.join(d(l) for l in g) for g in (LEAVES, EDGES, VEINS))
    for name, ink, leaf in (('logo', '#4a0d3a', '#5f9c80'), ('logo-white', '#fff', '#7fb39a')):
        (ROOT / f'img/{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Орхидея"><path fill="{ink}" fill-rule="evenodd" d="{d(RING)}"/><path fill="{ink}" fill-rule="evenodd" d="{d(WORD)}"/><path fill="#fff" d="{edges}"/><path fill="{leaf}" d="{leafs}"/><path fill="#fff" d="{veins}"/>{fl}</svg>\n')
    gx0, gy0, gx1, gy1 = unary_union([RING, *EDGES, *[Point(x, y).buffer(D * .5) for x, y, D, *_ in BLOOMS]]).bounds
    q = max(gx1 - gx0, gy1 - gy0) * 1.12; mx, my = (gx0 + gx1 - q) / 2, (gy0 + gy1 - q) / 2
    (ROOT / 'img/mark.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{mx:.0f} {my:.0f} {q:.0f} {q:.0f}"><rect x="{mx:.0f}" y="{my:.0f}" width="{q:.0f}" height="{q:.0f}" rx="{q * .2:.0f}" fill="#4a0d3a"/><path fill="#fff" fill-rule="evenodd" d="{d(RING)}"/><path fill="#fff" d="{edges}"/><path fill="#7fb39a" d="{leafs}"/><path fill="#fff" d="{veins}"/>{fl}</svg>\n')
    print(vb, 'h', data['h'], {n: (ROOT / n).stat().st_size for n in ('data/logo.json', 'img/logo.svg')})
