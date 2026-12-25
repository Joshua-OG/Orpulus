"""Draws every logo file in brand/logo from one definition (needs fonttools and brotli).
   python tools/brand/make.py            then: node tools/brand/export.js"""
import math, os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUT = 'brand/logo'; os.makedirs(OUT, exist_ok=True)
INDIGO, INDIGO_LIGHT, INK, PAPER = '#4F46E5', '#818CF8', '#0F172A', '#F1F5F9'

def ring(r, w, left, right):
    """A ring gauge with a slot sawn straight through it for the scale."""
    n = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'); R, q = r + w / 2, r - w / 2; h = lambda k, x: math.sqrt(k * k - (x - 100) ** 2)
    a, b, c, d = h(R, left), h(q, left), h(R, right), h(q, right)
    return (f'<path d="M{left} {n(100 - a)}A{R:g} {R:g} 0 1 0 {left} {n(100 + a)}V{n(100 + b)}A{q:g} {q:g} 0 1 1 {left} {n(100 - b)}Z'
            f'M{right} {n(100 - c)}A{R:g} {R:g} 0 0 1 {right} {n(100 + c)}V{n(100 + d)}A{q:g} {q:g} 0 0 0 {right} {n(100 - d)}Z" fill="%s"/>')

def mark(c, accent, small=False):
    """Full mark for 48 px and up. The small one has fewer, thicker ticks."""
    if small:
        s = ring(83, 21, 101, 128) % c + f'<path d="M114.500 8v184" stroke="{c}" stroke-width="10"/><path d="M119 54h17M119 146h17" stroke="{c}" stroke-width="10"/><path d="M119 100h36" stroke="{accent}" stroke-width="16"/>'
    else:
        t = ''.join(f'M118 {100 + k * 9.5:g}h{17 if k % 2 == 0 else 10}' for k in range(-7, 8) if k)
        s = ring(86, 15, 107, 126) % c + f'<path d="M116.500 7v186" stroke="{c}" stroke-width="5"/><path d="{t}" stroke="{c}" stroke-width="3.400"/><path d="M118 100h30" stroke="{accent}" stroke-width="8.500"/>'
    return s.replace('.500', '.5').replace('.400', '.4')

font = instantiateVariableFont(TTFont('fonts/space-grotesk.woff2'), {'wght': 600}); glyphs, cmap, upm = font.getGlyphSet(), font.getBestCmap(), font['head'].unitsPerEm
def word(text, size, x, y, c, track=-0.012):
    s, d = size / upm, ''
    for ch in text:
        g = cmap[ord(ch)]; pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); glyphs[g].draw(TransformPen(pen, (s, 0, 0, -s, x, y))); d += pen.getCommands(); x += glyphs[g].width * s + track * size
    return f'<path d="{d}" fill="{c}"/>', x - track * size

def svg(w, h, body, title='Orpulus'): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" role="img"><title>{title}</title>{body}</svg>\n'
def put(name, s): open(f'{OUT}/{name}.svg', 'w').write(s)

for name, c, a in (('dark-background', PAPER, INDIGO_LIGHT), ('light-background', INK, INDIGO), ('white', '#FFFFFF', '#FFFFFF'), ('black', '#000000', '#000000')):
    put(f'orpulus-mark-{name}', svg(200, 200, mark(c, a)))
    put(f'orpulus-mark-small-{name}', svg(200, 200, mark(c, a, True)))
    w, end = word('Orpulus', 150, 252, 152, c); put(f'orpulus-logo-{name}', svg(math.ceil(end) + 4, 200, mark(c, a) + w))
    w, end = word('Orpulus', 96, 0, 0, c); W = 360; w, _ = word('Orpulus', 96, (W - end) / 2, 312, c); put(f'orpulus-logo-stacked-{name}', svg(W, 340, f'<g transform="translate(80 8)">{mark(c, a)}</g>' + w))
put('orpulus-app-icon', svg(512, 512, f'<rect width="512" height="512" rx="112" fill="#0B0F1A"/><g transform="translate(86 86) scale(1.7)">{mark(PAPER, INDIGO_LIGHT, True)}</g>'))
put('orpulus-app-icon-indigo', svg(512, 512, f'<rect width="512" height="512" rx="112" fill="{INDIGO}"/><g transform="translate(86 86) scale(1.7)">{mark("#FFFFFF", "#FFFFFF", True)}</g>'))
# favicon: follows the browser's light or dark theme
f = mark('currentColor', INDIGO_LIGHT, True)
open('favicon.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-28 -28 256 256"><rect x="-28" y="-28" width="256" height="256" rx="56" fill="#0B0F1A"/><g color="{PAPER}">{f}</g></svg>\n')
print(len(os.listdir(OUT)), 'files')
