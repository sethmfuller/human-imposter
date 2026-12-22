#!/usr/bin/env python3
"""Repair Bob's generated mesh so that all six legs can move on their own.

  python3 tools/repair_bob.py assets/characters/bob/trellis2-1797905970386.glb /tmp/bob.glb
  python3 tools/pack_resident.py /tmp/bob.glb bob --colours

The generator left the rear pair of legs without thighs: their shins grow out of the middle legs' thighs. This takes those
shins off, closes the holes, and gives him rear legs that are a mirror image of the front ones, facing back. It also drops
loose crumbs: those that float around the head without touching it, and shells hidden inside the shins.
"""
import json, math, pathlib, struct, sys
from array import array

FLOOR = .3512                                                    # the lowest point, in the file's own coordinates
HIP, KNEE = (.120, .195, -.055), (.290, .385, -.165)             # middle thigh, left side, measured from the floor
LEG = [(.060, .170, .000), (.203, .312, .195), (.325, .155, .305), (.355, .000, .345)]  # front leg: hip, knee, ankle, sole
BACK = .085                                                      # how far behind the middle of the body the mirrored hips go
CUT = .047                                                       # where a rear shin is cut loose: this far from the axis of the middle thigh
BALL, ROUND = (.237, .356, -.152), .031                          # its knee, half sunk into that thigh
CRUMB = 60                                                       # floating pieces smaller than this many points are dropped

sub = lambda a, b: tuple(x - y for x, y in zip(a, b))
add = lambda a, b: tuple(x + y for x, y in zip(a, b))
mul = lambda a, k: tuple(x * k for x in a)
dot = lambda a, b: sum(x * y for x, y in zip(a, b))
unit = lambda a: mul(a, 1 / math.sqrt(dot(a, a)))
flip = lambda a: (-a[0], a[1], a[2])

def along(p, a, b):
    """How far along the line a-b a point is (0 to 1), and its distance from that line."""
    d = sub(b, a); t = dot(sub(p, a), d) / dot(d, d); off = sub(p, add(a, mul(d, t)))
    return t, math.sqrt(dot(off, off))

def main(src, out):
    data = pathlib.Path(src).read_bytes(); size = struct.unpack('<I', data[12:16])[0]
    doc, body = json.loads(data[20:20 + size]), data[28 + size:]
    prim = doc['meshes'][0]['primitives'][0]
    def read(i, code, n):
        a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        L = array(code); L.frombytes(body[o:o + a['count'] * (1 if a['type'] == 'SCALAR' else n) * 4]); return [tuple(L[k:k + n]) for k in range(0, len(L), n)]
    P = [(x, y + FLOOR, z) for x, y, z in read(prim['attributes']['POSITION'], 'f', 3)]
    N, T = read(prim['attributes']['NORMAL'], 'f', 3), read(prim['attributes']['TEXCOORD_0'], 'f', 2)
    F = read(prim['indices'], 'I', 3)
    # Texture seams split the surface, so work on points joined by position.
    ids, spot = {}, []
    for p in P: spot.append(ids.setdefault(tuple(round(c * 2e4) for c in p), len(ids)))
    where = [None] * len(ids)
    for i, s in enumerate(spot): where[s] = P[i]
    near = [set() for _ in where]
    for f in F:
        a, b, c = (spot[i] for i in f); near[a] |= {b, c}; near[b] |= {a, c}; near[c] |= {a, b}
    def flood(start, ok):
        seen, todo = set(start), list(start)
        while todo:
            for j in near[todo.pop()]:
                if j not in seen and ok(j): seen.add(j); todo.append(j)
        return seen
    left, pieces = set(range(len(where))), []
    while left: pieces.append(flood([next(iter(left))], lambda j: True)); left -= pieces[-1]
    crumbs = set().union(*(s for s in pieces if len(s) < CRUMB and min(where[i][1] for i in s) > .4))
    crumbs |= set().union(*(s for s in pieces if len(s) < 2000 and all(abs(where[i][0]) > .19 and where[i][2] < -.14 for i in s)))
    out_left = lambda p: p if p[0] > 0 else flip(p)
    shins = {j for j, p in enumerate(where) if math.dist(out_left(p), BALL) < ROUND}
    for side in (1, -1):
        foot = [i for i, p in enumerate(where) if .2 < p[0] * side < .32 and p[2] < -.29 and p[1] < .1 and i not in crumbs]
        shin = flood(foot, lambda j: where[j][0] * side > 0 and along(out_left(where[j]), HIP, KNEE)[1] > CUT)
        assert 100 < len(shin) < 2500, f'a rear shin was not found ({len(shin)} points)'
        shins |= shin
    # Splinters of the old joint go as well: whatever is left there without being part of the thigh.
    shins |= {j for j, p in enumerate(where) if math.dist(out_left(p), BALL) < .062 and along(out_left(p), HIP, KNEE)[1] > .042}
    whole = flood([max(range(len(where)), key=lambda j: where[j][1] if j not in crumbs else 0)], lambda j: j not in shins)
    shins |= {j for j, p in enumerate(where) if j not in whole and math.dist(out_left(p), BALL) < .125}
    faces = [f for f in F if not any(spot[i] in crumbs or spot[i] in shins for i in f)]
    rim = {}
    for f in F:
        for k in range(3):
            a, b = f[k], f[(k + 1) % 3]
            if spot[f[k - 1]] in shins and spot[a] not in shins and spot[b] not in shins: rim[spot[a]] = (spot[b], a, b)
    while rim:
        _, (n, a, b) = rim.popitem(); loop = [(a, b)]
        while n in rim: n, a, b = rim.pop(n); loop.append((a, b))
        if len(loop) < 3: continue
        mid = mul(tuple(map(sum, zip(*(P[a] for a, _ in loop)))), 1 / len(loop)); m = out_left(mid)
        away = unit(sub(m, add(HIP, mul(sub(KNEE, HIP), along(m, HIP, KNEE)[0])))); away = away if mid[0] > 0 else flip(away)
        P.append(add(mid, mul(away, .004))); N.append(away); T.append(T[loop[0][0]]); spot.append(-1)
        faces += [(a, b, len(P) - 1) for a, b in loop]
        print(f'closed a hole of {len(loop)} edges')
    # The rear legs.
    def leg(j):
        p = where[j]
        if p[0] < .02 or p[2] < .02 or p[1] > .345: return False
        (t, d), (u, e), (v, f) = (along(p, LEG[i], LEG[i + 1]) for i in range(3))
        return .22 < t < 1.2 and d < .058 or -.1 < u < 1.1 and e < .05 or v > -.1 and f < .09
    front = flood([min(range(len(where)), key=lambda j: math.dist(where[j], (.40, 0, .375)))], leg)
    chosen = [f for f in F if all(spot[i] in front for i in f)]
    for mirror in (False, True):
        new = {}
        for f in chosen:
            for i in f:
                if i not in new:
                    p, n = P[i], N[i]; p, n = (p[0], p[1], -p[2] - BACK), (n[0], n[1], -n[2]); new[i] = len(P)
                    P.append(flip(p) if mirror else p); N.append(flip(n) if mirror else n); T.append(T[i])
            a, b, c = (new[i] for i in f); faces.append((a, b, c) if mirror else (a, c, b))
    print(f'{len(crumbs)} loose points dropped, {len(chosen)} triangles in each rear leg, {len(faces)} triangles in all')
    # Write it all again; only the pictures are taken over as they are.
    used = sorted({i for f in faces for i in f}); at = {i: k for k, i in enumerate(used)}
    chunks, views, acc = b'', [], []
    def store(raw, **more):
        nonlocal chunks
        views.append({'buffer': 0, 'byteOffset': len(chunks), 'byteLength': len(raw)}); chunks += raw + b'\0' * (-len(raw) % 4)
        if more: acc.append({'bufferView': len(views) - 1, **more})
        return len(views) - 1
    store(array('I', [at[i] for f in faces for i in f]).tobytes(), componentType=5125, type='SCALAR', count=len(faces) * 3)
    pos = [(P[i][0], P[i][1] - FLOOR, P[i][2]) for i in used]
    store(array('f', [c for p in pos for c in p]).tobytes(), componentType=5126, type='VEC3', count=len(used), min=[min(c) for c in zip(*pos)], max=[max(c) for c in zip(*pos)])
    store(array('f', [c for i in used for c in N[i]]).tobytes(), componentType=5126, type='VEC3', count=len(used))
    store(array('f', [c for i in used for c in T[i]]).tobytes(), componentType=5126, type='VEC2', count=len(used))
    for image in doc['images']:
        v = doc['bufferViews'][image['bufferView']]; o = v.get('byteOffset', 0); image['bufferView'] = store(body[o:o + v['byteLength']])
    prim.update(indices=0, attributes={'POSITION': 1, 'NORMAL': 2, 'TEXCOORD_0': 3})
    doc.update(accessors=acc, bufferViews=views, buffers=[{'byteLength': len(chunks)}])
    head = json.dumps(doc).encode(); head += b' ' * (-len(head) % 4)
    pathlib.Path(out).write_bytes(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(chunks)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(chunks), b'BIN\0') + chunks)

if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(*sys.argv[1:])
