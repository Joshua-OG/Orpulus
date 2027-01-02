"""Turns the exported work instructions (one big HTML file) into instructions.html
and separate pictures in img/guide (needs pillow).

  python tools/instructions/build.py <export.html>

The wording is kept as it is. A few pictures are left out or touched up because
the page is public: see LEAVE_OUT and COVER. After a new export, look through
the pictures again: the names below belong to places in the manual.
"""
import base64, hashlib, io, os, re, sys
from PIL import Image

LEAVE_OUT = {'core', 'core-3', 'core-4'}   # sign-in settings, open security points, exact versions
COVER = {                                        # picture: boxes to paint over (x, y, w, h)
    'erp': [(562, 566, 106, 16)], 'erp-8': [(458, 144, 206, 18)],
    'start-7': [(90, 184, 76, 16)], 'moc-2': [(38, 298, 72, 17)],
}
CROP = {'core-2': (335, 100, 905, 680)}        # only the form, without the list of users behind it
OUT = 'img/guide'

src = open(sys.argv[1], encoding='utf8').read().replace('&#194;&#183;', '·').replace('Â·', '·').replace('Order · lot or machine', 'Order, lot or machine')   # the export garbles the dots in the menus
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(f'{OUT}/{f}')
known, used, dropped = {}, {}, []

def picture(fig, place):
    """One figure: save its picture and point to the file."""
    raw = base64.b64decode(re.search(r'base64,([A-Za-z0-9+/=]+)', fig).group(1)); key = hashlib.sha1(raw).hexdigest()
    if place in LEAVE_OUT: dropped.append(place); known[key] = None; return ''
    if key in known and known[key] is None: dropped.append(place); return ''
    if key not in known:
        n = used[place] = used.get(place, 0) + 1; name = place if n == 1 else f'{place}-{chr(96 + n)}'
        im = Image.open(io.BytesIO(raw)).convert('RGB'); touched = False
        for x, y, w, h in COVER.get(name, []): im.paste(im.getpixel((x + w + 4, y + h // 2)), (x, y, x + w, y + h)); touched = True
        if name in CROP: im = im.crop(CROP[name]); touched = True
        if touched: im.save(f'{OUT}/{name}.jpg', quality=88, optimize=True, progressive=True)
        else: open(f'{OUT}/{name}.jpg', 'wb').write(raw)
        known[key] = (name, *im.size)
    name, w, h = known[key]
    fig = re.sub(r'src="data:[^"]+"', f'src="img/guide/{name}.jpg"', fig)
    fig = re.sub(r'width="\d+" height="\d+"', f'width="{w}" height="{h}"', fig)
    return fig.replace('<figure>', '<figure class="phone">') if w < 700 and 'class="phone"' not in fig else fig

nav = re.search(r'(?s)<nav.*?</nav>', src).group(0); main = re.search(r'(?s)<main.*?</main>', src).group(0)
place = 'start'; parts = []
for piece in re.split(r'(<(?:section|article)[^>]*\bid="[^"]+"[^>]*>|<figure.*?</figure>)', main, flags=re.S):
    m = re.match(r'<(?:section|article)[^>]*\bid="([^"]+)"', piece)
    if m: place = m.group(1)
    parts.append(picture(piece, place) if piece.startswith('<figure') else piece)
main = ''.join(parts)
assert 'base64' not in main and 'base64' not in nav

find = re.search(r'<label for="find">.*?<input[^>]*>', nav).group(0)
toc = nav[nav.index(find) + len(find):nav.rindex('</nav>')]
page = open(os.path.join(os.path.dirname(__file__), 'page.html'), encoding='utf8').read()
open('instructions.html', 'w', encoding='utf8').write(page.replace('{{FIND}}', find).replace('{{TOC}}', toc).replace('{{MAIN}}', main.replace('<main', '<main id="main"', 1)))
print(len(os.listdir(OUT)), 'pictures,', 'left out:', dropped)
