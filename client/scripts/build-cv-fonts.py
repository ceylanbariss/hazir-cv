"""CV önizlemesi ve PDF için yazı tiplerini üretir.

Kaynak: Liberation Sans / Liberation Serif 2.1.x (SIL OFL 1.1, ayrılmış ad "Liberation").
Alt küme alındığı için OFL gereği ad değiştirilir: "HzCv Sans", "HzCv Serif".

Neden: CV ekranda ve PDF'te aynı yazı tipiyle çizilsin, PDF'teki metin gerçek (seçilebilir,
ATS'nin okuyabileceği) metin olsun. Kerning ve bitişik harfler (GPOS/GSUB) kaldırılır; böylece
tarayıcıdaki kelime genişliği jsPDF'in hesapladığıyla birebir aynı olur.

Kullanım (fonttools + brotli gerekir):
  python3 scripts/build-cv-fonts.py /usr/share/fonts/truetype/liberation
Çıktı: public/fonts/cv/*.ttf (PDF için), *.woff2 (tarayıcı için), src/lib/cvFontCoverage.js
"""
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

SRC = sys.argv[1] if len(sys.argv) > 1 else '/usr/share/fonts/truetype/liberation'
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'fonts', 'cv')
COVERAGE_JS = os.path.join(HERE, '..', 'src', 'lib', 'cvFontCoverage.js')

UNICODES = [
    (0x20, 0x7E), (0xA0, 0x24F), (0x259, 0x259), (0x2BB, 0x2BC), (0x2C6, 0x2DD),
    (0x370, 0x3FF), (0x400, 0x4FF), (0x1E00, 0x1EFF), (0x2000, 0x206F), (0x20A0, 0x20CF),
    (0x2100, 0x214F), (0x2190, 0x21FF), (0x2212, 0x2212), (0x25A0, 0x25FF),
]

FACES = {
    'sans': ('LiberationSans', 'HzCv Sans'),
    'serif': ('LiberationSerif', 'HzCv Serif'),
}
STYLES = {
    'regular': ('Regular', 'Regular'),
    'bold': ('Bold', 'Bold'),
    'italic': ('Italic', 'Italic'),
    'bolditalic': ('BoldItalic', 'Bold Italic'),
}


def rename(font, family, style):
    full = f'{family} {style}' if style != 'Regular' else family
    ps = (family + '-' + style).replace(' ', '')
    for rec in font['name'].names:
        if rec.nameID == 1:
            rec.string = family if style in ('Regular', 'Bold', 'Italic', 'Bold Italic') else family
        elif rec.nameID == 3:
            rec.string = f'{ps};hazircv'
        elif rec.nameID == 4:
            rec.string = full
        elif rec.nameID == 6:
            rec.string = ps
        elif rec.nameID in (16, 21):
            rec.string = family
    font['name'].names = [r for r in font['name'].names if r.nameID not in (17, 22)]


def build():
    os.makedirs(OUT, exist_ok=True)
    unicodes = [u for a, b in UNICODES for u in range(a, b + 1)]
    covered = None
    for key, (src_name, family) in FACES.items():
        for style_key, (src_style, style_name) in STYLES.items():
            path = os.path.join(SRC, f'{src_name}-{src_style}.ttf')
            font = TTFont(path)
            opts = subset.Options()
            opts.layout_features = []  # kerning/ligatür yok: genişlikler jsPDF ile aynı
            opts.hinting = False
            opts.name_IDs = ['*']
            opts.name_languages = ['*']
            opts.notdef_outline = True
            opts.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'kern', 'hdmx', 'LTSH', 'VDMX']
            sub = subset.Subsetter(opts)
            sub.populate(unicodes=unicodes)
            sub.subset(font)
            rename(font, family, style_name)
            cmap = set(font.getBestCmap().keys())
            covered = cmap if covered is None else covered & cmap
            base = os.path.join(OUT, f'hzcv-{key}-{style_key}')
            font.flavor = None
            font.save(base + '.ttf')
            font.flavor = 'woff2'
            font.save(base + '.woff2')
            print(base, os.path.getsize(base + '.ttf'), os.path.getsize(base + '.woff2'))
    write_coverage(sorted(covered))


def write_coverage(points):
    ranges = []
    for p in points:
        if ranges and ranges[-1][1] == p - 1:
            ranges[-1][1] = p
        else:
            ranges.append([p, p])
    body = ',\n'.join(f'  [0x{a:04X}, 0x{b:04X}]' for a, b in ranges)
    with open(COVERAGE_JS, 'w', encoding='utf-8') as f:
        f.write('// scripts/build-cv-fonts.py tarafından üretildi; elle değiştirme.\n')
        f.write('// CV yazı tiplerinin (HzCv Sans/Serif, 4 stil) hepsinde bulunan karakterler.\n')
        f.write(f'const RANGES = [\n{body},\n];\n\n')
        f.write('export function isCovered(text) {\n')
        f.write('  for (const ch of text) {\n')
        f.write('    const cp = ch.codePointAt(0);\n')
        f.write('    let lo = 0;\n    let hi = RANGES.length - 1;\n    let ok = false;\n')
        f.write('    while (lo <= hi) {\n      const mid = (lo + hi) >> 1;\n')
        f.write('      if (cp < RANGES[mid][0]) hi = mid - 1;\n')
        f.write('      else if (cp > RANGES[mid][1]) lo = mid + 1;\n')
        f.write('      else { ok = true; break; }\n    }\n')
        f.write('    if (!ok) return false;\n  }\n  return true;\n}\n')


if __name__ == '__main__':
    build()
