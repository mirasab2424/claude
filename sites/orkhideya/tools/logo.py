"""Логотип с вывески магазина: обводка по выпрямленному фото → public/img/logo*.svg и public/data/logo.json (контуры для 3D).
Запуск: pip install shapely && python3 tools/logo.py"""
import json, math, pathlib
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
from shapely import affinity

ROOT = pathlib.Path(__file__).resolve().parent.parent / 'public'
KX = 1.55  # фото снято сбоку: ширину возвращаем по круглой табличке «24/7»

def spline(p, n=26):
    q = [p[0]] + list(p) + [p[-1]]; out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for k in range(n):
            t = k / n
            out.append([0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(len(b))])
    return out + [list(p[-1])]

def stroke(p, m):
    """p: (x, y, толщина) в координатах фото m; линия с переменной толщиной."""
    pts = [m(x, y) + (max(w, 1) / m.k,) for x, y, w in spline(p)]
    hull = [Point(x, y).buffer(w / 2, 10) for x, y, w in pts]
    return unary_union([a.union(b).convex_hull for a, b in zip(hull, hull[1:])])

def shape(p, m): return Polygon([m(x, y) for x, y in spline(p + [p[0]])]).buffer(0)

class M:  # координаты увеличенного снимка → общие
    def __init__(s, k, dx, dy): s.k, s.dx, s.dy = k, dx, dy
    def __call__(s, x, y): return (s.dx + x / s.k, s.dy + y / s.k)
O, W = M(1000 / 650, 0, 0), M(1.52, 400, 550)

word = [
    # р
    [(203, 425, 26), (180, 560, 50), (138, 790, 56), (97, 1020, 56), (52, 1325, 34)],
    [(160, 640, 40), (205, 520, 44), (268, 445, 50), (306, 520, 50), (308, 640, 48), (285, 800, 50), (240, 960, 36)],
    [(140, 800, 40), (155, 920, 48), (195, 1000, 52), (250, 1012, 54), (310, 965, 44), (350, 880, 20)],
    # х
    [(350, 655, 16), (368, 540, 34), (418, 448, 48), (446, 540, 50), (455, 690, 52), (466, 870, 50), (485, 985, 50), (512, 1022, 54), (556, 985, 48), (596, 840, 50)],
    [(340, 1042, 18), (372, 960, 36), (428, 830, 42), (478, 700, 42), (535, 590, 38), (592, 428, 18)],
    # и
    [(684, 425, 22), (666, 560, 52), (620, 740, 54), (596, 880, 50), (600, 1000, 50), (630, 1040, 50), (680, 990, 46), (735, 830, 50), (800, 600, 54), (834, 430, 20)],
    [(800, 600, 54), (762, 780, 56), (738, 930, 50), (745, 1030, 50), (782, 1062, 50), (832, 1010, 46), (885, 870, 46)],
    # д
    [(1100, 530, 40), (1045, 470, 56), (985, 570, 56), (925, 740, 58), (900, 900, 56), (908, 1030, 54), (950, 1090, 54), (1015, 1040, 50), (1070, 890, 50), (1105, 700, 50)],
    [(985, 298, 14), (1010, 205, 46), (1060, 148, 56), (1112, 205, 54), (1134, 320, 52), (1130, 480, 54), (1112, 680, 58), (1115, 830, 50)],
    # е
    [(1160, 800, 40), (1190, 836, 40), (1240, 858, 50), (1295, 760, 52), (1322, 620, 50), (1275, 492, 52), (1205, 570, 54), (1160, 720, 60), (1138, 880, 62), (1158, 1030, 56), (1222, 1105, 54), (1300, 1050, 50), (1360, 940, 48), (1402, 822, 20)],
    # я
    [(1402, 822, 20), (1384, 930, 46), (1366, 1050, 48), (1396, 1130, 50), (1462, 1080, 50), (1545, 950, 48), (1612, 810, 50), (1648, 640, 50), (1592, 505, 52), (1512, 610, 54), (1494, 740, 56), (1525, 860, 54), (1600, 870, 54), (1628, 930, 50), (1594, 1030, 52), (1600, 1130, 50), (1642, 1158, 48), (1700, 1090, 46), (1742, 980, 38), (1752, 885, 14)],
]
ring = [
    [(430, 428, 2), (392, 540, 44), (345, 660, 58), (305, 830, 60), (276, 980, 58), (262, 1110, 50), (256, 1260, 40), (254, 1400, 28), (266, 1530, 30), (302, 1660, 38), (368, 1775, 48), (450, 1826, 52), (530, 1782, 50), (598, 1650, 50), (638, 1460, 40), (636, 1300, 38), (598, 1150, 28), (530, 1030, 2)],
    [(425, 450, 2), (398, 600, 44), (378, 740, 44), (345, 880, 50), (318, 1010, 46), (290, 1140, 30), (270, 1230, 10)],
    [(402, 640, 20), (404, 780, 34), (400, 880, 36), (378, 990, 40), (346, 1120, 42), (322, 1240, 44), (306, 1370, 34), (300, 1470, 8)],
    [(322, 1240, 40), (362, 1090, 40), (418, 992, 40), (500, 936, 38), (580, 966, 34), (630, 1046, 20), (660, 1112, 2)],
    [(310, 1330, 16), (322, 1470, 22), (345, 1610, 26), (408, 1752, 12)],
]
leaves = [
    [(236, 1062), (212, 1170), (222, 1290), (262, 1382), (284, 1262), (264, 1130)],
    [(470, 1062), (396, 1096), (344, 1190), (326, 1312), (388, 1268), (436, 1170)],
    [(312, 1348), (280, 1430), (278, 1545), (300, 1545), (318, 1440)],
]
# орхидеи: центр, размах, поворот (градусы), разворот в сторону
blooms = [(572, 655, 350, 0, 0), (724, 800, 310, 14, 0.5), (800, 985, 220, 30, 0.8)]
buds = [(752, 1108, 104, -14), (812, 1178, 84, 12), (752, 1212, 64, -10), (786, 1262, 52, 5)]
slit = [(356, 726), (326, 850), (300, 975), (280, 1064), (328, 965), (350, 850)]  # прорезь между листьями

SL = -0.055  # строка на фото чуть сползает вниз
fix = lambda g: affinity.affine_transform(g, [KX, 0, SL * KX, 1, 0, 0])
WORD = fix(unary_union([stroke(s, W) for s in word])).buffer(5).buffer(-9).buffer(4).simplify(0.18)
RING = fix(unary_union([stroke(s, O) for s in ring]).difference(shape(slit, O))).buffer(1.2).buffer(-1.2).simplify(0.18)
LEAVES = [fix(shape(s, O)).simplify(0.35) for s in leaves]
pt = lambda x, y: (O(x, y)[0] * KX, O(x, y)[1] + SL * KX * O(x, y)[0])
BLOOMS = [(*pt(x, y), d / O.k, a, t) for x, y, d, a, t in blooms]
BUDS = [(*pt(x, y), d / O.k, a) for x, y, d, a in buds]

polys = lambda g: list(g.geoms) if hasattr(g, 'geoms') else [g]
if __name__ == '__main__':
    x0, y0, x1, y1 = unary_union([WORD, RING, *LEAVES]).bounds
    y0 = min(y0, BLOOMS[0][1] - BLOOMS[0][2] * 0.5); cx, cy, k = (x0 + x1) / 2, (y0 + y1) / 2, 10 / (x1 - x0)
    P = lambda c: [[round((x - cx) * k, 3), round((cy - y) * k, 3)] for x, y in list(c)[:-1]]
    F = lambda g: [[P(p.exterior.coords)] + [P(i.coords) for i in p.interiors if Polygon(i).area > 12] for p in polys(g)]
    data = {'w': 10, 'h': round((y1 - y0) * k, 3), 'word': F(WORD), 'ring': F(RING), 'leaves': [F(l)[0] for l in LEAVES],
            'blooms': [[round((x - cx) * k, 3), round((cy - y) * k, 3), round(d * k, 3), a, t] for x, y, d, a, t in BLOOMS],
            'buds': [[round((x - cx) * k, 3), round((cy - y) * k, 3), round(d * k, 3), a] for x, y, d, a in BUDS]}
    (ROOT / 'data/logo.json').write_text(json.dumps(data, separators=(',', ':')))
    d = lambda g: ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in list(r.coords)[:-1]) + 'Z' for p in polys(g) for r in [p.exterior, *p.interiors])
    petal = lambda a, l, w, fill: f'<path transform="rotate({a})" d="M0 0C{-w} {-l * .35} {-w} {-l} 0 {-l}C{w} {-l} {w} {-l * .35} 0 0Z" fill="{fill}"/>'
    def bloom(x, y, D, a, t):
        r = D / 2; sx = 1 - t * 0.32
        body = ''.join(petal(q, r * .95, r * .42, '#e58aa6') for q in (0, 128, -128)) + ''.join(petal(q, r * 1.02, r * .82, '#ef9db6') for q in (-78, 78))
        lip = petal(180, r * .55, r * .3, '#a3224f') + f'<circle r="{r * .11:.1f}" cy="{r * .04:.1f}" fill="#f7d9a0"/>'
        return f'<g transform="translate({x:.1f} {y:.1f}) rotate({a}) scale({sx:.2f} 1)">{body}{lip}</g>'
    fl = ''.join(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{D * .42:.1f}" ry="{D * .54:.1f}" transform="rotate({a} {x:.1f} {y:.1f})" fill="#e58aa6"/>' for x, y, D, a in BUDS) + ''.join(bloom(*b) for b in reversed(BLOOMS))
    pad = 14; vb = f'{x0 - pad:.0f} {y0 - pad:.0f} {x1 - x0 + 2 * pad:.0f} {y1 - y0 + 2 * pad:.0f}'
    for name, ink, leaf in (('logo', '#4a0d3a', '#4f9a6c'), ('logo-white', '#fff', '#7dbb94')):
        (ROOT / f'img/{name}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="Орхидея"><path fill="{ink}" fill-rule="evenodd" d="{d(RING)}{d(WORD)}"/><path fill="{leaf}" d="{"".join(d(l) for l in LEAVES)}"/>{fl}</svg>\n')
    # знак для иконки: «О» с цветами
    gx0, gy0, gx1, gy1 = unary_union([RING, *LEAVES, *[Point(x, y).buffer(D * .5) for x, y, D, *_ in BLOOMS]]).bounds
    q = max(gx1 - gx0, gy1 - gy0) * 1.12; mx, my = (gx0 + gx1 - q) / 2, (gy0 + gy1 - q) / 2
    (ROOT / 'img/mark.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{mx:.0f} {my:.0f} {q:.0f} {q:.0f}"><rect x="{mx:.0f}" y="{my:.0f}" width="{q:.0f}" height="{q:.0f}" rx="{q * .2:.0f}" fill="#4a0d3a"/><path fill="#fff" fill-rule="evenodd" d="{d(RING)}"/><path fill="#7dbb94" d="{"".join(d(l) for l in LEAVES)}"/>{fl}</svg>\n')
    print(vb, {n: (ROOT / n).stat().st_size for n in ('data/logo.json', 'img/logo.svg')})
