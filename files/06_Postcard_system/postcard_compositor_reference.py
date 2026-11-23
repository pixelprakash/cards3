"""Postcard composer (batch item 23). Builds a unique front picture from a participant's answers.

Layers, bottom to top:
  1. Sky       : the launch painting (sun through mist), the shared world.
  2. Colour key: a soft wash in the colour pair of the jar with the most tokens (S30).
  3. Main scene: the participant's MAIN place (S15).
  4. Figures   : the MOST OFTEN group (S10) on the left, the governance style (S06) on the right.
  5. River line: the thin blue line along the bottom.
  6. Name      : the participant's name in Fraunces italic on an arc above the sun, "2040" below it.
A seed (from the session id) moves the figures and the mist a little, so two people with
the same answers still get slightly different postcards.
"""
import math, random, sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

WC = '/home/claude/wc'
F = '/home/claude/fonts/'
W, H = 1500, 1000
JAR_PAIR = {'P': ('#4F7A55', '#B9D6A2'), 'A': ('#2F5D7C', '#A9CCE0'), 'S': ('#2E7F7A', '#A9DCD2'),
            'K': ('#2D3E6E', '#F3C66B'), 'E': ('#8A4F2E', '#E8C9A0'), 'R': ('#A23D52', '#F2BCB2')}
PLACE = {'CLASS': 'classroom', 'STUDIO': 'studio', 'WORK': 'workplace', 'PUBLIC': 'public', 'HOME': 'home', 'OUT': 'outdoors', 'ONLINE': 'online'}
PEOPLE = {'ACAD': 'academic', 'PRAC': 'practitioners', 'ART': 'artists', 'COMM': 'community', 'PEER': 'fellow', 'VISIT': 'visiting', 'FAM': 'family'}
GOV = {'LEAD': 'gov_lead', 'ELECT': 'gov_elect', 'AFFECT': 'gov_affect', 'ALL': 'gov_all'}


def hexrgb(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def scene(key):
    """Option scene, cropped to its painted content, on white."""
    for d in ('scenes_hi', 'scenes_t'):
        p = f'{WC}/{d}/scene_{key}.png'
        if os.path.exists(p):
            im = Image.open(p).convert('RGB'); a = np.asarray(im).astype(int)
            ys, xs = np.where((765 - a.sum(2)) > 30)
            pad = 6
            return im.crop((max(0, xs.min() - pad), max(0, ys.min() - pad), xs.max() + pad, ys.max() + pad))
    raise FileNotFoundError(key)


def multiply(base, layer, xy, strength=.78):
    layer = Image.blend(Image.new('RGB', layer.size, (255, 255, 255)), layer, strength)
    region = base.crop((xy[0], xy[1], xy[0] + layer.width, xy[1] + layer.height))
    base.paste(ImageChops.multiply(region, layer), xy)


def soft_mask(w, h, feather=40):
    m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rectangle([feather, feather, w - feather, h - feather], fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather / 2))


def arc_text(img, text, cx, cy, r, size, color):
    """Draw text centred on an arc above (cx, cy)."""
    font = ImageFont.truetype(F + 'Fraunces-500-italic.ttf', size)
    d = ImageDraw.Draw(img)
    widths = [d.textlength(ch, font=font) for ch in text]
    total = sum(widths); ang_total = total / r
    a = -math.pi / 2 - ang_total / 2
    for ch, w in zip(text, widths):
        a_mid = a + (w / 2) / r
        x = cx + r * math.cos(a_mid); y = cy + r * math.sin(a_mid)
        tile = Image.new('RGBA', (int(size * 2), int(size * 2)), (0, 0, 0, 0))
        ImageDraw.Draw(tile).text((size, size), ch, font=font, fill=color, anchor='mm')
        tile = tile.rotate(-math.degrees(a_mid + math.pi / 2), resample=Image.BICUBIC)
        img.alpha_composite(tile, (int(x - size), int(y - size)))
        a += w / r


def resolve(answers):
    """Map stored answers to postcard layers, with the fallbacks from the S40 spec.
    answers: dict with PLC_MAIN, PEO_MAIN, PEO_chosen (list, in tap order), GOV_Q1, TOK_P..TOK_R, session_id."""
    place = answers.get('PLC_MAIN') if answers.get('PLC_MAIN') in PLACE else 'PUBLIC'
    pm = answers.get('PEO_MAIN')
    if pm == 'NONE':
        pm = next((c for c in answers.get('PEO_chosen', []) if c in PEOPLE), None)
    people = pm if pm in PEOPLE else 'PEER'
    gov = answers.get('GOV_Q1') if answers.get('GOV_Q1') in GOV else 'ALL'
    toks = [(answers.get('TOK_' + k, 0), -i, k) for i, k in enumerate('PASKER')]
    jar = max(toks)[2]
    seed = sum(ord(c) for c in str(answers.get('session_id', '1'))) % 997
    return dict(place=place, people=people, gov=gov, jar=jar, seed=seed)


def compose(name, place='PUBLIC', people='PRAC', gov='ELECT', jar='E', seed=1, out=None):
    rnd = random.Random(seed)
    sky = Image.open(f'{WC}/launch_opts/N_sun_bushes.png').convert('RGB')
    sky = sky.crop((0, 60, 1000, 727)).resize((W, H), Image.LANCZOS)
    base = sky.copy()
    # 2. colour key: soft wash in the lower half
    a, b = JAR_PAIR[jar]
    wash = Image.new('RGB', (W, H), (255, 255, 255))
    dw = ImageDraw.Draw(wash)
    for i in range(3):
        y0 = int(H * (.56 + i * .08 + rnd.uniform(-.02, .02)))
        dw.ellipse([int(-W * .1 + rnd.uniform(-60, 60)), y0, int(W * 1.1), y0 + int(H * .5)], fill=tuple(int(255 - (255 - c) * .32) for c in hexrgb(b)))
    wash = wash.filter(ImageFilter.GaussianBlur(40))
    base = ImageChops.multiply(base, wash)
    # 3. main place
    pl = scene(PLACE[place]); s = 0.95 + rnd.uniform(-.05, .05)
    pl = pl.resize((int(400 * s), int(400 * s * pl.height / pl.width)), Image.LANCZOS)
    if pl.height > 330:
        pl = pl.resize((int(pl.width * 330 / pl.height), 330), Image.LANCZOS)
    multiply(base, pl, (W // 2 - pl.width // 2 + rnd.randint(-40, 40), int(H * .885) - pl.height), .7)
    # 4. figures: most-often group (left), governance style (right)
    for key, side in ((PEOPLE[people], 0), (GOV[gov], 1)):
        im = scene(key); s = .62 + rnd.uniform(-.06, .06)
        tw = int(300 * s / .62)
        im = im.resize((tw, int(tw * im.height / im.width)), Image.LANCZOS)
        if im.height > 260:
            im = im.resize((int(im.width * 260 / im.height), 260), Image.LANCZOS)
        x = int(W * (.17 if side == 0 else .83)) - im.width // 2 + rnd.randint(-30, 30)
        multiply(base, im, (x, int(H * .90) - im.height + rnd.randint(-15, 15)))
    # 5. river line
    rl = Image.new('RGB', (W, H), (255, 255, 255)); dr = ImageDraw.Draw(rl)
    pts = [(x, int(H * .925 + 8 * math.sin(x / 90 + seed))) for x in range(0, W + 10, 10)]
    dr.line(pts, fill=(150, 185, 200), width=26)
    base = ImageChops.multiply(base, rl.filter(ImageFilter.GaussianBlur(6)))
    # 6. name on an arc, fitted to width
    img = base.convert('RGBA')
    size = 74 if len(name) <= 24 else 60 if len(name) <= 34 else 48
    arc_text(img, name, W // 2, int(H * .62), int(H * .5), size, (40, 32, 28, 235))
    d = ImageDraw.Draw(img)
    d.text((W // 2, int(H * .19)), '2040', font=ImageFont.truetype(F + 'Inter-400.ttf', 26), fill=(80, 70, 64, 220), anchor='mm')
    img = img.convert('RGB')
    if out:
        img.save(out)
    return img


EXAMPLES = [
    dict(name='University of Elsewhere', place='PUBLIC', people='PRAC', gov='ELECT', jar='E', seed=3),
    dict(name='The River Commons', place='OUT', people='COMM', gov='ALL', jar='S', seed=7),
    dict(name='Night School of Small Things', place='HOME', people='FAM', gov='AFFECT', jar='A', seed=11),
    dict(name='Kalari Labs', place='STUDIO', people='ART', gov='LEAD', jar='K', seed=5),
    dict(name='Open Field University', place='WORK', people='PEER', gov='ELECT', jar='P', seed=9),
    dict(name='Cloudbridge Learning Network', place='ONLINE', people='VISIT', gov='AFFECT', jar='R', seed=2),
]

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for i, ex in enumerate(EXAMPLES, 1):
        compose(out=f'{out}/example_{i:02d}_{ex["name"].replace(" ", "_")}.png', **ex)
    json.dump(EXAMPLES, open(f'{out}/examples.json', 'w'), indent=1)
    print('postcards ok')
