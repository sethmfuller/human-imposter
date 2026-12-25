#!/usr/bin/env python3
"""Turn the generated model of the Titan Bulwark into the two files the game loads.

  python3 -I tools/pack_titan.py model-sources/titan.glb

It is one closed mesh with one picture. This turns it to the front, finds its white plates by their colour, and cuts it
at the joints so that every plate stays whole. Only the left arm and leg are kept: bulwark.js mirrors them. The dark balls
in the joints close the cuts. Metres, soles at 0, facing +z, and the joint each piece moves on at its origin.

  dist/assets/titan.glb      hips, chest, arm, fore, thigh, shin and foot with their picture
  dist/assets/titan-far.glb  the same, light and with one colour per point

Needs numpy, Pillow and gltfpack (`npx --yes gltfpack`, or set GLTFPACK).
"""
import io, json, os, pathlib, shlex, struct, subprocess, sys, tempfile

import numpy as np
from PIL import Image

UNIT, SOLE, TURN, SIDE = 2.45, -.9503, 23, .02  # metres per unit of the file, how low its soles are, degrees it looks aside, and how far
# Joint of each piece in the file's units, once it faces the front; the ball that fills it; triangles near and far. JOINTS in bulwark.js has the same places in metres.
PIECES = {
    'hips': ((0, -.12, -.04), .17, 5000, 500),
    'chest': ((0, -.03, -.05), .2, 17000, 1700),
    'arm': ((.4, .55, -.08), .2, 7000, 600),
    'fore': ((.57, .15, -.11), .115, 12000, 700),
    'thigh': ((.24, -.15, -.01), .155, 5000, 400),
    'shin': ((.31, -.41, -.02), .135, 5000, 400),
    'foot': ((.32, -.74, -.07), .125, 4000, 400),
}
# More of the same, so that nobody can look through the trunk: middle and half axes.
FILL = {'chest': [((0, .5, -.04), (.3, .36, .26)), ((.3, .59, -.08), (.14, .19, .19)), ((-.3, .59, -.08), (.14, .19, .19)), ((0, .73, -.04), (.36, .11, .2)), ((0, .1, -.06), (.24, .16, .19))], 'hips': [((0, -.17, -.02), (.2, .12, .13))]}
WHITE = 88  # a plate is brighter than this, out of 255
CRUMB = .006  # and whatever is smaller than this does not hang in the air by itself
KIND = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def load(path):
    data = pathlib.Path(path).read_bytes()
    size = struct.unpack('<I', data[12:16])[0]
    return json.loads(data[20:20 + size]), data[28 + size:]


def read(doc, body, i):
    a = doc['accessors'][i]
    v = doc['bufferViews'][a['bufferView']]
    n = WIDE[a['type']]
    q = np.frombuffer(body, KIND[a['componentType']], a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0))
    return q.reshape(-1, n)


def write(path, parts, skin):
    """One GLTF file with a mesh of its own for each part: {name: {attribute: array, 'index': array}}."""
    views, accessors, meshes, blob = [], [], [], bytearray()

    def add(a, kind):
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': a.nbytes})
        accessors.append({'bufferView': len(views) - 1, 'componentType': 5125 if a.dtype == np.uint32 else 5126, 'count': len(a), 'type': kind})
        if kind == 'VEC3':
            accessors[-1].update(min=a.min(0).tolist(), max=a.max(0).tolist())
        blob.extend(a.tobytes())
        return len(accessors) - 1

    for name, p in parts.items():
        prim = {'attributes': {k: add(a.astype('f4'), f'VEC{a.shape[1]}') for k, a in p.items() if k != 'index'}, 'indices': add(p['index'].astype('u4').ravel(), 'SCALAR')}
        if skin:
            prim['material'] = 0
        meshes.append({'name': name, 'primitives': [prim]})
    path.with_suffix('.bin').write_bytes(blob)
    g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(meshes)))}], 'nodes': [{'mesh': i, 'name': m['name']} for i, m in enumerate(meshes)],
         'meshes': meshes, 'accessors': accessors, 'bufferViews': views, 'buffers': [{'uri': path.with_suffix('.bin').name, 'byteLength': len(blob)}]}
    if skin:
        g.update(images=[{'uri': f'{n}.jpg'} for n in ('colour', 'rough', 'bumps')], samplers=[{}], textures=[{'source': i, 'sampler': 0} for i in range(3)],
                 materials=[{'name': 'titan', 'normalTexture': {'index': 2}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 1}}}])
    path.write_text(json.dumps(g))


def groups(links, n):
    """For each of n points the lowest number among those it hangs together with."""
    own = np.arange(n)
    while True:
        was = own.copy()
        low = np.minimum(own[links[:, 0]], own[links[:, 1]])
        for at in (links[:, 0], links[:, 1], was[links[:, 0]], was[links[:, 1]]):
            np.minimum.at(own, at, low)
        own = own[own]
        if (own == was).all():
            return own


def place(p):
    """Which piece a point belongs to, by where it is."""
    x, y = np.abs(p[:, 0]), p[:, 1]
    side = np.interp(y, [-.2, .1, .3, .4, .5, .7], [.49, .36, .377, .36, .33, .335])
    arm = (x > side) & (y < .75) & (y > -.5)
    leg = ~arm & (x > .165) & (y < .02) | (y < -.38) & ~arm
    names = list(PIECES)
    out = np.where(y > -.03, names.index('chest'), names.index('hips'))
    out[arm] = np.where(y[arm] > .15, names.index('arm'), names.index('fore'))
    out[leg] = np.where(y[leg] > -.42, names.index('thigh'), np.where(y[leg] > -.73, names.index('shin'), names.index('foot')))
    return out


def cut(p, faces, bright, size):
    """The piece of every triangle, with every plate in one of them."""
    _, spot = np.unique(np.round(p * 2e4).astype(int), axis=0, return_inverse=True)
    g = spot.ravel()[faces]
    n = g.max() + 1
    each = np.bincount(g.ravel(), np.repeat(size, 3), n).clip(1e-12)
    for _ in range(3):  # over the scratches
        bright = (np.bincount(g.ravel(), np.repeat(bright * size, 3), n) / each)[g].mean(1)
    middle = p[faces].mean(1)
    kind = place(middle)
    white = bright > WHITE
    # Between collar and shoulder plate it is dark, and belongs to the trunk.
    kind[(bright <= WHITE) & (kind == 2) & (middle[:, 1] > .64)] = 1
    # The plates of the belly and of the arm touch, so nothing holds together across that line.
    w = g[white]
    arm = np.isin(place(p), [2, 3])[faces[white]]
    whole = arm.all(1) | ~arm.any(1)
    own = groups(np.concatenate([w[whole][:, :2], w[whole][:, 1:]]), n)[w[:, 0]]
    k = np.unique(own, return_inverse=True)[1].ravel()
    votes = np.zeros((k.max() + 1, len(PIECES)))
    np.add.at(votes, (k, kind[white]), size[white])
    clear = votes.max(1) > .6 * votes.sum(1)
    kind[white] = np.where(clear[k], votes.argmax(1)[k], kind[white])
    # Crumbs go to whatever is around them.
    for _ in range(3):
        same = groups(np.concatenate([(g * len(PIECES) + kind[:, None])[:, :2], (g * len(PIECES) + kind[:, None])[:, 1:]]), n * len(PIECES))[g[:, 0] * len(PIECES) + kind]
        k = np.unique(same, return_inverse=True)[1].ravel()
        crumb = np.bincount(k, size)[k] < CRUMB
        around = np.zeros((n, len(PIECES)))
        for i in range(3):
            np.add.at(around, (g[~crumb, i], kind[~crumb]), size[~crumb])
        votes = np.zeros((k.max() + 1, len(PIECES)))
        for i in range(3):
            np.add.at(votes, k[crumb], around[g[crumb, i]])
        found = crumb & (votes.max(1)[k] > 0)
        kind[found] = votes.argmax(1)[k][found]
    return kind


def ball(r, at, uv, rows=10, cols=16):
    a, b = np.meshgrid(np.linspace(0, np.pi, rows + 1), np.linspace(0, 2 * np.pi, cols + 1), indexing='ij')
    n = np.stack([np.sin(a) * np.cos(b), np.cos(a), -np.sin(a) * np.sin(b)], -1).reshape(-1, 3)
    i, j = [q.ravel() for q in np.meshgrid(np.arange(rows), np.arange(cols), indexing='ij')]
    o = i * (cols + 1) + j
    f = np.concatenate([np.stack([o, o + cols + 1, o + 1], 1)[i > 0], np.stack([o + 1, o + cols + 1, o + cols + 2], 1)[i < rows - 1]])
    return n * r + at, n / r / np.linalg.norm(n / r, axis=1)[:, None], np.tile(uv, (len(n), 1)), f


def main(src):
    out = pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'assets'
    pack = shlex.split(os.environ.get('GLTFPACK', 'npx --yes gltfpack'))
    doc, body = load(src)

    def picture(ref, edge):
        v = doc['bufferViews'][doc['images'][doc['textures'][ref['index']]['source']]['bufferView']]
        o = v.get('byteOffset', 0)
        return Image.open(io.BytesIO(body[o:o + v['byteLength']])).convert('RGB').resize((edge, edge), Image.LANCZOS)

    only = doc['meshes'][0]['primitives'][0]
    at = {k: read(doc, body, i) for k, i in only['attributes'].items()}
    faces = read(doc, body, only['indices']).reshape(-1, 3).astype(int)
    mat = doc['materials'][0]
    pbr = mat['pbrMetallicRoughness']
    c, s = np.cos(np.radians(TURN)), np.sin(np.radians(TURN))
    turn = lambda v: np.stack([v[:, 0] * c - v[:, 2] * s, v[:, 1], v[:, 0] * s + v[:, 2] * c], 1)
    P, N, UV = turn(at['POSITION']) - [SIDE, 0, 0], turn(at['NORMAL']), at['TEXCOORD_0']
    small = np.asarray(picture(pbr['baseColorTexture'], 1024))
    pixel = lambda uv: small[np.clip((uv[:, 1] * 1024).astype(int), 0, 1023), np.clip((uv[:, 0] * 1024).astype(int), 0, 1023)]
    v = P[faces]
    size = np.linalg.norm(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]), axis=1) / 2
    bright = pixel(UV[faces].mean(1)).mean(1)
    kind = cut(P, faces, bright, size)
    # The balls look like the dullest dark grey there is.
    dull = np.asarray(picture(pbr['metallicRoughnessTexture'], 1024))[..., 1]
    uv = UV[faces].mean(1)
    dull = dull[np.clip((uv[:, 1] * 1024).astype(int), 0, 1023), np.clip((uv[:, 0] * 1024).astype(int), 0, 1023)].astype(float)
    dark = uv[np.argmax(dull - 4 * np.abs(bright - 44) - 9. * np.ptp(pixel(uv), axis=1))]

    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        for name, ref, edge, q in (('colour', pbr['baseColorTexture'], 2048, 84), ('rough', pbr['metallicRoughnessTexture'], 1024, 82), ('bumps', mat['normalTexture'], 2048, 84)):
            picture(ref, edge).save(tmp / f'{name}.jpg', quality=q)
        near, far = {}, {}
        for n, (name, (joint, r, *_)) in enumerate(PIECES.items()):
            mine = kind == n
            if name not in ('hips', 'chest'):
                mine &= v[:, :, 0].mean(1) > 0
            used, f = np.unique(faces[mine], return_inverse=True)
            f = f.reshape(-1, 3)
            p, q, uv = P[used], N[used], UV[used]
            for middle, axes in [(joint, (r, r, r)), *FILL.get(name, [])]:
                a, b, d, more = ball(np.array(axes), middle, dark)
                f = np.concatenate([f, more + len(p)])
                p, q, uv = np.concatenate([p, a]), np.concatenate([q, b]), np.concatenate([uv, d])
            p = (p - joint) * UNIT
            near[name] = {'POSITION': p, 'NORMAL': q, 'TEXCOORD_0': uv, 'index': f}
            # The far one: one point for each place, with the mean of the colours that meet there, so that no seams are left.
            spots, back = np.unique(np.round(p * 1e5).astype('i8'), axis=0, return_inverse=True)
            back = back.ravel()
            px = (pixel(uv) / 255.) ** 2.2  # as linear light, the way colours per point are read
            col = np.stack([np.bincount(back, px[:, k]) for k in range(3)], 1) / np.bincount(back)[:, None]
            g = back[f]
            g = g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]
            far[name] = {'POSITION': spots / 1e5, 'COLOR_0': col, 'index': g}
            print(f'{name}: {len(f)} triangles, from', p.min(0).round(3), 'to', p.max(0).round(3), 'joint', [round(float(a), 3) for a in ((joint[0]) * UNIT, (joint[1] - SOLE) * UNIT, joint[2] * UNIT)])
        # gltfpack takes one share for a whole file, so each piece is made lighter by itself first.
        for suffix, parts, col, more in (('', near, 2, ['-se', '0.03']), ('-far', far, 3, ['-se', '0.3', '-sv'])):
            for name, part in parts.items():
                write(tmp / f'{name}{suffix}.gltf', {name: part}, False)
                share = PIECES[name][col] / len(part['index'])
                subprocess.run([*pack, '-i', tmp / f'{name}{suffix}.gltf', '-o', tmp / f'{name}{suffix}-out.glb', '-noq', '-kv', '-kn', '-si', f'{share:.5f}', *more], check=True)
                d, b = load(tmp / f'{name}{suffix}-out.glb')
                q = d['meshes'][0]['primitives'][0]
                part.clear()
                part.update({k: read(d, b, i) / (255 if d['accessors'][i]['componentType'] == 5121 else 1) for k, i in q['attributes'].items()}, index=read(d, b, q['indices']).astype('u4').reshape(-1, 3))
                print(f'{name}{suffix}: {len(part["index"])} triangles')
            write(tmp / f'titan{suffix}.gltf', parts, not suffix)
            target = out / f'titan{suffix}.glb'
            subprocess.run([*pack, '-i', tmp / f'titan{suffix}.gltf', '-o', target, '-noq', '-kn', '-km', '-kv'], check=True)
            print(f'{target.name}: {target.stat().st_size / 1e6:.2f} MB')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
