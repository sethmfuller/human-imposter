#!/usr/bin/env python3
"""Makes dist/assets/surfaces/ from photographs by Poly Haven (polyhaven.com, all CC0).

    python3 tools/pack_surfaces.py CACHE_DIR [name ...]

Needs numpy and Pillow. Downloads what CACHE_DIR does not have yet. For each surface it writes
  name-c.webp  colour, evened out to the average that the game's tints expect
  name-n.webp  normals (OpenGL)
  name-r.webp  red: cavities, green: roughness around one half
and leaves.webp (twigs put together from single leaves) and clouds.webp (red: how much cloud, green: how bright).
"""
import os
import sys
import urllib.request

import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'dist', 'assets', 'surfaces')
BASE = 'https://dl.polyhaven.org/file/ph-assets/'
# name: (source, average colour, how much of the photograph's own colour stays, contrast, size)
SURFACES = {
    'road': ('asphalt_04', (142, 142, 144), .5, 1.5, 1024),
    'pave': ('concrete_pavement', (192, 188, 179), .7, 1.25, 1024),
    'concrete': ('white_plaster_02', (200, 196, 186), .5, 1.0, 1024),
    'paint': ('painted_plaster_wall', (229, 226, 219), .5, .6, 1024),
    'brick': ('red_brick', (190, 183, 175), .7, 1.05, 1024),
    'block': ('marble_01', (216, 210, 198), .9, 1.25, 1024),
    'grass': ('leafy_grass', (128, 142, 92), .55, .8, 1024),
    'wood': ('oak_veneer_01', (203, 184, 154), .8, 1.1, 1024),
    'planks': ('wood_floor', (192, 172, 142), .8, 1.2, 1024),
    'roof': ('grey_roof_01', (165, 160, 153), .7, .85, 1024),
    'marble': ('white_marble', (228, 225, 219), .8, 1, 1024),
    'corrugated': ('corrugated_iron_02', (200, 202, 199), .6, 1.1, 512),
    'gravel': ('gravel_floor', (150, 146, 138), .6, 1, 1024),
    'rock': ('rock_face', (162, 153, 145), .6, 1.1, 1024),
    'bark': ('bark_brown_02', (196, 188, 176), .6, .9, 1024),
    'fabric': ('rough_linen', (218, 216, 212), .3, 1.6, 512),
}

# The player's clothes, for dist/assets/you/cloth-name.webp. name: (source, how much light and dark there is in it, how strong its relief is)
CLOTH = {
    'jersey': ('cotton_jersey', .05, .09),
    'sweat': ('jogging_melange', .08, .09),
    'weave': ('rough_linen', .06, .10),
    'denim': ('denmin_fabric_02', .13, .13),
    'wool': ('poly_wool_herringbone', .10, .12),
    'leather': ('fabric_leather_02', .06, .11),
}


def fetch(cache, path):
    name = os.path.join(cache, os.path.basename(path))
    if not os.path.exists(name):
        os.makedirs(cache, exist_ok=True)
        with urllib.request.urlopen(BASE + path, timeout=120) as r, open(name + '.part', 'wb') as f:
            f.write(r.read())
        os.rename(name + '.part', name)
    return name


def texture(cache, source, kind):
    return Image.open(fetch(cache, f'Textures/jpg/1k/{source}/{source}_{kind}_1k.jpg')).convert('RGB')


lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
to8 = lambda v: (np.clip(v, 0, 1) * 255 + .5).astype(np.uint8)


def write(name, a, quality):
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(a).save(os.path.join(OUT, name + '.webp'), quality=quality, method=6)


def surface(cache, name):
    source, mean, own, contrast, size = SURFACES[name]
    small = lambda im: im.resize((size, size), Image.LANCZOS) if im.width != size else im
    c = lin(np.asarray(small(texture(cache, source, 'diff')), float) / 255)
    grey = c @ (.2126, .7152, .0722)
    ratio = own * c / c.mean((0, 1)) + (1 - own) * (grey / grey.mean())[..., None]
    c = np.maximum(ratio, 1e-4) ** contrast
    c *= lin(np.array(mean) / 255) / c.mean((0, 1))
    c = np.where(c > .8, .8 + .2 * np.tanh((c - .8) / .2), c)  # highlights fade out instead of being cut off
    write(name + '-c', to8(srgb(c)), 82)
    try:
        n = texture(cache, source, 'nor_gl')
    except OSError:  # polished stone has none: it is flat
        n = Image.new('RGB', (size, size), (128, 128, 255))
    write(name + '-n', np.asarray(small(n)), 88)
    arm = np.asarray(small(texture(cache, source, 'arm')), float) / 255
    rough = np.clip(arm[..., 1] / arm[..., 1].mean() * .5, 0, 1)
    cavities = arm[..., 0] if arm[..., 0].mean() > .3 else np.ones(rough.shape)  # some have none, which is not black
    write(name + '-r', to8(np.dstack([cavities, rough, np.zeros_like(rough)])), 80)


def cloth(cache, name, size=512):
    """Red and green: relief (normals), blue: light and dark around one half. The colour is the player's choice."""
    source, tone, relief = CLOTH[name]
    small = lambda im: np.asarray(im.resize((size, size), Image.LANCZOS), float) / 255
    c = lin(small(texture(cache, source, 'diff'))) @ (.2126, .7152, .0722)
    f = np.fft.fft2(c)  # no large patches: they would be seen again and again
    k = np.hypot(*np.meshgrid(np.fft.fftfreq(size) * size, np.fft.fftfreq(size) * size))
    c = np.fft.ifft2(f * np.where(k == 0, 1, 1 - .75 * np.exp(-(k / 7) ** 2))).real / c.mean()
    n = small(texture(cache, source, 'nor_gl'))[..., :2]
    n = n - n.mean((0, 1))
    out = np.dstack([.5 + n * relief / n.std(), .5 + (c - 1) * tone / c.std()])
    path = os.path.join(OUT, '..', 'you', f'cloth-{name}.webp')
    Image.fromarray(to8(out)).save(path, quality=88, method=6)


def leaves(cache, size=1024):
    """A twig seen from above: leaves along stems that start in the middle."""
    base = 'Models/{0}/1k/island_tree_01/island_tree_01_leaves_{1}_1k.{0}'
    c = Image.open(fetch(cache, base.format('jpg', 'diff'))).convert('RGB')
    a = Image.open(fetch(cache, base.format('png', 'alpha'))).convert('L')
    # Bits of neighbouring leaves are cut off by the crops below; the paper round the leaves is black.
    a = Image.fromarray(np.where(np.asarray(c).max(2) > 26, np.asarray(a), 0).astype(np.uint8))
    sheet = Image.merge('RGBA', (*c.split(), a))
    # Each leaf points up, its foot at the bottom.
    u = c.width / 216
    single = [sheet.crop([round(v * u) for v in b]) for b in ((4, 4, 32, 86), (36, 6, 74, 85), (78, 8, 106, 80), (111, 8, 141, 78), (148, 6, 178, 90), (3, 133, 40, 210), (45, 124, 78, 216), (91, 130, 122, 215))]
    rng = np.random.default_rng(5)
    out = Image.new('RGBA', (size, size))
    L = []
    for s in range(11):
        way = s / 11 * 2 * np.pi + rng.uniform(-.25, .25)
        for k in range(11):
            d = (.03 + k * .036) * size
            L.append((d, way + rng.uniform(-.05, .05), (1 if k % 2 else -1) * rng.uniform(.5, 1.1)))
    for d, way, turn in sorted(L, key=lambda q: -q[0]):  # the outer ones lie lowest
        leaf = single[rng.integers(len(single))]
        h = size * rng.uniform(.125, .175)
        w = max(8, int(leaf.width / leaf.height * h * 1.15))
        leaf = leaf.resize((w, int(h)), Image.LANCZOS)
        shade = rng.uniform(.68, 1.12)
        r, g, b, al = leaf.split()
        leaf = Image.merge('RGBA', [x.point(lambda v: min(255, int(v * shade))) for x in (r, g, b)] + [al])
        # Turn it round its foot.
        pad = Image.new('RGBA', (int(h) * 2,) * 2)
        pad.paste(leaf, (int(h) - w // 2, 0))
        ang = way + turn
        pad = pad.rotate(-np.degrees(ang), Image.BICUBIC)
        x, y = size / 2 + np.sin(way) * d, size / 2 - np.cos(way) * d
        out.alpha_composite(pad, (int(np.clip(x - h, 0, size - pad.width)), int(np.clip(y - h, 0, size - pad.height))))
    q = np.asarray(out, float) / 255
    al = q[..., 3]
    c = lin(q[..., :3])
    mean = (c * al[..., None]).sum((0, 1)) / al.sum()
    grey = c @ (.2126, .7152, .0722)
    c = (.6 * c / mean + .4 * (grey / (mean @ (.2126, .7152, .0722)))[..., None]) * lin(np.array([196, 198, 168]) / 255)
    # No dark seams: outside the leaves the picture has their average colour.
    c = np.where(al[..., None] > .02, c, lin(np.array([170, 172, 140]) / 255))
    write('leaves', to8(np.dstack([srgb(np.clip(c, 0, 1)), al])), 84)


def read_hdr(path):
    d = open(path, 'rb').read()
    head = d.index(b'\n\n') + 2
    end = d.index(b'\n', head)
    _, h, _, w = d[head:end].split()
    h, w, p = int(h), int(w), end + 1
    b = np.frombuffer(d, np.uint8)
    out = np.empty((h, 4, w), np.uint8)
    for y in range(h):
        p += 4
        for k in range(4):
            x = 0
            while x < w:
                n = int(b[p])
                if n > 128:
                    out[y, k, x:x + n - 128] = b[p + 1]
                    x += n - 128
                    p += 2
                else:
                    out[y, k, x:x + n] = b[p + 1:p + 1 + n]
                    x += n
                    p += 1 + n
    e = out[:, 3].astype(float)
    return np.moveaxis(out[:, :3].astype(float), 1, 2) * np.exp2(e - 136)[..., None]


def clouds(cache, source='kloofendal_48d_partly_cloudy_puresky'):
    """The upper half of a sky, split into cloud and how bright it is, so that the game can light it at any hour."""
    c = read_hdr(fetch(cache, f'HDRIs/hdr/4k/{source}_4k.hdr'))
    c = c[:c.shape[0] // 2]
    lum = c @ (.2126, .7152, .0722)
    h, w = lum.shape
    ratio = c[..., 0] / np.maximum(c[..., 2], 1e-6)
    clear = np.percentile(ratio, 12, axis=1)
    clear = np.convolve(np.pad(clear, 40, 'edge'), np.ones(81) / 81, 'valid')[:, None]  # hazier towards the horizon
    cover = np.clip((ratio - clear - .05) / np.maximum(.88 - clear, .12), 0, 1)
    # The sun is not part of the clouds: put sky from the opposite side in its place.
    sy, sx = np.unravel_index(np.argmax(lum), lum.shape)
    yy, xx = np.mgrid[0:h, 0:w]
    dx = np.minimum(abs(xx - sx), w - abs(xx - sx)) * np.sin((yy + .5) / h * np.pi / 2)
    m = np.clip(1.6 - np.hypot(dx, yy - sy) / (w * .045), 0, 1)
    m = m * m * (3 - 2 * m)
    cover = cover * (1 - m) + np.roll(cover, w // 2, 1) * m
    lum = lum * (1 - m) + np.roll(lum, w // 2, 1) * m
    lit = np.clip(lum / np.percentile(lum[cover > .5], 97), 0, 1) ** .8
    a = to8(np.dstack([cover, lit, np.zeros_like(lit)]))
    write('clouds', a, 86)


if __name__ == '__main__':
    cache, names = sys.argv[1], sys.argv[2:] or [*SURFACES, *CLOTH, 'leaves', 'clouds']
    for n in names:
        if n in CLOTH:
            cloth(cache, n)
            print('cloth', n)
            continue
        {'leaves': leaves, 'clouds': clouds}.get(n, lambda c: surface(c, n))(cache)
        print(n, *(f'{f} {os.path.getsize(os.path.join(OUT, f)) // 1024} kB' for f in sorted(os.listdir(OUT)) if f.startswith(n)))
