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
def neck(P, b): return join(limb(P, [(0, 1.42, -.030), (0, 1.50, -.024), (0, 1.60, -.012)], [.062 - .008 * b, .055 - .009 * b, .052 - .008 * b]), rod(mirrored(P), (.018, 1.445, .018), (.050, 1.575, -.018), .0105, .011), .018)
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
def skull(P, b): Q = mirrored(P); return join(ball(Q, (0, 1.690, -.010), (.0755 - .003 * b, .086, .098)), ball(Q, (0, 1.640, .018), (.060, .072, .070)), .05)
MOUTH = 1.5930  # the height of the line between the lips; the same number is in the skin of human.js
def groove(P, a, b, w, depth):  # a soft furrow from a to b, only on the front of the face
    d = rod(P, a, b, 0., 0.); return depth * np.exp(-(d / w) ** 2)
def face(P, b):
    Q = mirrored(P); f = lambda m, w: m + (w - m) * b
    d = skull(P, b)
    d = join(d, rod(Q, (f(.0385, .0350), 1.603, .000), (.017, 1.560, .064), f(.0170, .0145), f(.0170, .0140)), .034)   # jaw
    d = join(d, ball(Q, (0, 1.5585, .0725), (f(.0190, .0145), .0160, .0170)), .020)                             # chin
    d = join(d, ball(Q, (0, 1.597, .063), (.034, .029, .0265)), .028)                                            # around the mouth
    d = join(d, ball(Q, (.0440, 1.6380, .0500), (.0215, .0145, .0235)), .024)                                    # cheekbones
    d = join(d, ball(Q, (.0310, 1.6140, .0480), (.0215, .0260, .0250)), .028)
    d = cut(d, ball(Q, (.0980, 1.6930, .0560), (.0220, .0330, .0360)), .036)                                     # temples
    d = join(d, rod(Q, (.0110, 1.6785, .0800), (.0430, 1.6815, .0640), f(.0108, .0080), f(.0096, .0078)), .016)  # brow
    d = cut(d, ball(Q, (.0320, 1.6605, .1005), (.0205, .0125, .0190)), .015)                                     # sockets
    d = cut(d, ball(Q, (.0170, 1.6640, .0960), (.0060, .0090, .0100)), .010)                                     # beside the bridge of the nose
    d = join(d, limb(Q, [(0, 1.6760, .0822), (0, 1.6500, .0935), (0, 1.6290, .1040)], [.0066, f(.0066, .0060), f(.0086, .0074)], k=.012), .013)   # nose
    d = join(d, ball(Q, (.0032, 1.6265, .1050), (.0068, .0070, .0072)), .006)                                    # its tip
    d = join(d, ball(Q, (f(.0124, .0112), 1.6222, .0935), (.0056, .0066, .0094), -.25), .0055)                   # its wings
    d = join(d, ball(Q, (.0000, 1.6185, .0975), (.0030, .0036, .0080)), .005)
    d = cut(d, ball(Q, (.0066, 1.6160, .0975), (.0034, .0052, .0056), .35), .0025)                               # nostrils
    front = step(.055, .070, Q[2])
    d = d + front * (groove(Q, (.0185, 1.6235, .0840), (.0320, 1.5960, .0740), .0042, .0013 - .0004 * b) + groove(Q, (.0160, 1.6260, .0880), (.0180, 1.6180, .0860), .0022, .0010))  # beside nose and mouth
    # Lids: a slightly larger ball than the eye, open in the shape of an almond, with a fold above.
    e = ball(Q, EYE, .0143); u = (Q[0] - EYE[0]) / .0143; w = Q[1] - EYE[1] - u * .0010; v = w / .0143; top, low = (.31 + .03 * b) * (1 - np.abs(u + .10) ** 2.6), -.40 * (1 - np.abs(u - .06) ** 2.3); slit = np.maximum(v - top, low - v) * .0143
    near = np.exp(-(np.maximum(length(Q[0] - EYE[0], w) - .010, 0) / .006) ** 2) * front
    d = join(d, e, .0075); d = d + near * .0009 * np.exp(-((v - np.maximum(top, 0) - .27 + .10 * u * u) / .10) ** 2) + near * .0006 * np.exp(-((v - low + .46) / .12) ** 2)
    d = cut(d, np.maximum(slit, EYE[2] - Q[2]), .0016); d = cut(d, ball(Q, EYE, .0116), .0004); d = join(d, ball(Q, (EYE[0] - .0142, EYE[1] - .0012, EYE[2] + .0052), (.0026, .0022, .0026)), .002)
    # Lips.
    x = Q[0]; m = MOUTH + .0011 * step(0, .010, x) - .0010 * step(.012, .024, x)
    up = join(ball(Q, (.0068, 1.5975, .0893), (.0108, .0056, .0088)), ball(Q, (.0130, 1.5958, .0850), (.0125, .0036, .0075)), .006); lo = join(ball(Q, (.0055, 1.5866, .0895), (.0105, .0068, .0088)), ball(Q, (.0120, 1.5885, .0850), (.0120, .0044, .0072)), .006)
    d = join(join(d, up, .0045), lo, .0050); d = d + .0021 * np.exp(-((Q[1] - m) / .0015) ** 2) * (1 - step(.0205, .0265, x)) * front
    d = d + .0011 * np.exp(-(P[0] / .0030) ** 2) * step(1.601, 1.605, Q[1]) * (1 - step(1.612, 1.616, Q[1])) * front + groove(Q, (0, 1.5765, .0850), (.0120, 1.5785, .0820), .0045, .0016) + groove(Q, (.0262, 1.5925, .0770), (.0275, 1.5895, .0750), .0030, .0012)
    # Ears.
    s, q = np.sin(.40), np.cos(.40); x, y, z = Q[0] - .0715, Q[1] - 1.6430, Q[2] + .0080; zz, xx = z * q + x * s, x * q - z * s; yy, zz = y - zz * .18, zz + y * .15; r = length(yy / 1.70, zz * (1 + .10 * np.tanh(yy / .012)))
    rim = length(np.abs(r - .0160), xx - .0050 - .0015 * step(0, .02, yy)) - .0026; plate = np.maximum((r - .0165), np.abs(xx - .0010) - .0024); fold = rod((xx, yy, zz), (.0045, .0150, -.0010), (.0040, -.0120, -.0060), .0026, .0022)
    ear = join(join(rim, plate, .004), fold, .004); ear = cut(ear, ball((xx, yy, zz), (.0060, -.0030, .0010), (.0052, .0100, .0058)), .003); ear = join(ear, ball((xx, yy, zz), (.0030, -.0050, .0105), (.0032, .0050, .0034)), .003); ear = join(ear, ball((xx, yy, zz), (.0020, -.0270, .0040), (.0036, .0068, .0056)), .006); d = join(d, ear, .011)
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
def ridge(t): h = .5 + .5 * np.sin(t); return h * h  # cloth lies in wide hollows between narrow crests
def drape(P, hem, a=1.):
    """How far a loose top stands away from the body: pulled from the armpits, bunched at the waist."""
    Q = mirrored(P); w = noise(P[0] * 15, P[1] * 12, P[2] * 15, 4); x, y = Q[0] - .185, P[1] - 1.350; r = length(x, y); back = P[2] < 0
    d = .0062 * np.exp(-((r - .070) / .048) ** 2) * ridge(np.arctan2(-y, -x) * 7.5 + 1.6 * w + 1.3 * back)
    d = d + .0052 * np.exp(-((P[1] - hem - .135) / .062) ** 2) * ridge(P[1] * 118 - Q[0] * 62 + 2.6 * w + P[0] * 13 + back) * step(.0, .07, Q[0] + .5 * np.abs(w) * .1)
    return a * (d + .0030 * np.exp(-((P[1] - 1.20) / .09) ** 2) * ridge(P[1] * 46 + Q[0] * 55 + 3 * w) + .0016 * w)
def sleeve_folds(P, s, end, a=1.):
    w = noise(P[0] * 19, P[1] * 19, P[2] * 23, 7); front = .35 + .65 * step(-.035, .015, P[2])
    d = .0048 * np.exp(-((s - .285) / .050) ** 2) * ridge(s * 175 + P[2] * 62 + 2.0 * w) * front * (end > .35) + .0036 * np.exp(-((s - end + .085) / .040) ** 2) * ridge(s * 190 - P[2] * 55 + 2.4 * w) * (end > .35)
    return a * (d + .0034 * np.exp(-((s - .085) / .045) ** 2) * ridge(s * 95 + P[2] * 48 + 2 * w) + .0012 * w)
def along(P):  # metres along the left arm from the shoulder
    Q = mirrored(P); return (Q[0] - SH[0]) * DIR[0] + (Q[1] - SH[1]) * DIR[1]
def armside(P): Q = mirrored(P); s = along(P); n = (Q[0] - SH[0]) * NOR[0] + (Q[1] - SH[1]) * NOR[1]; return step(-.02, .02, n + .040 + np.clip(s, 0, .12) * .30) * step(-.02, .03, s)
def hollow(d, inner, near): return cut(d, np.maximum(inner, -near), .002)
def throat(P, b): return join(neck(P, b), torso(P, b), .035)  # as in the head
def neckline(P): return P[1] - 1.470 + .446 * (P[2] + .022)  # above zero is over the edge of the cloth
def top(P, b, loose, sleeve, hem, rib=.0050, k=.045, band=0., stiff=1., rise=0.):
    s = along(P); t = join(throat(P, b), np.maximum(leg(P, b), P[1] - .97), .05); a = arm(P, b); body = t - loose - .55 * (loose + .014) * np.exp(-((P[1] - 1.105) / .085) ** 2)  # cloth hangs straight past the waist
    sl = a - loose * (.45 + .4 * step(.02, .16, s)) - .005 * step(.05, sleeve, s)
    body = body - drape(P, hem, stiff); sl = sl - sleeve_folds(P, s, sleeve, stiff)
    if band: body = body - .0050 * step(hem + band - .012, hem + band + .020, P[1]) * step(hem + .20, hem + .07, P[1]) + .0040 * step(hem + band + .004, hem + band - .004, P[1]); sl = sl - .0045 * step(sleeve - band + .010, sleeve - band - .012, s) * step(sleeve - .20, sleeve - .08, s) + .0050 * step(sleeve - band - .004, sleeve - band + .004, s)
    sl = both(sl, s - sleeve, .009); d = join(body, sl, k); d = both(d, hem - P[1], .008); n = neck(P, b); e = neckline(P) - rise; full = d
    d = cut(d, np.maximum(n - .055, -e), .003); near = np.maximum(.05 - (P[1] - hem), np.maximum(np.where(a < t, .05 - (sleeve - s), -1.), np.where(length(P[0], P[2] + .02) < .135, P[1] - 1.37, -1.))); d = hollow(d, join(join(t, a, .035), n, .02) + .0015, near)
    d = join(d, np.maximum(length(full + .0022, e + .0030) - rib, n - .060), .003)  # the edge is rolled: a thin sharp one frays in the mesh
    return d
def collar(P, b):  # folded over: it rises along the neck and lies on the shoulders with two points in front
    n = throat(P, b); y = P[1] + P[2] * .55; x = np.abs(P[0]); low = 1.464 - .026 * step(.030, .075, P[2]) * step(.0, .030, x); d = both(np.abs(n - .0165 - .22 * np.maximum(1.500 - y, 0)) - .0040, np.maximum(np.maximum(low - y, y - 1.502), np.maximum(neck(P, b) - .046, np.where(P[2] > .0, .010 + .55 * (1.502 - y) - x, -1.))), .006); return join(d, both(np.abs(n - .0125) - .0036, np.maximum(np.maximum(1.440 - y, y - 1.500), np.maximum(neck(P, b) - .046, np.where(P[2] > .0, .004 - x, -1.))), .006), .003)
def tee(P, b): return top(P, b, .010, .165, .885)
def shirt(P, b): d = join(top(P, b, .011, .520, .870, .0040, k=.04, rise=.020), collar(P, b), .002); d = join(d, np.maximum(np.maximum(np.abs(P[0]) - .0135, d - .0014), np.maximum(.02 - P[2], neckline(P))), .0015); return join(d, np.maximum(along(P) - .520, np.maximum(.462 - along(P), np.abs(arm(P, b) - .0125) - .0020)), .003)
def hoodie(P, b):
    d = top(P, b, .017, .535, .875, k=.055, band=.055, stiff=1.25, rise=.014 + .035 * step(.040, .070, np.abs(P[0]))); Q = mirrored(P); h = join(limb(Q, [(0, 1.468, -.118), (.050, 1.488, -.096), (.080, 1.500, -.040), (.066, 1.470, .034), (.016, 1.418, .080)], [.040, .037, .025, .018, .014], k=.03) + .003 * noise(P[0] * 40, P[1] * 40, P[2] * 40, 2), d, .012)
    p = np.maximum(torso(P, b) - .029, np.maximum(np.abs(P[1] - 1.005) - .072, np.maximum(np.abs(P[0]) - .118 + .30 * np.maximum(P[1] - .99, 0), .03 - P[2]))); h = join(h, p, .006)
    return cut(h, np.maximum(neck(P, b) - .014, 1.40 - P[1]), .006)
def open_front(P, w0, w1): return np.maximum(np.abs(P[0]) - (w0 + (w1 - w0) * step(.90, 1.45, P[1])), .0 - P[2])
def jacket(P, b):
    d = top(P, b, .020, .530, .895, k=.05, stiff=1.15, rise=.012); n = throat(P, b); y = P[1] + P[2] * .5; d = join(d, both(np.abs(n - .0205) - .0055, np.maximum(np.abs(y - 1.476) - .032, neck(P, b) - .058), .009), .006); d = cut(d, open_front(P, .030, .062), .008); d = hollow(d, torso(P, b) - .0115, np.where(P[2] > .03, .09 - np.abs(P[0]), -1.))
    return d
def blazer(P, b):
    d = top(P, b, .019, .520, .800, k=.04, stiff=.55, rise=.010); v = (P[1] - 1.135); w = np.where(v > 0, v * .245, np.where(v < -.10, -(v + .10) * .20, -.02)) - .004 ; o = np.maximum(np.abs(P[0]) - w, -P[2]); d = cut(d, o, .004); d = hollow(d, torso(P, b) - .0115, np.where(P[2] > .03, .040 + w - np.abs(P[0]), -1.))
    lw = w + .040 * step(1.135, 1.20, P[1]) * (1 - .35 * step(1.36, 1.44, P[1])) + .010 * step(1.330, 1.345, P[1]) * (1 - step(1.345, 1.352, P[1])); lap = both(np.maximum(np.abs(P[0]) - lw, w - .002 - np.abs(P[0])), np.maximum(np.abs(torso(P, b) - .0215) - .0040, np.maximum(1.14 - P[1], .015 - P[2])), .007); d = join(d, lap, .0025)
    n = throat(P, b); d = join(d, both(np.abs(n - .021) - .0045, np.maximum(np.maximum(np.abs(P[1] + P[2] * .62 - 1.468) - .018, P[2] - .045), neck(P, b) - .045), .007), .004); pk = np.maximum(np.maximum(np.abs(np.abs(P[0]) - .098) - .046, np.abs(P[1] - .985 + np.abs(P[0]) * .10) - .020), np.maximum(torso(P, b) - .0255, -P[2])); return join(d, pk, .002)
def bottoms(P, b, loose, hem, flare):
    Q = mirrored(P); t = np.maximum(torso(P, b), P[1] - 1.03); l = leg(P, b); y = P[1]; k = loose + flare * (1 - step(hem, hem + .30, y)); l = l - k 
    n = noise(P[0] * 17, y * 15, P[2] * 17, 3); back = P[2] < .0; l = l - .0052 * np.exp(-((y - .505) / .060) ** 2) * ridge(y * 128 + Q[2] * 58 * (1 - 2 * back) + 2.4 * n) * (.45 + .55 * back) - .0040 * np.exp(-((y - .84) / .050) ** 2) * ridge(y * 90 - Q[0] * 95 + 1.6 * n) * step(-.02, .03, P[2]) - .0014 * n
    if hem < .2: l = l - .0052 * np.exp(-((y - .155) / .055) ** 2) * ridge(y * 150 + Q[2] * 42 + 2.8 * n + Q[0] * 20)
    d = join(t - loose * .75, l, .05); d = np.maximum(d, hem - y); d = np.maximum(d, y - 1.015); w = np.maximum(np.abs(torso(P, b) - loose * .75 - .001) - .0035, np.abs(y - .998) - .018); d = join(d, w, .003); d = both(d, join(leg(P, b), torso(P, b), .035) - .0045 - 2 * k * step(.915, .855, y), .006)  # close to the body where a top hangs over it
    return hollow(d, join(leg(P, b), torso(P, b), .035) + .0005, np.maximum(.05 - (y - hem), y - .97))
def jeans(P, b):
    d = bottoms(P, b, .0105, .062, .010); Q = mirrored(P); fly = np.maximum(np.abs(P[0] - .006) - .018, np.maximum(np.abs(P[1] - .872) - .010, np.maximum(torso(P, b) - .0112, .02 - P[2]))); d = join(d, fly, .003)
    pocket = np.maximum(np.maximum(np.abs(Q[0] - .078) - .044, np.abs(P[1] - .857) - .022), np.maximum(torso(P, b) - .0125, P[2] + .02)); return join(d, pocket, .002)
def shorts(P, b): return bottoms(P, b, .017, .530, .016)
def cargo(P, b):  # wide, gathered over the boots, with a pocket and its flap on the outside of each thigh
    y = P[1]; l = leg(P, b); d = bottoms(P, b, .0200 + .0120 * np.exp(-((y - .205) / .050) ** 2), .112, -.004); Q = mirrored(P)
    box = lambda y0, h, z, out: both(both(both(l - .0200 - out, np.abs(y - y0) - h, .005), np.abs(P[2] - .004) - z, .005), .098 - Q[0], .010)
    d = join(d, box(.655, .072, .056, .0125), .003); return join(d, box(.716, .020, .060, .0175), .002)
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
def scalp(P, b, front=1.733, back=1.565, side=1.640):  # below zero where hair grows
    Q = mirrored(P); z = P[2]; line = back + (side + .010 - back) * step(-.075, -.018, z) + (front - side - .010) * step(.012, .052 - .1 * np.maximum(Q[0] - .05, 0), z) + .012 * step(.030, .055, Q[0]) * -step(.03, .06, z); return (line - P[1]) * .8
def comb(P, f, a, twist=0.): ang = np.arctan2(P[0], P[2] + .02); return a * (np.sin(ang * f + twist * (P[1] - 1.7) * 60 + 1.5 * np.sin(P[1] * 60)) + .6 * np.sin(ang * f * 2.3 + 2 + twist * (P[1] - 1.7) * 90))
def parted(P, f, a): u = P[0] + .028; return a * (np.sin((P[2] * 1.0 + u * .35) * f + 1.2 * np.sin(u * 55)) + .6 * np.sin((P[2] - u * .2) * f * 2.1 + 1))
def shell(P, b, t, *line): s = scalp(P, b, *line); Q = mirrored(P); return both(cut(skull(P, b), ball(Q, (.0980, 1.6930, .0560), (.0220, .0330, .0360)), .036) - .0018 - (t - .0018) * step(.0, .040, -s), s, .004)  # thin where it begins
def ears_free(P, d): Q = mirrored(P); return cut(d, ball(Q, (.084, 1.643, -.006), (.020, .031, .020)), .008)
def buzz(P, b): return ears_free(P, shell(P, b, .0045))
def short(P, b): t = .0045 + .0135 * step(1.665, 1.765, P[1]) + .004 * step(.02, .07, P[2]) * step(1.735, 1.77, P[1]); return ears_free(P, shell(P, b, t + comb(P, 23, .0010) * step(1.64, 1.72, P[1]) + parted(P, 190, .0013) * step(1.73, 1.76, P[1])))
def side(P, b): u = P[0] + .030; t = .0060 + .021 * step(1.67, 1.755, P[1]) * (.62 + .38 * step(-.02, .03, u)) - .013 * np.exp(-(u / .0042) ** 2) * step(1.73, 1.75, P[1]) * step(-.05, .0, P[2]); return ears_free(P, shell(P, b, t + parted(P, 300, .0018) * step(1.70, 1.74, P[1]) + comb(P, 34, .0009), 1.733))
def curls(P, b): n = length(np.sin(P[0] * 175 + np.sin(P[1] * 60)), np.sin(P[1] * 175 + np.sin(P[2] * 60)), np.sin(P[2] * 175 + np.sin(P[0] * 60))); t = .030 + .012 * step(1.66, 1.74, P[1]) + .0060 * (n - 1.2); return both(skull(P, b) - t, scalp(P, b, 1.722, 1.560, 1.612), .03)
LOW = {'bob': 1.535, 'long': 1.325}
def fringe(P, low, front=0.):  # above zero where hair hangs: how far from its ends, and from where it leaves the face free
    y = P[1]; ang = np.arctan2(P[0], P[2]); behind = step(1.500, 1.425, y); return np.minimum(.054 - .030 * step(1.70, 1.60, y) - .085 * behind + .004 * np.sin(y * 55) + front - P[2], y - low - .10 * np.abs(P[0]) - .005 * np.sin(ang * 17) - .003 * np.sin(ang * 41))
def hanging(P, b, t, low):
    y = P[1]; f = np.clip((1.69 - y) / .16, 0, 1.6); behind = step(1.500, 1.425, y); s = np.maximum(-scalp(P, b, 1.735), np.minimum(fringe(P, low), (1.76 - y) * 2)); t = .0018 + (t - .0018) * (step(.0, .040, s) * (1 - .45 * step(1.68, 1.62, y)) + .45 * step(1.68, 1.62, y)); d = skull((P[0] * (1 - .05 * f + .10 * behind), np.maximum(y, 1.69), P[2] + .046 * behind), b) - t
    thick = .0085; return both(np.where(y > 1.66, d, np.maximum(d, -(d + thick * 2) - .06 * step(1.60, 1.66, y))), -s, .012)
def bob(P, b): return hanging(P, b, .017 + .007 * step(1.69, 1.76, P[1]) + .006 * step(1.66, 1.56, P[1]) - .009 * np.exp(-((P[0] + .012) / .0045) ** 2) * step(1.73, 1.75, P[1]) + comb(P, 31, .0010), LOW['bob'])
def long(P, b): return hanging(P, b, .016 + .007 * step(1.69, 1.76, P[1]) + .003 * step(1.66, 1.50, P[1]) - .009 * np.exp(-(P[0] / .0045) ** 2) * step(1.73, 1.75, P[1]) + comb(P, 27, .0015, .10), LOW['long'])
def pony(P, b): d = shell(P, b, .0105 + comb(P, 44, .0009), 1.733); d = ears_free(P, d); t = limb(P, [(0, 1.716, -.108), (0, 1.722, -.142), (0, 1.660, -.158), (0, 1.560, -.140), (0, 1.470, -.128)], [.013, .025, .027, .021, .005], k=.02) + .0014 * np.sin(P[0] * 420 + P[1] * 25); return np.minimum(join(d, t, .012), length(np.abs(length(P[0], P[1] - 1.717) - .0155), P[2] + .114) - .0045)
def bun(P, b): d = ears_free(P, shell(P, b, .0105 + comb(P, 44, .0009), 1.733)); q = ball(P, (0, 1.762, -.078), (.036, .032, .034)); a = np.arctan2(P[1] - 1.762, P[0]); return join(d, q + .0018 * np.sin(a * 7 + length(P[0], P[1] - 1.762) * 260), .008)
def jaw(P, b, t): Q = mirrored(P); y = 1.648 - .072 * step(.0, .040, P[2]) + .045 * step(.052, .075, P[2]) * (1 - step(.020, .034, Q[0])); d = both(face(P, b) - t, np.maximum((P[1] - y) * .7, np.maximum(1.530 - P[1], .000 - P[2])), .010); lips = ball(Q, (0, 1.5925, .092), (.0245, .0105, .020)); return cut(cut(d, lips, .004), ball(Q, (0, 1.634, .10), (.0185, .020, .03)), .006)
def beard(P, b): Q = mirrored(P); t = .0050 + .0085 * (1 - step(1.552, 1.592, P[1])); return jaw(P, b, t + .0011 * np.sin(P[0] * 460 + P[1] * 60) + .0008 * np.sin(P[1] * 210 + P[0] * 300))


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
    s = along(P); a = armside(P) * (y > .75) if name not in ('jeans', 'shorts', 'cargo') else np.zeros_like(x); e = step(-.030, .030, s - .290); w = step(-.014, .014, s - .545); t = np.zeros_like(x); f = t
    if name == 'hands': u, v, q = hand_frame(P); t = step(.030, .052, q + .15 * (u - .05)) * step(.018, .040, u) * step(.0, .006, .030 - (v + .004) - .0) * (q > .034 + .02 * step(.075, .09, u)) * w; f = (w - t) * step(.074, .098, u)
    c = step(-.03, .05, s) if True else 0; add('sleeve', a * (1 - e) * (1 - c)); add('upperarm', a * (1 - e) * c); add('lowerarm', a * e * (1 - w)); add('thumb', a * e * t); add('fingers', a * e * f); add('hand', a * e * (w - t - f)); r = 1 - a
    if name in ('tee', 'shirt', 'hoodie', 'jacket', 'blazer'): g = .75 * (1 - step(.84, .985, y))   # what hangs below the belt follows the legs, but not all the way
    else: g = 1 - step(.845, .965, y)
    left = step(-.012, .012, x) if name in ('jeans', 'shorts', 'cargo', 'limbs') else step(-.07, .07, x); k = 1 - step(.450, .552, y); o = 1 - step(.070, .125, y); o = np.ones_like(o) * (name in ('sneakers', 'boots')) * (1 - step(.10, .17, y) * .8) + o * (name not in ('sneakers', 'boots'))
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
def patches(f, lo, hi, h, keep, fine):
    """The whole at h, and boxes of finer mesh in it. They overlap by a little on the same surface, so there is no seam."""
    inside = lambda P, B, m: np.all([(np.abs(P[0]) if B[3] and i == 0 else P[i]) > (-1 if B[3] and i == 0 else B[0][i] + m) for i in range(3)] + [(np.abs(P[0]) if B[3] and i == 0 else P[i]) < B[1][i] - m for i in range(3)], 0)
    out = [nets(f, lo, hi, h, lambda P: keep(P) & ~np.any([inside(P, B, h) for B in fine], 0))]
    for B in fine: L, H = np.array(B[0]) - .006, np.array(B[1]) + .006; L[0] = -H[0] if B[3] else L[0]; out.append(nets(f, L, H, B[2], lambda P: inside(P, B, 0) & ~np.any([inside(P, C, B[2]) for C in fine if C[2] < B[2]] or [np.zeros(len(P[0]), bool)], 0)))
    n = np.cumsum([0] + [len(P) for P, _, _ in out]); return np.concatenate([o[0] for o in out]), np.concatenate([o[1] for o in out]), np.concatenate([o[2] + k for o, k in zip(out, n)])
def shade(f, P, N):  # how open a place is: 1 on a plain surface, 0 at the bottom of a hole
    a = np.zeros(len(P)); 
    for h, w in ((.003, .30), (.008, .28), (.018, .24), (.036, .18)): a += w * np.clip(f(tuple((P + N * h).T)) / h, -.2, 1.05)
    return np.clip(.12 + .88 * a, 0, 1)
def relax(W, T, n):
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); c = np.bincount(E.ravel(), minlength=len(W)).astype(F)[:, None]
    for _ in range(n): S = np.zeros_like(W); [np.add.at(S, E[:, a], W[E[:, 1 - a]]) for a in (0, 1)]; W = W * .5 + S / np.maximum(c, 1) * .5
    return W
def write(name, b, P, N, T, W, A):
    """'YOU1', points, triangles (uint32); positions int16 of 1/16000 m from y=.9 up; normals int8 x3 and how open the place is (hair: how far from its edge) 0 to 127; bones uint8 x4; weights uint8 x4; triangles uint16 or uint32."""
    o = np.argsort(-W, axis=1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / np.maximum(w.sum(1, keepdims=True), 1e-6); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, name + ('' if name in SHARED else '-b' if b else '-a') + '.bin'); pad = lambda r: r + b'\0' * (-len(r) % 4)
    with open(path, 'wb') as f:
        f.write(b'YOU1' + np.array([len(P), len(T)], np.uint32).tobytes()); f.write(pad(np.round((P - [0, .9, 0]) * 16000).astype(np.int16).tobytes())); f.write(np.round(np.column_stack([N, A]) * 127).astype(np.int8).tobytes()); f.write(o.astype(np.uint8).tobytes()); f.write(wi.astype(np.uint8).tobytes()); f.write(pad(T.astype(np.uint16 if len(P) < 65536 else np.uint32).tobytes()))
    print(f'{os.path.basename(path):16} {len(P):6} points {len(T):6} triangles {os.path.getsize(path) // 1024} KB', flush=True)

HB = ((-.14, 1.30, -.20), (.14, 1.83, .14)); TB = ((-.56, .78, -.19), (.56, 1.56, .22)); LB = ((-.24, .02, -.18), (.24, 1.05, .19)); FB = ((-.20, -.01, -.13), (.20, .24, .22))
HAIR = {n: (globals()[n], ((-.14, 1.31, -.20), (.14, 1.83, .13)), .0048) for n in ('buzz', 'short', 'side', 'curls', 'bob', 'long', 'pony', 'bun', 'beard')}
SHARED = {*HAIR, 'sneakers', 'boots'}  # one size fits both builds
PIECES = {
    'head': (lambda P, b: join(head(P, b), torso(P, b), .035), ((-.17, 1.36, -.14), (.17, 1.80, .13)), .0044, lambda P: P[1] > 1.385),
    'hands': (lambda P, b: join(hand(P, b), arm(P, b), .012), ((.40, .74, -.07), (.66, 1.06, .10)), .0033, lambda P: along(P) > .490),
    'limbs': (lambda P, b: np.minimum(arm(P, b), np.maximum(join(leg(P, b), foot(P), .03), P[1] - .72)), ((-.56, .03, -.16), (.56, 1.42, .18)), .0088, lambda P: ((along(P) > .06) & (P[1] > .75) & (along(P) < .505)) | (P[1] < .68)),
    'tee': (tee, TB, .0068), 'shirt': (shirt, TB, .0068), 'hoodie': (hoodie, TB, .0074), 'jacket': (jacket, TB, .0072), 'blazer': (blazer, TB, .0076), 'jeans': (jeans, LB, .0088), 'shorts': (shorts, LB, .0088), 'cargo': (cargo, LB, .0088), 'sneakers': (sneakers, FB, .0046), 'boots': (boots, FB, .0048), **HAIR}
# Finer parts: from, to, how fine, on both sides.
COLLAR = ((0, 1.375, -.170), (.135, 1.550, .125), .0036, True)
FINE = {**{n: [COLLAR] for n in ('shirt', 'hoodie', 'jacket')}, 'tee': [COLLAR, ((.200, 1.190, -.095), (.370, 1.360, .095), .0042, True)], 'cargo': [((.095, .565, -.075), (.215, .750, .085), .0058, True)], 'blazer': [((0, 1.10, .015), (.110, 1.390, .150), .0042, True), COLLAR], 'head': [((0, 1.572, .045), (.056, 1.690, .125), .0021, True), ((0, 1.578, .068), (.052, 1.676, .125), .00135, True), ((.058, 1.600, -.045), (.105, 1.685, .025), .0020, True)]}
def edge(name, b, P):  # how far from where the hair ends, in parts of 14 mm
    P = tuple(P.T); s = -scalp(P, b, 1.733)
    if name == 'beard': return np.clip(np.minimum((1.648 - .072 * step(.0, .040, P[2]) + .045 * step(.052, .075, P[2]) * (1 - step(.020, .034, np.abs(P[0]))) - P[1]), np.minimum(P[2] + .004, P[1] - 1.524)) / .014, 0, 1)
    if name == 'curls': s = np.maximum(-scalp(P, b, 1.722, 1.560, 1.612), 0) + .009
    if name in LOW: s = np.maximum(s, np.where(P[1] < 1.76, fringe(P, LOW[name], .016) * .7, -1.))
    if name in ('pony', 'bun'): s = np.where(P[2] < -.112, .014 if name == 'bun' else np.minimum(.014, (P[1] - 1.455) * .25), s)
    return np.clip(s / .014, 0, 1)
def make(name, b):
    f, (lo, hi), h, *keep = PIECES[name]; f1 = lambda P: f(P, b); P, N, T = patches(f1, lo, hi, h, keep[0] if keep else lambda P: np.ones(len(P[0]), bool), FINE[name]) if name in FINE else nets(f1, lo, hi, h, keep[0] if keep else None); A = edge(name, b, P) if name in HAIR else shade(f1, P, N)
    if name == 'hands': n = len(P); A = np.concatenate([A, A]); P = np.concatenate([P, P * [-1, 1, 1]]); N = np.concatenate([N, N * [-1, 1, 1]]); T = np.concatenate([T, T[:, ::-1] + n])
    write(name, b, P, N, T, relax(weights(tuple(P.T), name), T, 6 if name in ('tee', 'shirt', 'hoodie', 'jacket', 'blazer', 'jeans', 'shorts', 'cargo', 'limbs') else 2), A)
if __name__ == '__main__':
    for n in sys.argv[1:] or PIECES:
        for b in (0, 1)[:1 if n in SHARED else 2]: make(n, b)
