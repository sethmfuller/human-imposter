#!/usr/bin/env python3
"""Sculpts the player: a human body, hair, and the clothes that go over it (numpy only).

    python3 tools/sculpt_human.py [name ...]      # all pieces, or only some: head, hands, limbs, tee, jeans, ...

Everything is a distance field built from soft shapes, turned into a mesh with surface nets, and given the weights of the bones it
follows. Units are metres, soles at y=0, the face looks to +z, arms hang 35 degrees away from the body. The joints below are repeated
in dist/human.js. Every piece becomes dist/assets/you/<name>.bin: see write() for the layout and loadPiece() in human.js for reading it.
"""
import sys, os
import numpy as np

OUT = os.path.join(os.path.dirname(__file__), '..', 'dist', 'assets', 'you')
A = np.radians(35)
DIR, NOR = np.array([np.sin(A), -np.cos(A), 0]), np.array([np.cos(A), np.sin(A), 0])  # along the left arm, and away from the body
SH = np.array([.175, 1.405, -.020]); EL = SH + .290 * DIR + [0, 0, -.006]; WR = EL + .255 * DIR + [0, 0, .022]; KN = WR + .092 * DIR + [0, 0, .006]
HIP, KNEE, ANK = np.array([.092, .905, 0]), np.array([.104, .500, .004]), np.array([.112, .085, -.028])
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck', 'head', 'clavicle_l', 'sleeve_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'fingers_l', 'thumb_l', 'thigh_l', 'calf_l', 'foot_l',
         'clavicle_r', 'sleeve_r', 'upperarm_r', 'lowerarm_r', 'hand_r', 'fingers_r', 'thumb_r', 'thigh_r', 'calf_r', 'foot_r']
F = np.float32


# ---------- Shapes. P is (x, y, z); ax is |x|, so everything comes in pairs ----------
def length(*c): return np.sqrt(sum(v * v for v in c))
def step(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def ball(P, c, r, rx=0.):  # an ellipsoid; rx tips it forward
    x, y, z = P[0] - c[0], P[1] - c[1], P[2] - c[2]
    if rx: s, q = np.sin(rx), np.cos(rx); y, z = y * q + z * s, z * q - y * s
    r = (r, r, r) if np.isscalar(r) else r; k = length(x / r[0], y / r[1], z / r[2]); g = length(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2); return k * (k - 1) / np.maximum(g, 1e-6)
def rod(P, a, b, ra, rb=None, flat=1.):  # a limb from a to b; flat < 1 makes it thinner from front to back
    a, b = np.asarray(a, F), np.asarray(b, F); d = b - a; rb = ra if rb is None else rb; v = [P[i] - a[i] for i in range(3)]; h = np.clip(sum(v[i] * d[i] for i in range(3)) / float(d @ d), 0, 1)
    return (length(v[0] - d[0] * h, v[1] - d[1] * h, (v[2] - d[2] * h) / flat) - (ra + (rb - ra) * h)) * min(1, flat ** .5)
def limb(P, pts, rs, flat=1., k=.02): k = min(k, .005); d = rod(P, pts[0], pts[1], rs[0], rs[1], flat); [d := join(d, rod(P, pts[i], pts[i + 1], rs[i], rs[i + 1], flat), k) for i in range(1, len(pts) - 1)]; return d
def join(a, b, k=.02): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def cut(a, b, k=.01): return -join(-a, b, k)
def both(a, b, k=.01): return -join(-a, -b, k)
def noise(x, y, z, s=0): return (np.sin(x * 1.7 + 1.3 * np.sin(y * 1.1 + s) + s) + np.sin(y * 1.9 + 1.7 * np.sin(z * 1.3 + s * 2)) + np.sin(z * 2.1 + 1.1 * np.sin(x * 1.5 - s))) / 3
def mirrored(P): return (np.sqrt(P[0] * P[0] + 1.6e-5), P[1], P[2])  # |x|, but round at the middle, or there is a crease down the face


# ---------- The body. b: 0 for broad shoulders, 1 for narrow ones ----------
def torso(P, b, grow=0.):
    Q = mirrored(P); w = lambda m, f: m + (f - m) * b
    d = ball(Q, (0, 1.30, -.012), (w(.158, .138), .175, w(.110, .102)))                                      # ribs
    d = join(d, ball(Q, (0, 1.10, -.004), (w(.142, .122), .150, w(.098, .088))), .06)                        # waist
    d = join(d, ball(Q, (0, .955, -.010), (w(.158, .168), .115, w(.112, .115))), .07)                        # hips
    d = join(d, ball(Q, (.062, .915, -.050), (.085, .080, .080)), .04)
    d = join(d, ball(Q, (.070, w(1.330, 1.318), w(.046, .048)), (.080, .066, w(.040, .046))), .07)           # chest
    d = join(d, rod(Q, (.0, 1.40, -.030), (w(.158, .142), 1.398, -.022), .058, w(.050, .043)), .05)          # shoulders
    d = join(d, rod(Q, (.0, 1.48, -.030), (.115, 1.430, -.032), .046, .034), .05)                            # the muscles from neck to shoulder
    return d - grow
def neck(P, b): return join(limb(P, [(0, 1.42, -.030), (0, 1.50, -.024), (0, 1.60, -.012)], [.062 - .008 * b, .055 - .009 * b, .052 - .008 * b]), rod(mirrored(P), (.018, 1.445, .018), (.052, 1.565, -.018), .011, .012), .022)
def arm(P, b, grow=0.):
    Q = mirrored(P); k = 1 - .16 * b; up = lambda t, o=0, z=0: SH + (EL - SH) * t + NOR * o + [0, 0, z]; lo = lambda t, o=0, z=0: EL + (WR - EL) * t + NOR * o + [0, 0, z]
    d = limb(Q, [up(-.05), up(.18), up(.6), up(1), lo(.25), lo(.7), lo(1.02)], [k * r for r in (.050, .055, .045, .039, .042, .033, .027)])
    d = join(d, rod(Q, up(.10, .010), up(.42, .004), .046 * k, .034 * k), .03); d = join(d, rod(Q, up(.32, -.006, .016), up(.80, -.004, .010), .030 * k, .024 * k), .03); return d - grow
def leg(P, b, grow=0.):
    Q = mirrored(P); t = lambda a, c, k, z=0: a + (c - a) * k + np.array([0, 0, z])
    d = limb(Q, [t(HIP, KNEE, -.02), t(HIP, KNEE, .30), t(HIP, KNEE, .75), t(HIP, KNEE, 1.0, .004), t(KNEE, ANK, .30, -.010), t(KNEE, ANK, .70, -.004), t(KNEE, ANK, 1)], [.092, .086, .062, .054, .053, .040, .036], k=.03)
    d = join(d, ball(Q, KNEE + [0, .005, .030], (.032, .040, .026)), .03); d = join(d, ball(Q, t(KNEE, ANK, .26, -.034), (.040, .095, .036)), .03); return d - grow


# ---------- The head ----------
EYE = np.array([.0318, 1.6590, .0745])
def skull(P, b): Q = mirrored(P); return join(ball(Q, (0, 1.690, -.010), (.0765 - .003 * b, .086, .098)), ball(Q, (0, 1.640, .020), (.066, .075, .070)), .05)
def face(P, b):
    Q = mirrored(P); f = lambda m, w: m + (w - m) * b
    d = skull(P, b)
    d = join(d, rod(Q, (.050, 1.606, .004), (.018, 1.560, .066), f(.022, .018), f(.019, .015)), .035)          # jaw
    d = join(d, ball(Q, (0, 1.5575, .0735), (f(.023, .017), .0165, .0165)), .022)                             # chin
    d = join(d, ball(Q, (0, 1.592, .066), (.037, .030, .026)), .03)                                            # around the mouth
    d = join(d, ball(Q, (.043, 1.634, .056), (.024, .019, .024)), .028)                                        # cheekbones
    d = join(d, ball(Q, (.036, 1.606, .044), (.026, .030, .026)), .03)
    d = join(d, rod(Q, (.008, 1.6790, .0800), (.044, 1.6810, .0640), f(.0110, .0085), f(.0095, .0080)), .018)  # brow
    d = cut(d, ball(Q, (.0320, 1.6600, .1000), (.0215, .0125, .0190)), .016)                                   # sockets
    d = join(d, limb(Q, [(0, 1.6740, .0815), (0, 1.6470, .0945), (0, 1.6240, .1060)], [.0070, .0074, f(.0098, .0086)], k=.012), .016)   # nose
    d = join(d, ball(Q, (.0100, 1.6195, .0945), (.0072, .0066, .0100)), .012)
    # Lids: a slightly larger ball than the eye, open in the shape of an almond.
    e = ball(Q, EYE, .0142); u = (Q[0] - EYE[0]) / .0142; v = (Q[1] - EYE[1] + .0008 - u * .0012) / .0142; top, low = .27 * (1 - np.abs(u) ** 2.4), -.34 * (1 - np.abs(u) ** 2.2); slit = np.maximum(v - top, low - v) * .0142
    d = join(d, e, .008); d = cut(d, np.maximum(slit, EYE[2] - Q[2]), .0022); d = join(d, np.maximum(np.abs(e + .0002) - .0006, np.abs(slit - .0045) - .0012), .003)
    # Lips.
    m = 1.5890 + .0016 * step(0, .024, Q[0]); up = ball(Q, (.0070, 1.5930, .0885), (.0165, .0052, .0092)); lo = ball(Q, (0, 1.5828, .0880), (.0195, .0068, .0092)); d = join(join(d, up, .007), lo, .007)
    d = d + .0022 * np.exp(-((Q[1] - m) / .0019) ** 2) * (1 - step(.018, .027, Q[0])) * step(.06, .075, Q[2]); d = d + .0010 * np.exp(-((P[0]) / .0034) ** 2) * step(1.596, 1.601, Q[1]) * (1 - step(1.608, 1.612, Q[1])) * step(.07, .08, Q[2])
    # Ears.
    s, q = np.sin(.42), np.cos(.42); x, y, z = Q[0] - .0765, Q[1] - 1.6430, Q[2] + .0100; zz, xx = z * q + x * s, x * q - z * s; yy, zz = y - zz * .18, zz + y * .15
    rim = length(np.maximum(length(yy / .0290, (zz + .002) / .0165) - 1, -.9) * .018, xx); body = length(yy / .0275, zz / .0155) - 1
    ear = join(length(np.abs(length(yy / 1.62, zz) - .0150), xx - .004) - .0034, np.maximum(body * .015, np.abs(xx) - .0032), .006); ear = join(ear, ball((xx, yy, zz), (-.001, -.026, .006), (.0040, .0070, .0055)), .006); d = join(d, ear, .010)
    return d
def head(P, b): return join(face(P, b), neck(P, b), .022)
def upper(P, b): return join(join(torso(P, b), arm(P, b), .035), neck(P, b), .035)


# ---------- Hands: a palm, four fingers, a thumb ----------
def hand_frame(P): Q = mirrored(P); v = [Q[i] - WR[i] for i in range(3)]; return v[0] * DIR[0] + v[1] * DIR[1], v[0] * NOR[0] + v[1] * NOR[1], v[2] - .004  # along, away from the body, forward
def hand(P, b):
    k = 1 - .10 * b; H = tuple(c / k for c in hand_frame(P)); d = limb(H, [(-.05, 0, -.002), (.0, 0, 0), (.02, 0, .0)], [.0255, .0225, .0235], k=.02)
    palm = join(rod(H, (.022, .001, .022), (.088, .003, .028), .0145, .0125), rod(H, (.022, -.001, -.018), (.084, -.001, -.027), .0145, .0115), .034); palm = join(palm, rod(H, (.02, .001, .002), (.088, .003, .002), .0150, .0130), .025); d = join(d, palm, .02)
    d = join(d, ball(H, (.040, -.010, .026), (.028, .013, .016)), .014)
    for z0, z1, l, r, c in ((.0290, .0335, .074, .0088, .16), (.0098, .0115, .083, .0091, .20), (-.0095, -.0105, .077, .0086, .27), (-.0275, -.0320, .060, .0077, .36)):
        p = np.array([.086, .002, z0]); L = [p]; a = c * .5
        for f in (.46, .30, .24): p = p + l * f * np.array([np.cos(a), -np.sin(a), (z1 - z0) / l]); L.append(p); a += c * 1.15
        q = limb(H, L, [r * 1.06, r * .98, r * .90, r * .80], k=.004); q = np.minimum(q, join(q, ball(H, L[1], r * 1.08), .004)); d = join(d, q, .007)
    T = [(.022, -.006, .026), (.050, -.014, .046), (.078, -.018, .056), (.102, -.019, .061)]; return join(d, limb(H, T, [.0135, .0118, .0104, .0088], k=.008), .014) * k


# ---------- Clothes. Hollow only near their openings; under them the body is not drawn ----------
def folds(P, s, a): return a * noise(P[0] * 26, P[1] * 17, P[2] * 26, s)
def along(P):  # metres along the left arm from the shoulder
    Q = mirrored(P); return (Q[0] - SH[0]) * DIR[0] + (Q[1] - SH[1]) * DIR[1]
def armside(P): Q = mirrored(P); s = along(P); n = (Q[0] - SH[0]) * NOR[0] + (Q[1] - SH[1]) * NOR[1]; return step(-.02, .02, n + .040 + np.clip(s, 0, .12) * .30) * step(-.02, .03, s)
def hollow(d, inner, near): return cut(d, np.maximum(inner, -near), .002)
def crease(P, c, w, a, n, slope=0.): t = (P[1] - c + slope * P[2]) / w; return a * np.exp(-t * t) * np.sin(t * n + P[0] * 11 + 2 * np.sin(P[2] * 21))
def top(P, b, loose, sleeve, hem, neckline, swell=0., k=.045):
    s = along(P); t = join(torso(P, b), np.maximum(leg(P, b), P[1] - .97), .05); a = arm(P, b); body = t - loose - .009 * (1 - step(.96, 1.06, P[1])) - .55 * (loose + .014) * np.exp(-((P[1] - 1.105) / .085) ** 2)  # cloth hangs straight past the waist
    - .010 * (1 - step(hem, hem + .20, P[1])) - swell * np.exp(-((P[1] - hem - .07) / .05) ** 2); sl = a - loose * (.45 + .4 * step(.02, .16, s)) - .005 * step(.05, sleeve, s)
    body = body + crease(P, 1.10, .11, .0035, 6, .5) + folds(P, 1, .0022); sl = sl + .0030 * np.exp(-((s - .29) / .07) ** 2) * np.sin((s - .29) * 150 + P[2] * 30) * (1 if sleeve > .35 else 0) + folds(P, 2, .0014)
    sl = np.maximum(sl, s - sleeve); d = join(body, sl, k); d = np.maximum(d, hem - P[1]); n = neck(P, b)
    if neckline: d = np.maximum(d, -(np.maximum(n - neckline, -(P[1] - 1.415 + P[2] * .80)))); d = join(d, np.maximum(np.abs(n - neckline - .002) - .0035, np.abs(P[1] - 1.452 + P[2] * .80) - .0060), .006)
    near = np.maximum(.05 - (P[1] - hem), np.where(a < t, .05 - (sleeve - s), -1.)); return hollow(d, join(t, a, .035) + .0010, near)
def collar(P, b, h=.040): n = neck(P, b); y = P[1] + P[2] * .62; fold = np.maximum(np.abs(n - .0135 - .25 * np.maximum(1.500 - y, 0)) - .0026, np.abs(y - 1.478) - h * .5); return np.maximum(fold, .010 - np.abs(P[0]) + (y - 1.455) * -.12 - (P[2] < .02) * 1.)
def tee(P, b): return top(P, b, .010, .165, .885, .012)
def shirt(P, b): d = top(P, b, .011, .520, .870, .011, k=.04); d = join(d, collar(P, b), .003); return join(d, np.maximum(np.abs(P[0]) - .011, np.maximum(torso(P, b) - .0165, .02 - P[2])), .004)
def hoodie(P, b):
    d = top(P, b, .020, .535, .880, .020, .008, .055); Q = mirrored(P); h = join(limb(Q, [(0, 1.440, -.085), (.055, 1.462, -.070), (.082, 1.470, -.015), (.045, 1.445, .052)], [.034, .032, .024, .015], k=.03), d, .02)
    p = np.maximum(torso(P, b) - .029, np.maximum(np.abs(P[1] - 1.005) - .072, np.maximum(np.abs(P[0]) - .118 + .30 * np.maximum(P[1] - .99, 0), .03 - P[2]))); h = join(h, p, .006)
    return cut(h, np.maximum(neck(P, b) - .014, 1.43 - P[1] - P[2] * .5), .006)
def open_front(P, w0, w1): return np.maximum(np.abs(P[0]) - (w0 + (w1 - w0) * step(.90, 1.45, P[1])), .0 - P[2])
def jacket(P, b):
    d = top(P, b, .022, .530, .895, .020, .010, .05); n = neck(P, b); y = P[1] + P[2] * .5; d = join(d, np.maximum(np.abs(n - .019) - .0045, np.abs(y - 1.478) - .024), .006); d = cut(d, open_front(P, .030, .062), .008); d = hollow(d, torso(P, b) - .0115, .10 - np.abs(P[0]) if False else np.where(P[2] > .03, .09 - np.abs(P[0]), -1.))
    return d
def blazer(P, b):
    d = top(P, b, .019, .520, .800, .018, .0, .04); v = (P[1] - 1.135); w = np.where(v > 0, v * .245, np.where(v < -.10, -(v + .10) * .20, -.02)) - .004 ; o = np.maximum(np.abs(P[0]) - w, -P[2]); d = cut(d, o, .004); d = hollow(d, torso(P, b) - .0115, np.where(P[2] > .03, .040 + w - np.abs(P[0]), -1.))
    lw = w + .040 * step(1.135, 1.20, P[1]) * (1 - .35 * step(1.36, 1.44, P[1])) + .010 * step(1.330, 1.345, P[1]) * (1 - step(1.345, 1.352, P[1])); lap = np.maximum(np.maximum(np.abs(P[0]) - lw, w - .002 - np.abs(P[0])), np.maximum(np.abs(torso(P, b) - .0215) - .0032, np.maximum(1.14 - P[1], .015 - P[2]))); d = join(d, lap, .0025)
    n = neck(P, b); d = join(d, np.maximum(np.abs(n - .017) - .004, np.maximum(np.abs(P[1] + P[2] * .62 - 1.470) - .022, P[2] - .045)), .004); pk = np.maximum(np.maximum(np.abs(np.abs(P[0]) - .098) - .046, np.abs(P[1] - .985 + np.abs(P[0]) * .10) - .020), np.maximum(torso(P, b) - .0255, -P[2])); return join(d, pk, .002)
def bottoms(P, b, loose, hem, flare):
    Q = mirrored(P); t = np.maximum(torso(P, b), P[1] - 1.03); l = leg(P, b); y = P[1]; k = loose + flare * (1 - step(hem, hem + .30, y)); l = l - k + crease(P, .50, .075, .0045, 7, .6) * step(.0, .01, l + .1) + folds(P, 3, .0024)
    if hem < .2: l = l + .0045 * np.exp(-((y - .135) / .045) ** 2) * np.sin((y - .135) * 190 + Q[2] * 40 + Q[0] * 30) - .004 * np.exp(-((y - .14) / .05) ** 2)
    d = join(t - loose * .75, l, .05); d = np.maximum(d, hem - y); d = np.maximum(d, y - 1.015); w = np.maximum(np.abs(torso(P, b) - loose * .75 - .001) - .0035, np.abs(y - .998) - .018); d = join(d, w, .003); return hollow(d, join(leg(P, b), torso(P, b), .035) + .0005, np.maximum(.05 - (y - hem), y - .97))
def jeans(P, b):
    d = bottoms(P, b, .0105, .062, .010); Q = mirrored(P); fly = np.maximum(np.abs(P[0] - .006) - .018, np.maximum(np.abs(P[1] - .925) - .055, np.maximum(torso(P, b) - .0112, .02 - P[2]))); d = join(d, fly, .003)
    pocket = np.maximum(np.maximum(np.abs(Q[0] - .078) - .044, np.abs(P[1] - .895) - .050), np.maximum(torso(P, b) - .0125, P[2] + .02)); return join(d, pocket, .002)
def shorts(P, b): return bottoms(P, b, .017, .530, .016)
def foot(P, grow=0.): Q = mirrored(P); T = np.array([.022, 0, 0]); a = ANK * [1, 0, 1]; return join(limb(Q, [a + [0, .030, -.036], a + [.004, .032, .040], a + [.015, .024, .125], a + [.020, .020, .165]], [.030, .036, .036, .026], k=.03), rod(Q, ANK + [0, .03, 0], ANK + [.003, -.03, .02], .036, .036), .04) - grow
def shoe(P, high, sole, toe):
    Q = mirrored(P); a = ANK * [1, 0, 1]; d = foot(P, .0075); d = join(d, rod(Q, ANK + [0, high, -.004], ANK + [.002, -.02, .006], .041, .040), .03); d = np.maximum(d, Q[1] - (ANK[1] + high) - .35 * np.maximum(-(Q[2] - ANK[2]), 0)); d = np.maximum(d, .012 - Q[1])
    t = (Q[2] - a[2] + .072) / .262; x = Q[0] - a[0] - .022 * t - .004; w = .034 + .013 * step(.35, .72, t) - .003 * step(0., .4, t); s = np.maximum(length(np.maximum(np.abs(t - .5) * .262 - .131 + w, 0), x) - w - .004, np.abs(Q[1] - sole * .5 - .3 * toe * np.maximum(t - .8, 0) ** 2) - sole * .5); d = join(np.maximum(d, .004 - Q[1]), s, .004)
    d = join(d, np.maximum(rod(Q, ANK + [.004, .010, .052], ANK + [.010, -.034, .105], .026, .024) , -1.), .008) if high < .06 else join(d, rod(Q, ANK + [0, .05, .012], ANK + [.010, -.034, .100], .030, .026), .01)
    for i in range(5): c = ANK + np.array([.004 + .0015 * i, .008 - .0105 * i, .078 + .0115 * i]); d = np.minimum(d, rod(Q, c + [-.019, 0, -.006], c + [.019, 0, -.006], .0026))
    return hollow(d, leg(P, 0) - .004, np.where(Q[1] > ANK[1] + high - .03, .03, -1.))
def sneakers(P, b): return shoe(P, .012, .026, .4)
def boots(P, b): return shoe(P, .085, .030, .2)


# ---------- Hair: a shell over the skull, combed ----------
def scalp(P, b, front=1.727, back=1.565, side=1.640):  # below zero where hair grows
    Q = mirrored(P); z = P[2]; line = back + (side + .010 - back) * step(-.075, -.018, z) + (front - side - .010) * step(.012, .052 - .1 * np.maximum(Q[0] - .05, 0), z) + .012 * step(.030, .055, Q[0]) * -step(.03, .06, z); return (line - P[1]) * .8
def comb(P, f, a, twist=0.): ang = np.arctan2(P[0], P[2] + .02); return a * (np.sin(ang * f + twist * (P[1] - 1.7) * 60 + 1.5 * np.sin(P[1] * 60)) + .6 * np.sin(ang * f * 2.3 + 2 + twist * (P[1] - 1.7) * 90))
def parted(P, f, a): u = P[0] + .028; return a * (np.sin((P[2] * 1.0 + u * .35) * f + 1.2 * np.sin(u * 55)) + .6 * np.sin((P[2] - u * .2) * f * 2.1 + 1))
def shell(P, b, t, *line): s = scalp(P, b, *line); return both(skull(P, b) - .0025 - (t - .0025) * step(.0, .026, -s), s, .010)  # thin where it begins
def ears_free(P, d): Q = mirrored(P); return cut(d, ball(Q, (.084, 1.643, -.006), (.020, .031, .020)), .008)
def buzz(P, b): return ears_free(P, shell(P, b, .0045))
def short(P, b): t = .0055 + .017 * step(1.67, 1.765, P[1]) + .007 * step(.02, .08, P[2]) * step(1.73, 1.76, P[1]); return ears_free(P, shell(P, b, t + comb(P, 34, .0011) * step(1.62, 1.70, P[1]) + parted(P, 330, .0016) * step(1.73, 1.76, P[1])))
def side(P, b): u = P[0] + .030; t = .0060 + .021 * step(1.67, 1.755, P[1]) * (.62 + .38 * step(-.02, .03, u)) - .013 * np.exp(-(u / .0042) ** 2) * step(1.73, 1.75, P[1]) * step(-.05, .0, P[2]); return ears_free(P, shell(P, b, t + parted(P, 300, .0018) * step(1.70, 1.74, P[1]) + comb(P, 34, .0009), 1.727))
def curls(P, b): n = length(np.sin(P[0] * 175 + np.sin(P[1] * 60)), np.sin(P[1] * 175 + np.sin(P[2] * 60)), np.sin(P[2] * 175 + np.sin(P[0] * 60))); t = .030 + .012 * step(1.66, 1.74, P[1]) + .0060 * (n - 1.2); return both(skull(P, b) - t, scalp(P, b, 1.722, 1.560, 1.612), .03)
def lengths(P, b, low, out): Q = mirrored(P); y = P[1]; f = step(1.70, low + .02, y) if False else np.clip((1.69 - y) / (1.69 - low), 0, 1); z = P[2] + .012 + .010 * f; r = length(P[0] / (.0905 + out * f - .02 * f * f), z / (.105 - .012 * f)) - 1; d = np.maximum(np.abs(r * .09 + .008) - .0125, np.maximum(y - 1.71, low + .25 * np.maximum(P[2], 0) + .006 * np.sin(np.arctan2(P[0], P[2]) * 23) - y)); return np.maximum(d, P[2] - .040 + .030 * f + .25 * np.maximum(1.66 - y, 0) * 0)
def bob(P, b): d = shell(P, b, .021 + .006 * step(1.70, 1.76, P[1]) - .010 * np.exp(-((P[0] + .012) / .0038) ** 2) * step(1.72, 1.74, P[1]), 1.727); return join(d, lengths(P, b, 1.525, .006), .035) + comb(P, 46, .0011) + parted(P, 300, .0009) * step(1.74, 1.77, P[1])
def long(P, b): d = shell(P, b, .020 + .006 * step(1.70, 1.76, P[1]) - .010 * np.exp(-(P[0] / .0038) ** 2) * step(1.72, 1.74, P[1]), 1.727); l = lengths(P, b, 1.545, .004); back = both(np.maximum(np.abs(length(P[0] / .098, (P[2] + .034) / .070) - 1) * .07 - .014, P[2] + .030), np.maximum(1.335 + .5 * np.abs(P[0]) - P[1], P[1] - 1.62), .02); return join(join(d, l, .035), back, .03) + comb(P, 44, .0013, .15)
def pony(P, b): d = shell(P, b, .0105 + comb(P, 44, .0009), 1.727); d = ears_free(P, d); t = limb(P, [(0, 1.716, -.108), (0, 1.722, -.142), (0, 1.660, -.158), (0, 1.560, -.140), (0, 1.470, -.128)], [.013, .025, .027, .021, .005], k=.02) + .0014 * np.sin(P[0] * 420 + P[1] * 25); return np.minimum(join(d, t, .012), length(np.abs(length(P[0], P[1] - 1.717) - .0155), P[2] + .114) - .0045)
def bun(P, b): d = ears_free(P, shell(P, b, .0105 + comb(P, 44, .0009), 1.727)); q = ball(P, (0, 1.762, -.078), (.036, .032, .034)); a = np.arctan2(P[1] - 1.762, P[0]); return join(d, q + .0018 * np.sin(a * 7 + length(P[0], P[1] - 1.762) * 260), .008)
def jaw(P, b, t): Q = mirrored(P); y = 1.648 - .072 * step(.0, .040, P[2]) + .045 * step(.052, .075, P[2]) * (1 - step(.020, .034, Q[0])); d = both(face(P, b) - t, np.maximum((P[1] - y) * .7, np.maximum(1.530 - P[1], .000 - P[2])), .010); lips = ball(Q, (0, 1.5885, .092), (.0225, .0085, .020)); return cut(cut(d, lips, .004), ball(Q, (0, 1.632, .10), (.017, .020, .03)), .006)
def beard(P, b): Q = mirrored(P); t = .0060 + .0085 * step(1.590, 1.555, P[1]) if False else .0050 + .0085 * (1 - step(1.552, 1.592, P[1])); return jaw(P, b, t + .0011 * np.sin(P[0] * 460 + P[1] * 60) + .0008 * np.sin(P[1] * 210 + P[0] * 300))


# ---------- Weights ----------
def weights(P, name):
    x, y, z = P; ax = np.abs(x); W = np.zeros((len(x), len(BONES)), F); L = x >= 0; I = {n: i for i, n in enumerate(BONES)}
    def add(n, w):
        if n in I: W[:, I[n]] += w
        else: W[:, I[n + '_l']] += w * L; W[:, I[n + '_r']] += w * ~L
    if name in HAIR or name == 'head':
        h = step(1.535, 1.580, y + .55 * np.maximum(z, -.03)); h = np.maximum(h, step(.0, .02, z) * step(1.520, 1.540, y)); n = (1 - h) * step(1.440, 1.500, y)
        if name in HAIR: h = step(1.40, 1.56, y); n = 1 - h
        add('head', h); add('neck', n); add('spine_03', 1 - h - n); return W
    s = along(P); a = armside(P) * (y > .75) if name not in ('jeans', 'shorts') else np.zeros_like(x); e = step(-.030, .030, s - .290); w = step(-.014, .014, s - .545); t = np.zeros_like(x); f = t
    if name == 'hands': u, v, q = hand_frame(P); t = step(.030, .052, q + .15 * (u - .05)) * step(.018, .040, u) * step(.0, .006, .030 - (v + .004) - .0) * (q > .034 + .02 * step(.075, .09, u)) * w; f = (w - t) * step(.074, .098, u)
    c = step(-.03, .05, s) if True else 0; add('sleeve', a * (1 - e) * (1 - c)); add('upperarm', a * (1 - e) * c); add('lowerarm', a * e * (1 - w)); add('thumb', a * e * t); add('fingers', a * e * f); add('hand', a * e * (w - t - f)); r = 1 - a
    if name in ('tee', 'shirt', 'hoodie', 'jacket', 'blazer'): g = .75 * (1 - step(.84, .985, y))   # what hangs below the belt follows the legs, but not all the way
    else: g = 1 - step(.845, .965, y)
    left = step(-.012, .012, x) if name in ('jeans', 'shorts', 'limbs') else step(-.07, .07, x); k = 1 - step(.450, .552, y); o = 1 - step(.070, .125, y); o = np.ones_like(o) * (name in ('sneakers', 'boots')) * (1 - step(.10, .17, y) * .8) + o * (name not in ('sneakers', 'boots'))
    for S, m in (('_l', left), ('_r', 1 - left)): l = r * g * m; add('thigh' + S, l * (1 - k)); add('calf' + S, l * k * (1 - o)); add('foot' + S, l * k * o)
    r = r * (1 - g); n = step(1.440, 1.500, y) * step(.105, .075, length(x, z + .02)); cl = (1 - n) * step(.05, .13, ax) * step(1.33, 1.42, y) * .7; add('neck', r * n); add('clavicle', r * cl); r = r * (1 - n - cl)
    a1, a2, a3 = step(.97, 1.06, y), step(1.09, 1.19, y), step(1.21, 1.31, y); add('pelvis', r * (1 - a1)); add('spine_01', r * a1 * (1 - a2)); add('spine_02', r * a1 * a2 * (1 - a3)); add('spine_03', r * a1 * a2 * a3); return W


# ---------- Meshing ----------
def grid(lo, hi, h): return [np.arange(lo[i], hi[i] + h, h, dtype=F) for i in range(3)]
def nets(f, lo, hi, h, keep=None):
    X, Y, Z = grid(lo, hi, h); D = np.empty((len(X), len(Y), len(Z)), F)
    for i in range(0, len(X), 24): D[i:i + 24] = f(np.meshgrid(X[i:i + 24], Y, Z, indexing='ij'))
    S = D < 0; n = S[:-1, :-1, :-1].astype(np.int8); C = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; at = lambda c, V: V[c[0]:V.shape[0] - 1 + c[0], c[1]:V.shape[1] - 1 + c[1], c[2]:V.shape[2] - 1 + c[2]]
    n = sum(at(c, S).astype(np.int8) for c in C); cell = np.argwhere((n > 0) & (n < 8)); idx = np.full(n.shape, -1, np.int32); idx[tuple(cell.T)] = np.arange(len(cell)); pos = np.zeros((len(cell), 3)); num = np.zeros(len(cell))
    for a in C:
        for ax in range(3):
            if a[ax]: continue
            b = list(a); b[ax] = 1; da = D[tuple((cell + a).T)]; db = D[tuple((cell + b).T)]; m = (da < 0) != (db < 0); t = np.where(m, da / np.where(m, da - db, 1), 0); p = np.tile(np.array(a, float), (len(cell), 1)); p[:, ax] += t; pos += p * m[:, None]; num += m
    P = (cell + pos / num[:, None]) * h + [X[0], Y[0], Z[0]]; T = []
    for ax in range(3):
        u, v = (ax + 1) % 3, (ax + 2) % 3; sl = [slice(1, -1)] * 3; sl[ax] = slice(0, -1); up = [slice(1, -1)] * 3; up[ax] = slice(1, None); a, b = S[tuple(sl)], S[tuple(up)]; e = np.argwhere(a != b); inside = a[tuple(e.T)]; o = np.ones(3, int); o[ax] = 0; e = e + o; q = []
        for du, dv in ((0, 0), (-1, 0), (-1, -1), (0, -1)): c = e.copy(); c[:, u] += du; c[:, v] += dv; q.append(idx[tuple(c.T)])
        q = np.array(q).T; q[~inside] = q[~inside][:, ::-1]; T += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    T = np.concatenate(T); g = lambda P: np.stack([(f((P[:, 0] + d[0], P[:, 1] + d[1], P[:, 2] + d[2])) - f((P[:, 0] - d[0], P[:, 1] - d[1], P[:, 2] - d[2]))) for d in np.eye(3) * h * .35], 1)
    P -= (f(tuple(P.T)) / 1.)[:, None] * (lambda G: G / np.maximum(np.linalg.norm(G, axis=1, keepdims=True), 1e-6))(g(P)) * .6; N = g(P); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    if keep is not None: k = keep(tuple(P.T)); T = T[k[T].any(1)]
    used = np.unique(T); m = np.full(len(P), -1); m[used] = np.arange(len(used)); return P[used], N[used], m[T]
def relax(W, T, n):
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); c = np.bincount(E.ravel(), minlength=len(W)).astype(F)[:, None]
    for _ in range(n): S = np.zeros_like(W); [np.add.at(S, E[:, a], W[E[:, 1 - a]]) for a in (0, 1)]; W = W * .5 + S / np.maximum(c, 1) * .5
    return W
def write(name, b, P, N, T, W):
    """'YOU1', points, triangles (uint32); positions int16 of 1/16000 m from y=.9 up; normals int8 x4; bones uint8 x4; weights uint8 x4; triangles uint16 or uint32."""
    o = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-6); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, name + ('' if name in SHARED else '-b' if b else '-a') + '.bin'); pad = lambda r: r + b'\0' * (-len(r) % 4)
    with open(path, 'wb') as f:
        f.write(b'YOU1' + np.array([len(P), len(T)], np.uint32).tobytes()); f.write(pad(np.round((P - [0, .9, 0]) * 16000).astype(np.int16).tobytes())); f.write(np.pad(np.round(N * 127).astype(np.int8), ((0, 0), (0, 1))).tobytes()); f.write(o.astype(np.uint8).tobytes()); f.write(wi.astype(np.uint8).tobytes()); f.write(pad(T.astype(np.uint16 if len(P) < 65536 else np.uint32).tobytes()))
    print(f'{os.path.basename(path):16} {len(P):6} points {len(T):6} triangles {os.path.getsize(path) // 1024} KB', flush=True)

HB = ((-.14, 1.30, -.20), (.14, 1.83, .14)); TB = ((-.56, .78, -.19), (.56, 1.56, .22)); LB = ((-.24, .02, -.18), (.24, 1.05, .19)); FB = ((-.20, -.01, -.13), (.20, .24, .22))
HAIR = {n: (globals()[n], ((-.14, 1.31, -.20), (.14, 1.83, .13)), .0040) for n in ('buzz', 'short', 'side', 'curls', 'bob', 'long', 'pony', 'bun', 'beard')}
SHARED = {*HAIR, 'sneakers', 'boots'}  # one size fits both builds
PIECES = {
    'head': (lambda P, b: join(head(P, b), torso(P, b), .035), ((-.17, 1.36, -.14), (.17, 1.80, .13)), .0032, lambda P: P[1] > 1.385),
    'hands': (lambda P, b: join(hand(P, b), arm(P, b), .012), ((.40, .74, -.07), (.66, 1.06, .10)), .0033, lambda P: along(P) > .490),
    'limbs': (lambda P, b: np.minimum(arm(P, b), np.maximum(join(leg(P, b), foot(P), .03), P[1] - .72)), ((-.56, .03, -.16), (.56, 1.42, .18)), .0088, lambda P: ((along(P) > .06) & (P[1] > .75) & (along(P) < .505)) | (P[1] < .68)),
    'tee': (tee, TB, .0080), 'shirt': (shirt, TB, .0078), 'hoodie': (hoodie, TB, .0086), 'jacket': (jacket, TB, .0080), 'blazer': (blazer, TB, .0076), 'jeans': (jeans, LB, .0088), 'shorts': (shorts, LB, .0088), 'sneakers': (sneakers, FB, .0046), 'boots': (boots, FB, .0048), **HAIR}
def make(name, b):
    f, (lo, hi), h, *keep = PIECES[name]; f1 = lambda P: f(P, b); P, N, T = nets(f1, lo, hi, h, keep[0] if keep else None)
    if name == 'hands': n = len(P); P = np.concatenate([P, P * [-1, 1, 1]]); N = np.concatenate([N, N * [-1, 1, 1]]); T = np.concatenate([T, T[:, ::-1] + n])
    write(name, b, P, N, T, relax(weights(tuple(P.T), name), T, 6 if name in ('tee', 'shirt', 'hoodie', 'jacket', 'blazer', 'jeans', 'shorts', 'limbs') else 2))
if __name__ == '__main__':
    for n in sys.argv[1:] or PIECES:
        for b in (0, 1)[:1 if n in SHARED else 2]: make(n, b)
