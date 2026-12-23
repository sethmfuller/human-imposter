#!/usr/bin/env python3
"""Paints the pictures that hang in the city: python3 tools/paint_pictures.py

Each picture is composed from simple shapes and then painted over with brush strokes, large ones first, that follow the direction of the
composition. The result is one sheet of 4 by 4 pictures, dist/assets/art/paintings.webp; dist/art.js names them in the same order.
Needs numpy and Pillow. All pictures are our own; nothing is copied from a photograph or a scan.
"""
import math, os, random, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 1024          # size at which a picture is painted
CELL = 512        # size in the sheet


def rgb(h):
    return (h >> 16 & 255, h >> 8 & 255, h & 255)


class Board:
    """Composition: colours, and which way the brush goes at each place."""

    def __init__(self, seed, base=0x888888, angle=0.0):
        self.im = Image.new('RGB', (N, N), rgb(base))
        self.d = ImageDraw.Draw(self.im)
        self.ang = np.full((N, N), angle, np.float32)
        self.r = random.Random(seed)

    def p(self, pts):
        return [(x * N, y * N) for x, y in pts]

    def poly(self, c, pts):
        self.d.polygon(self.p(pts), fill=rgb(c))

    def dot(self, c, x, y, a, b=None):
        b = b or a
        self.d.ellipse([(x - a) * N, (y - b) * N, (x + a) * N, (y + b) * N], fill=rgb(c))

    def line(self, c, pts, w):
        q = self.p(pts)
        self.d.line(q, fill=rgb(c), width=max(1, int(w * N)), joint='curve')
        for x, y in (q[0], q[-1]):
            k = w * N / 2
            self.d.ellipse([x - k, y - k, x + k, y + k], fill=rgb(c))

    def rect(self, c, x0, y0, x1, y1):
        self.d.rectangle([x0 * N, y0 * N, x1 * N, y1 * N], fill=rgb(c))

    def grad(self, stops, y0=0.0, y1=1.0):
        """Upright gradient over [y0, y1]."""
        for y in range(int(y0 * N), int(y1 * N)):
            t = (y / N - y0) / (y1 - y0) * (len(stops) - 1)
            i = min(int(t), len(stops) - 2)
            a, b = rgb(stops[i]), rgb(stops[i + 1])
            self.d.line([(0, y), (N, y)], fill=tuple(int(a[k] + (b[k] - a[k]) * (t - i)) for k in range(3)))

    def flow(self, f, y0=0.0, y1=1.0):
        """f(x, y) gives the direction of the brush, in radians."""
        ys, xs = np.mgrid[0:N, 0:N] / N
        a = f(xs, ys).astype(np.float32)
        m = (ys >= y0) & (ys <= y1)
        self.ang[m] = a[m]


def swirl(cx, cy):
    return lambda x, y: np.arctan2(y - cy, x - cx) + math.pi / 2


def waves(f=9, a=.5):
    return lambda x, y: a * np.sin(x * f + y * 5)


def curve(a, c, b, n=24):
    return [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * c[1] + t * t * b[1]) for t in (i / n for i in range(n + 1))]


# ---------- What is on them ----------
def alien(b, x, y, s, skin, dark, eye=0x15181c, look=0.0):
    """A head with feelers, s high."""
    for k in (-1, 1):
        b.line(dark, curve((x + k * .10 * s, y - .42 * s), (x + k * .16 * s, y - .72 * s), (x + k * .30 * s, y - .80 * s)), .022 * s)
        b.dot(dark, x + k * .31 * s, y - .81 * s, .042 * s)
    b.dot(skin, x, y - .12 * s, .36 * s, .40 * s)
    b.poly(skin, [(x - .33 * s, y - .02 * s), (x + .33 * s, y - .02 * s), (x + .12 * s, y + .42 * s), (x - .12 * s, y + .42 * s)])
    b.dot(skin, x, y + .36 * s, .13 * s, .09 * s)
    for k in (-1, 1):
        b.dot(eye, x + (k * .16 + look * .05) * s, y - .06 * s, .10 * s, .13 * s)
        b.dot(0xf2f2e6, x + (k * .16 + look * .05 - .03) * s, y - .11 * s, .025 * s)
    b.line(dark, curve((x - .07 * s, y + .27 * s), (x, y + .30 * s), (x + .07 * s, y + .27 * s)), .014 * s)


def two_moons(b):
    b.grad([0x14285a, 0x2a56a0, 0x5f93c0, 0xc9c98a], 0, .72)
    b.flow(lambda x, y: np.sin(x * 7 + np.cos(y * 6) * 2) * .9 + .2, 0, .72)
    for x, y, r in ((.22, .20, .085), (.80, .15, .125), (.50, .33, .05), (.36, .10, .035), (.62, .11, .03), (.10, .42, .04), (.92, .40, .045), (.58, .47, .03)):
        for k, c in ((1.9, 0x6f9fc4), (1.45, 0xb9c98f), (1, 0xf3dc78)):
            b.dot(c, x, y, r * k)
        b.dot(0xfff4c4, x, y, r * .55)
        ys, xs = np.mgrid[0:N, 0:N] / N
        m = np.hypot(xs - x, ys - y) < r * 2.1
        b.ang[m] = swirl(x, y)(xs, ys)[m]
    b.poly(0x23406a, [(0, .66), (.2, .58), (.45, .65), (.7, .56), (1, .64), (1, 1), (0, 1)])
    for i in range(17):
        x, w, h = i / 17 + b.r.random() * .02, .035 + b.r.random() * .04, .08 + b.r.random() * .20
        b.rect(b.r.choice([0x17233d, 0x22375a, 0x2c4468]), x, .84 - h, x + w, 1)
        for j in range(int(h / .035)):
            if b.r.random() < .6:
                b.rect(0xf0c04a, x + .010, .86 - h + j * .035, x + .022, .872 - h + j * .035)
    b.poly(0x101c1c, [(.04, 1), (.08, .60), (.12, .30), (.15, .55), (.21, 1)])


def pearl(b):
    b.dot(0x20251f, .5, .5, .8)
    b.flow(lambda x, y: x * 2 - y, 0, 1)
    b.poly(0x8a6a2c, [(.16, 1), (.26, .78), (.45, .70), (.62, .72), (.86, 1)])
    b.poly(0xe9dfc4, [(.36, .73), (.60, .73), (.58, .80), (.38, .79)])
    b.poly(0x6fa06a, [(.42, .60), (.58, .60), (.60, .76), (.40, .76)])
    alien(b, .50, .47, .66, 0x9cc48a, 0x5f8a58, look=-.6)
    b.poly(0x2f62a8, [(.25, .33), (.34, .19), (.50, .135), (.67, .19), (.76, .33), (.62, .275), (.50, .26), (.38, .275)])
    b.poly(0xe2c45a, [(.64, .17), (.80, .24), (.85, .56), (.78, .66), (.74, .42)])
    b.dot(0xe8ecec, .705, .565, .030)
    b.dot(0xffffff, .697, .556, .012)


def wave(b):
    b.grad([0xe0cfa4, 0xe9dfc2, 0xcfd4c4], 0, .8)
    b.dot(0xd8604a, .73, .22, .07)
    b.poly(0x51688a, [(.52, .62), (.66, .44), (.80, .62)])
    b.poly(0xf4f1e6, [(.615, .50), (.66, .44), (.705, .50), (.68, .52), (.655, .50), (.635, .52)])
    b.rect(0x2f5a86, 0, .62, 1, 1)
    big = curve((0, .95), (.06, .30), (.36, .16), 30) + curve((.36, .16), (.60, .14), (.62, .36), 24)
    b.poly(0x23487a, big + curve((.62, .36), (.46, .26), (.40, .44), 20) + curve((.40, .44), (.36, .76), (.70, .82), 20) + [(.7, 1), (0, 1)])
    for i in range(5):
        k = i * .055
        b.line(0x7fa8c4 if i % 2 else 0x3a6a9c, curve((.03 + k, .95), (.08 + k, .36 + k * .8), (.36, .24 + k * .9), 24), .016)
    for i in range(70):
        t = i / 69
        x, y = curve((.10, .44), (.20, .10), (.40, .15), 69)[i] if t < 2 else (0, 0)
        b.dot(0xf6f4ea, x + b.r.uniform(-.02, .03), y + b.r.uniform(-.03, .02), b.r.uniform(.008, .022))
        x, y = curve((.40, .15), (.60, .14), (.63, .37), 69)[i]
        b.dot(0xf6f4ea, x + b.r.uniform(-.02, .03), y + b.r.uniform(-.02, .035), b.r.uniform(.008, .024))
    b.poly(0x8a5a34, [(.62, .76), (.90, .72), (.86, .80), (.68, .82)])
    b.line(0x5a3a24, [(.76, .75), (.76, .60)], .010)
    alien(b, .72, .70, .09, 0x9cc48a, 0x5f8a58)
    alien(b, .81, .69, .09, 0xb9a0d0, 0x7a5a98)
    b.poly(0x2f5f94, curve((0, .90), (.3, .78), (.6, .90)) + curve((.6, .90), (.8, .98), (1, .84)) + [(1, 1), (0, 1)])
    b.line(0xf2f1e6, curve((0, .90), (.3, .78), (.6, .90)) + curve((.6, .90), (.8, .98), (1, .84)), .012)
    b.flow(lambda x, y: np.arctan2(y - .42, x - .46) + math.pi / 2, .12, .9)


def sunflowers(b):
    b.rect(0xd9c878, 0, 0, 1, 1)
    b.rect(0xc99a3c, 0, .74, 1, 1)
    b.flow(waves(5, .6))
    b.poly(0xe6dcae, [(.36, .60), (.64, .60), (.70, .76), (.62, .92), (.38, .92), (.30, .76)])
    b.poly(0xb98a3c, [(.31, .74), (.69, .74), (.70, .77), (.62, .92), (.38, .92), (.30, .77)])
    F = [(.50, .24, .12), (.28, .30, .105), (.72, .29, .11), (.38, .46, .10), (.62, .47, .105), (.19, .50, .085), (.82, .50, .085), (.50, .60, .08)]
    for x, y, r in F:
        b.line(0x5f7a3a, [(x, y), (.5, .66)], .014)
    for x, y, r in F:
        n = 18
        for i in range(n):
            a = i * math.tau / n + b.r.random() * .2
            u, v = math.cos(a), math.sin(a)
            b.poly(b.r.choice([0xf0b428, 0xe39a1c, 0xf6cf50]), [(x + v * r * .22, y - u * r * .22), (x + u * r * 1.25, y + v * r * 1.25), (x - v * r * .22, y + u * r * .22)])
        b.dot(0x6a3f1c, x, y, r * .52)
        b.dot(0x8a5a24, x - r * .08, y - r * .08, r * .28)
        ys, xs = np.mgrid[0:N, 0:N] / N
        m = np.hypot(xs - x, ys - y) < r * 1.2
        b.ang[m] = np.arctan2(ys - y, xs - x)[m]


def wheat(b):
    b.grad([0x3f78b4, 0x86b4d0, 0xdfe2c8], 0, .5)
    b.flow(lambda x, y: .8 * np.sin(x * 6 + y * 9), 0, .5)
    for x, y, r in ((.25, .16, .12), (.42, .12, .09), (.72, .22, .13), (.88, .16, .08)):
        b.dot(0xf2efdf, x, y, r, r * .5)
    b.poly(0x5f7fa0, [(0, .5), (.2, .40), (.45, .48), (.7, .38), (1, .47), (1, .55), (0, .55)])
    b.poly(0x6d9048, [(0, .52), (.4, .48), (1, .52), (1, .62), (0, .62)])
    b.rect(0xe0ae3a, 0, .58, 1, 1)
    for i in range(260):
        x, y = b.r.random(), .60 + b.r.random() * .4
        b.line(b.r.choice([0xf2c95a, 0xc98a24, 0xf6dc86]), [(x, y), (x + .02, y - .05)], .006)
    b.flow(lambda x, y: -1.25 + .3 * np.sin(x * 8), .56, 1)
    b.poly(0xc9925a, [(.44, 1), (.70, 1), (.555, .72), (.60, .58), (.585, .58), (.52, .72)])
    for x, h in ((.80, .52), (.88, .40)):
        b.poly(0x1f4030, [(x - .06, .66), (x - .045, .66 - h * .5), (x, .66 - h), (x + .045, .66 - h * .5), (x + .06, .66)])
    b.rect(0xf0e6d2, .14, .46, .26, .55)
    b.poly(0xb5503a, [(.12, .465), (.20, .395), (.28, .465)])


def lilies(b):
    b.grad([0x3f6f80, 0x5f94a0, 0x7f9fb8, 0x4a6f90], 0, 1)
    for i in range(60):
        x, y = b.r.random(), b.r.random()
        b.dot(b.r.choice([0x6f9f7a, 0x9fb8c8, 0xa890b8, 0x3a6070]), x, y, .05 + .07 * b.r.random(), .02)
    b.line(0x4f7f5a, curve((-.05, .30), (.5, .02), (1.05, .30)), .045)
    b.line(0x86ac74, curve((-.05, .275), (.5, -.01), (1.05, .275)), .012)
    for i in range(12):
        x = .04 + i * .083
        b.line(0x4f7f5a, [(x, .30 - .5 * x * (1 - x)), (x, .20 - .5 * x * (1 - x))], .009)
    for i in range(26):
        y = .36 + (i / 26) ** 1.2 * .60
        x, r = b.r.random(), .03 + .075 * (y - .25)
        b.dot(b.r.choice([0x5f8f4a, 0x7faa58, 0x487a50]), x, y, r * 1.5, r * .55)
        if b.r.random() < .75:
            for k in range(7):
                b.dot(b.r.choice([0xf2d4dc, 0xffffff, 0xe59ab0]), x + (k - 3) * r * .16, y - r * (.35 - abs(k - 3) * .07), r * .13, r * .26)
            b.dot(0xf2c04a, x, y - r * .25, r * .12)


def blocks(b):
    b.rect(0xf0ede2, 0, 0, 1, 1)
    b.rect(0xc8321f, .36, 0, 1, .56)
    b.rect(0x1f4a9c, 0, .70, .33, 1)
    b.rect(0xeec32c, .86, .84, 1, 1)
    b.rect(0x9cc48a, 0, .22, .33, .43)
    for q in ((.33, 0, .365, 1), (0, .56, 1, .595), (0, .19, .33, .225), (0, .41, .33, .445), (.83, .56, .865, 1), (.83, .81, 1, .845)):
        b.rect(0x14161a, *q)


def fields(b):
    b.rect(0x7a2418, 0, 0, 1, 1)
    b.rect(0xe27a26, .09, .07, .91, .44)
    b.rect(0xe9b03a, .10, .49, .90, .68)
    b.rect(0x3a1420, .09, .73, .91, .94)
    b.im = b.im.filter(ImageFilter.GaussianBlur(14))


def rings(b):
    b.rect(0xd9c9a4, 0, 0, 1, 1)
    P = [0xc8442c, 0xe9a83a, 0x2f6a8a, 0x8fb06a, 0x5a3a6a, 0xf0e4c8, 0xd9788a, 0x1f3f4a]
    for i in range(4):
        for j in range(4):
            x, y = (i + .5) / 4, (j + .5) / 4
            b.rect(b.r.choice(P), i / 4, j / 4, (i + 1) / 4, (j + 1) / 4)
            q = b.r.sample(P, 4)
            for k, c in enumerate(q):
                b.dot(c, x + b.r.uniform(-.004, .004), y, .115 - k * .029)
            ys, xs = np.mgrid[0:N, 0:N] / N
            m = np.hypot(xs - x, ys - y) < .12
            b.ang[m] = swirl(x, y)(xs, ys)[m]


def fruit(b):
    b.grad([0x3a4a44, 0x5a6a5a, 0x4a4438], 0, .6)
    b.rect(0x8a5a34, 0, .60, 1, 1)
    b.poly(0xeae4d4, [(.05, .74), (.40, .60), (.95, .66), (.88, .86), (.60, .80), (.50, 1), (.30, .86), (.10, .92)])
    b.poly(0xb9b8b0, [(.50, 1), (.60, .80), (.64, .82), (.58, 1)])
    b.poly(0x4a7a94, [(.70, .66), (.66, .48), (.71, .34), (.70, .24), (.82, .24), (.81, .34), (.86, .48), (.82, .66)])
    b.line(0x4a7a94, curve((.82, .30), (.95, .34), (.85, .50)), .020)
    b.line(0x9cc4d0, [(.71, .40), (.70, .56)], .014)
    b.poly(0xd8d0bc, [(.18, .56), (.62, .56), (.54, .70), (.26, .70)])
    for x, y, r, c in ((.28, .53, .075, 0xc8402a), (.42, .50, .080, 0xe2a62e), (.54, .53, .070, 0xb83426), (.35, .44, .070, 0x9cae3e), (.47, .41, .062, 0xd86a2a), (.17, .78, .070, 0xe2882a), (.72, .76, .065, 0xc8402a), (.60, .72, .055, 0x8fa63c)):
        b.dot(c, x, y, r)
        b.dot(0xf6d8a0, x - r * .35, y - r * .38, r * .24)
        b.line(0x3a2a1a, [(x, y - r * .9), (x + .012, y - r * 1.25)], .007)
    b.flow(lambda x, y: x * 3 + y * 2)


def farmers(b):
    b.grad([0x9fc0d0, 0xdce4dc], 0, .5)
    b.rect(0xf0eee4, .16, .16, .84, .75)
    b.poly(0x5a5248, [(.10, .20), (.50, -.12), (.90, .20)])
    b.poly(0xf0eee4, [(.24, .19), (.50, .0), (.76, .19)])
    for x in range(8):
        b.line(0xcfd0c8, [(.18 + x * .09, .2), (.18 + x * .09, .7)], .004)
    b.poly(0x4a5a5a, [(.42, .20), (.42, .11), (.50, .03), (.58, .11), (.58, .20)])
    b.dot(0x5f7f4a, .05, .42, .14, .2)
    b.dot(0x5f7f4a, .96, .40, .13, .2)
    b.poly(0x23262c, [(.44, 1), (.47, .74), (.62, .66), (.80, .66), (.98, .78), (1, 1)])
    b.poly(0xe9e8e0, [(.64, .66), (.76, .66), (.72, 1), (.66, 1)])
    b.poly(0x6a4a34, [(0, 1), (.04, .80), (.20, .70), (.34, .70), (.48, .82), (.50, 1)])
    b.poly(0xe6ddc8, [(.20, .70), (.34, .70), (.27, .80)])
    alien(b, .70, .47, .42, 0x86b070, 0x4a7040)
    alien(b, .27, .53, .38, 0xc4b0a0, 0x8a6a5a, look=.7)
    for k in (-.05, 0, .05):
        b.line(0xa8adb0, [(.50 + k, .42), (.50 + k, .60)], .010)
    b.line(0xa8adb0, [(.45, .60), (.55, .60)], .012)
    b.line(0x9a7040, [(.50, .60), (.50, 1)], .016)


def scream(b):
    b.grad([0xd8482a, 0xef8a34, 0xf2b84a, 0x4a6a80, 0x23405a], 0, 1)
    b.flow(lambda x, y: .55 * np.sin(x * 5 + y * 9), 0, .5)
    for i in range(9):
        b.line(b.r.choice([0xf6c65a, 0xc83a24, 0xf09a3a]), curve((-.1, .06 + i * .045), (.4, .16 + i * .045 - .16 * (i % 2)), (1.1, .04 + i * .045)), .013)
    b.poly(0x1f3a54, curve((1, .40), (.55, .46), (.60, .62)) + curve((.60, .62), (.70, .78), (1, .82)))
    b.flow(lambda x, y: 1.2 + .8 * np.sin(x * 6), .5, 1)
    b.poly(0x8a5a3a, [(0, .55), (.62, 1), (0, 1)])
    for i in range(6):
        b.line(0x5a3424, [(0, .60 + i * .08), (.56 - i * .10, 1)], .008)
    for o in (0, .10):
        b.line(0x6a3a24, [(0, .47 + o), (.80 + o, 1.05)], .020)
    b.poly(0x20242c, [(.36, 1), (.40, .76), (.52, .68), (.64, .76), (.70, 1)])
    alien(b, .52, .54, .46, 0xd8d8a0, 0x7a7a4a)
    b.dot(0x2a1c1a, .52, .665, .030, .050)
    for k in (-1, 1):
        b.line(0xd8d8a0, [(.52 + k * .17, .86), (.52 + k * .155, .60)], .040)
    b.rect(0x20242c, .10, .56, .125, .66)
    b.rect(0x20242c, .16, .57, .185, .67)


def harbour(b):
    b.grad([0x6f8a98, 0xc8a08a, 0xe2a070, 0x7f98a0, 0x4f7080], 0, 1)
    for i in range(12):
        x = b.r.random()
        b.line(0x5f7a88, [(x, .44), (x, .22 + b.r.random() * .12)], .008)
        b.poly(0x5f7a88, [(x - .06, .45), (x + .06, .45), (x + .04, .48), (x - .04, .48)])
    b.dot(0xf0622a, .62, .30, .050)
    for i in range(16):
        y = .50 + i * .030
        w = .03 + b.r.random() * .05
        b.line(0xf08a4a, [(.62 - w, y), (.62 + w, y + .004)], .010)
    for i in range(80):
        x, y = b.r.random(), .5 + b.r.random() * .5
        b.line(b.r.choice([0x9cb4b8, 0x4a6878, 0xc8b0a0]), [(x, y), (x + .06, y)], .006)
    b.poly(0x1c2c38, [(.24, .72), (.46, .72), (.42, .77), (.28, .77)])
    b.line(0x1c2c38, [(.38, .72), (.40, .60)], .018)
    b.dot(0x1c2c38, .405, .585, .018)
    b.line(0x1c2c38, [(.40, .56), (.425, .54)], .004)
    b.line(0x1c2c38, [(.40, .56), (.385, .535)], .004)


def human(b):
    """What the city believes a human looks like."""
    b.grad([0x6a3f3a, 0x8a5a44, 0x4a2c2c], 0, 1)
    b.poly(0x2f4a6a, [(.12, 1), (.20, .74), (.42, .66), (.60, .66), (.82, .74), (.90, 1)])
    b.poly(0xf2f0e6, [(.42, .66), (.60, .66), (.51, .84)])
    b.poly(0xc8402a, [(.485, .72), (.535, .72), (.56, .95), (.51, 1), (.46, .95)])
    b.rect(0xe6b08a, .43, .54, .59, .69)
    b.dot(0xf0c09a, .51, .40, .17, .22)
    for k in (-1, 1):
        b.dot(0xe6b08a, .51 + k * .185, .40, .055, .085)
        b.dot(0xffffff, .51 + k * .070, .36, .045, .038)
        b.dot(0x3a6aa0, .51 + k * .070, .36, .021)
        b.dot(0x101010, .51 + k * .070, .36, .010)
        b.line(0x4a2c1a, [(.51 + k * .03, .295), (.51 + k * .115, .285)], .014)
    b.poly(0xe0a07a, [(.50, .36), (.55, .46), (.48, .46)])
    b.poly(0xa83a34, curve((.40, .49), (.51, .60), (.62, .49)))
    for i in range(9):
        b.rect(0xffffff, .415 + i * .022, .494, .432 + i * .022, .518)
    b.poly(0x5a341c, [(.33, .36), (.31, .22), (.42, .14), (.60, .14), (.71, .22), (.69, .36), (.64, .25), (.50, .22), (.38, .25)])
    b.dot(0xf0c09a, .22, .86, .055)
    for i in range(7):
        a = -2.6 + i * .36
        b.line(0xf0c09a, [(.22, .86), (.22 + math.cos(a) * .115, .86 + math.sin(a) * .115)], .022)


def terrace(b):
    b.grad([0x14285a, 0x23468a, 0x2f5a94], 0, .6)
    for i in range(34):
        b.dot(0xf6e6a0, .30 + b.r.random() * .5, b.r.random() * .42, .006 + b.r.random() * .010)
    b.poly(0x23304a, [(.62, 1), (.62, .24), (1, .04), (1, 1)])
    for i in range(3):
        for j in range(4):
            b.rect(0xf0b43a if (i + j) % 3 else 0x35486a, .68 + i * .11, .28 + j * .13 - i * .04, .73 + i * .11, .36 + j * .13 - i * .04)
    b.poly(0xe2a02a, [(0, .10), (.36, .36), (.36, .72), (0, .82)])
    b.poly(0xf2c84a, [(0, .26), (.46, .42), (.46, .47), (0, .40)])
    b.poly(0x8a8a78, [(0, .80), (.40, .66), (.62, .66), (1, .90), (1, 1), (0, 1)])
    b.poly(0xd8a84a, [(0, .82), (.38, .68), (.48, .72), (.24, 1), (0, 1)])
    for x, y, s in ((.12, .80, 1), (.27, .75, .75), (.36, .71, .55), (.20, .90, 1.2)):
        b.dot(0xf6f0dc, x, y, .055 * s, .018 * s)
        b.line(0x3a2a1a, [(x, y), (x, y + .07 * s)], .008)
        alien(b, x + .06 * s, y - .05 * s, .10 * s, b.r.choice([0x9cc48a, 0xc89ab8, 0x8ab4c8]), 0x3a4a3a)
    b.dot(0xfff2b0, .22, .32, .035)
    b.line(0xc87a24, [(.40, .8), (.70, .95)], .006)


def lake(b):
    b.grad([0x5a86b8, 0xa8c8dc, 0xf0dcc4], 0, .5)
    b.poly(0x6a7f9a, [(0, .5), (.14, .26), (.30, .42), (.48, .12), (.66, .38), (.82, .22), (1, .44), (1, .52), (0, .52)])
    for q in ([(.48, .12), (.40, .25), (.46, .23), (.50, .30), (.54, .22), (.58, .27)], [(.82, .22), (.77, .30), (.82, .28), (.87, .31)], [(.14, .26), (.10, .34), (.15, .32), (.19, .33)]):
        b.poly(0xf6f6f2, q)
    b.poly(0x3a5a48, [(0, .50), (.25, .45), (.5, .50), (.75, .45), (1, .49), (1, .54), (0, .54)])
    b.grad([0x8aa8b8, 0x4f7f98, 0x2a5a74], .53, 1)
    b.poly(0x6a8498, [(.30, .54), (.48, .82), (.66, .54)])
    b.poly(0xc8d6dc, [(.42, .66), (.48, .82), (.54, .66), (.48, .70)])
    for x, h in ((.06, .46), (.13, .36), (.90, .50), (.97, .40), (.83, .30)):
        for k in range(6):
            y = .92 - h + k * h / 6
            w = .018 + k * .010
            b.poly(0x23402f if k % 2 else 0x305a3c, [(x, y - .04), (x - w, y + h / 6), (x + w, y + h / 6)])
    b.poly(0x4a6a3a, [(0, .88), (.2, .92), (.5, 1), (0, 1)])
    b.poly(0x4a6a3a, [(1, .86), (.8, .92), (.6, 1), (1, 1)])
    b.flow(lambda x, y: .2 * np.sin(x * 5), .53, .9)
    b.poly(0xb5503a, [(.30, .80), (.44, .80), (.41, .835), (.33, .835)])
    alien(b, .37, .765, .075, 0x9cc48a, 0x5f8a58)


# Order and stroke sizes; art.js counts on the order.
PICTURES = [
    (two_moons, 1), (pearl, .7), (wave, .75), (sunflowers, .85), (wheat, 1), (lilies, 1.05), (blocks, .8), (fields, 1.3),
    (rings, .8), (fruit, .9), (farmers, .65), (scream, .9), (harbour, 1), (human, .7), (terrace, .8), (lake, .85)]


def paint(k):
    make, scale = PICTURES[k]
    b = Board(100 + k)
    make(b)
    want = b.im.filter(ImageFilter.GaussianBlur(1.5))
    im = want.filter(ImageFilter.GaussianBlur(9))
    d = ImageDraw.Draw(im)
    relief = Image.new('L', (N, N), 128)
    e = ImageDraw.Draw(relief)
    r = b.r
    src = np.asarray(want)
    g = np.asarray(want.convert('L')).astype(np.float32)
    gy, gx = np.gradient(np.asarray(want.convert('L').filter(ImageFilter.GaussianBlur(5))).astype(np.float32))
    edge = np.hypot(gx, gy)
    for width, length, count in ((26, 90, 2600), (13, 52, 8000), (7, 30, 20000), (4, 17, 30000)):
        width *= scale
        length *= scale
        now = np.asarray(im).astype(np.int32)
        for i in range(count):
            x, y = r.randrange(N), r.randrange(N)
            c = src[y, x]
            off = int(abs(now[y, x] - c).sum())
            # Small strokes only where the large ones missed, and a few for liveliness.
            if width < 20 * scale and off < 26 and r.random() > .22:
                continue
            a = math.atan2(gx[y, x], -gy[y, x]) if edge[y, x] > 3.2 else b.ang[y, x] + r.gauss(0, .16)
            l = length * r.uniform(.6, 1.2) * (.55 if edge[y, x] > 3.2 else 1) / 2
            j = r.gauss(0, 7)
            col = tuple(int(max(0, min(255, c[n] + j + r.gauss(0, 4)))) for n in range(3))
            u, v, w = math.cos(a) * l, math.sin(a) * l, width * r.uniform(.6, 1.1) / 2
            nx, ny = -math.sin(a) * w, math.cos(a) * w
            pts = [(x - u, y - v), (x - u * .8 + nx, y - v * .8 + ny), (x + u * .8 + nx * .9, y + v * .8 + ny * .9), (x + u, y + v), (x + u * .8 - nx * .9, y + v * .8 - ny * .9), (x - u * .8 - nx, y - v * .8 - ny)]
            d.polygon(pts, fill=col)
            h = r.randrange(70, 190)
            e.polygon(pts, fill=h)
            for t in (-.55, 0, .5):
                e.line([(x - u * .8 + nx * t, y - v * .8 + ny * t), (x + u * .8 + nx * t, y + v * .8 + ny * t)], fill=max(0, min(255, h + r.randrange(-60, 60))), width=1)
    # Light from the upper left on the thickness of the paint, and the weave of the canvas.
    H = np.asarray(relief.filter(ImageFilter.GaussianBlur(1.1))).astype(np.float32)
    gy, gx = np.gradient(H)
    ys, xs = np.mgrid[0:N, 0:N]
    weave = np.sin(xs * 1.57) * np.sin(ys * 1.57) * 2.2
    out = np.asarray(im).astype(np.float32) * (1 + np.clip((gx + gy) * .0065, -.16, .16))[..., None] + weave[..., None]
    # Old varnish.
    out *= np.array([1.0, .985, .94])
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).resize((CELL, CELL), Image.LANCZOS)


def main():
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dist', 'assets', 'art')
    os.makedirs(root, exist_ok=True)
    sheet = Image.new('RGB', (CELL * 4, CELL * 4))
    with ProcessPoolExecutor() as pool:
        for k, im in enumerate(pool.map(paint, range(16))):
            sheet.paste(im, (k % 4 * CELL, k // 4 * CELL))
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'paintings.webp')
    sheet.save(path, quality=84, method=6)
    print(path, os.path.getsize(path) // 1024, 'kB')


if __name__ == '__main__':
    main()
