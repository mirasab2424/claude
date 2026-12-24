"""Контуры букв для «Панно с именем» → public/panno/fonts.json. Шрифты Cormorant Infant, Lobster и Yeseva One (SIL OFL): в них есть все казахские буквы.
Запуск: npm pack @fontsource/cormorant-infant @fontsource/lobster @fontsource/yeseva-one, распаковать каждый в папку с его именем;
pip install fonttools brotli uharfbuzz; python3 tools/panno_font.py папка_с_тремя_папками"""
import io, json, pathlib, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.basePen import decomposeQuadraticSegment

OUT = pathlib.Path(__file__).resolve().parent.parent / 'public/panno/fonts.json'
CYR = ''.join(map(chr, range(0x410, 0x450))) + 'Ёё'
EXT = 'ӘәҒғҚқҢңӨөҰұҮүҺһІі'
LAT = ''.join(map(chr, range(0x41, 0x5b))) + ''.join(map(chr, range(0x61, 0x7b))) + '0123456789.,!?-–—&\'’()«»+:'

def one(name, style='400-normal'):
    glyphs, kern = {}, {}
    for part, chars in (('cyrillic', CYR + EXT), ('cyrillic-ext', EXT), ('latin', LAT)):
        f = TTFont(next(pathlib.Path(sys.argv[1]).glob(f'{name}/package/files/{name}-{part}-{style}.woff2'))); f.flavor = None; raw = io.BytesIO(); f.save(raw)
        hf, gs, order, cmap, k = hb.Font(hb.Face(raw.getvalue())), f.getGlyphSet(), f.getGlyphOrder(), f.getBestCmap(), 1000 / f['head'].unitsPerEm
        def shape(t):
            b = hb.Buffer(); b.add_str(t); b.guess_segment_properties(); hb.shape(hf, b); return b
        mine = [c for c in chars if ord(c) in cmap and c not in glyphs]
        n = lambda v: str(round(v * k))
        for c in mine:
            b, d, dx = shape(c), [], 0
            for i, p in zip(b.glyph_infos, b.glyph_positions):
                pen = DecomposingRecordingPen(gs); gs[order[i.codepoint]].draw(pen); q = lambda a: n(a[0] + dx) + ' ' + n(a[1])
                for op, a in pen.value:
                    if op in ('moveTo', 'lineTo'): d.append(('M' if op == 'moveTo' else 'L') + q(a[0]))
                    elif op == 'qCurveTo': d += ['Q' + q(x) + ' ' + q(y) for x, y in decomposeQuadraticSegment(a)]
                    elif op == 'curveTo': d.append('C' + ' '.join(map(q, a)))
                dx += p.x_advance
            glyphs[c] = [round(dx * k), ''.join(d)]
        for a in mine:
            for c in mine:
                v = round(sum(p.x_advance for p in shape(a + c).glyph_positions) * k) - glyphs[a][0] - glyphs[c][0]
                if abs(v) > 7: kern[a + c] = v
    miss = [c for c in CYR + EXT + LAT if c not in glyphs]; print(name, len(glyphs), 'букв,', len(kern), 'пар; нет:', ''.join(miss))
    return {'glyphs': glyphs, 'kern': kern}

OUT.write_text(json.dumps({'italic': one('cormorant-infant', '700-italic'), 'script': one('lobster'), 'serif': one('yeseva-one')}, ensure_ascii=False, separators=(',', ':')))
print(OUT, OUT.stat().st_size // 1024, 'КБ')
