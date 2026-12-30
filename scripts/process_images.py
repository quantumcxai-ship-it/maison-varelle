"""Grades, crops and exports every photograph to public/images, and writes src/data/images.json.
Usage: python scripts/process_images.py <folder with downloaded sources> <folder with search metadata>
One shared grade gives photographs by different authors a single visual identity."""
import sys, json, glob, re, os, html
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

# name: (source id, crop box as fractions l,t,r,b, exposure, alt text)
F = (0, 0, 1, 1)
IMAGES = json.load(open(os.path.join(os.path.dirname(__file__), 'images.config.json'), encoding='utf-8'))
WIDTHS = [640, 1100, 1800]
OUT = 'public/images'

def grade(im, exposure):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    mx, mn = a.max(2), a.min(2); d = mx - mn + 1e-6
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    def band(c, w):
        x = np.abs((h - c + 180) % 360 - 180); return np.clip(1 - x / w, 0, 1) ** .6
    keep = .90 - .42 * band(110, 60) - .62 * band(215, 70) - .55 * band(300, 50)
    lum = (a @ np.array([.3, .59, .11], np.float32))[..., None]
    a = lum + (a - lum) * keep[..., None]
    a = np.clip(a * exposure, 0, 1.4)
    a = a / (1 + np.clip(a - .8, 0, 1) * .45)
    a = a + .07 * (a - .5) * (1 - np.abs(2 * a - 1))
    l = (a @ np.array([.3, .59, .11], np.float32))[..., None]
    shadow = np.array([.030, .018, .008]) * (1 - l) ** 2
    tint = np.array([1.025, .995, .925])
    return Image.fromarray((np.clip(a * tint + shadow, 0, 1) * 255).astype('uint8'))

def run(item):
    name, c, src = item
    path = f"{src}/{c['src']}"
    im = Image.open(path).convert('RGB'); w, h = im.size
    l, t, r, b = c.get('crop', F)
    im = im.crop((int(l*w), int(t*h), int(r*w), int(b*h)))
    if c.get('mirror'): im = im.transpose(Image.FLIP_LEFT_RIGHT)
    if not c.get('graded'): im = grade(im, c.get('exposure', 1.0))
    W, H = im.size; widths = []
    for tw in c.get('widths', WIDTHS):
        tw2 = min(tw, W)
        if tw2 in widths: continue
        widths.append(tw2)
        im.resize((tw2, round(H*tw2/W)), Image.LANCZOS).save(f'{OUT}/{name}-{tw2}.webp', quality=c.get('q', 78), method=5)
    col = '#%02x%02x%02x' % im.resize((1, 1), Image.BOX).getpixel((0, 0))
    return name, dict(w=W, h=H, widths=widths, alt=c['alt'], color=col)

def clean(s): return re.sub(r'[\s\ufffd]+', ' ', html.unescape(re.sub('<[^>]+>', '', s or ''))).strip()

if __name__ == '__main__':
    src, meta = sys.argv[1:3]
    os.makedirs(OUT, exist_ok=True)
    recs = {}
    for f in glob.glob(f'{meta}/m/*.json'):
        for x in json.load(open(f)): recs[x['id']] = x
    recs.update(json.load(open(f'{meta}/db.json')))
    with ProcessPoolExecutor(4) as ex:
        done = dict(ex.map(run, [(n, c, src) for n, c in IMAGES.items()]))
    for n, c in IMAGES.items():
        r = recs[c['id']]
        done[n]['credit'] = dict(title=clean(r['title']).replace('File:', '').rsplit('.', 1)[0], by=clean(r['by']) or 'Unknown',
            licence=r['lic'].upper() if r['id'][0] == 'o' else r['lic'], licenceUrl=r['licurl'], source=r['page'].split('?utm')[0])
    json.dump(done, open('src/data/images.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(len(done), 'images', sum(os.path.getsize(f) for f in glob.glob(OUT+'/*'))//1024, 'KB')
