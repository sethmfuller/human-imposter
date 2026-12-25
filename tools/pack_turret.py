#!/usr/bin/env python3
"""Turn the generated model of the auto turret into the two files the game loads.

  python3 -I tools/pack_turret.py model-sources/turret.glb

It is one mesh with one picture. This cuts it at two heights into what stands, what turns and what tilts, and puts each
where turret.js expects it: metres, the barrels towards +z, up is +y, and the joint each piece moves on at the origin.

  dist/assets/turret.glb      foot, neck and gun with their picture
  dist/assets/turret-far.glb  the same, light and with one colour per point

Needs numpy, Pillow and gltfpack (`npx --yes gltfpack`, or set GLTFPACK).
"""
import io, json, os, pathlib, shlex, struct, subprocess, sys, tempfile

import numpy as np
from PIL import Image

UNIT = 1.3  # metres per unit of the file
MIDDLE = .357  # where the ring is, along the barrels
# Between which heights each piece lies in the file, the height of its joint, and its triangles near and far. SHAPE in turret.js has the same heights in metres.
PIECES = {
    'foot': (-1, -.088, -.539, 6500, 700),
    'neck': (-.088, .1, -.088, 1500, 200),
    'gun': (.1, 1, .06, 9000, 1300),
}
FORK = (.13, .56)  # the neck is only between these, along the barrels; whatever else is as low belongs to the gun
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
                 materials=[{'name': 'turret', 'normalTexture': {'index': 2}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 1}}}])
    path.write_text(json.dumps(g))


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
    faces = read(doc, body, only['indices']).reshape(-1, 3)
    mat = doc['materials'][0]
    pbr = mat['pbrMetallicRoughness']
    # Small, so that each pixel is already an average; as linear light, the way colours per point are read.
    paint = (np.asarray(picture(pbr['baseColorTexture'], 512)) / 255.) ** 2.2
    middle = at['POSITION'][faces].mean(1)
    fork = (middle[:, 0] > FORK[0]) & (middle[:, 0] < FORK[1])
    kind = np.where(middle[:, 1] <= PIECES['foot'][1], 0, np.where(fork & (middle[:, 1] <= PIECES['neck'][1]), 1, 2))

    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        for name, ref, edge, q in (('colour', pbr['baseColorTexture'], 1024, 84), ('rough', pbr['metallicRoughnessTexture'], 512, 82), ('bumps', mat['normalTexture'], 1024, 84)):
            picture(ref, edge).save(tmp / f'{name}.jpg', quality=q)
        near, far = {}, {}
        turn = lambda v: np.stack([v[:, 2], v[:, 1], -v[:, 0]], 1)  # the barrels point to -x in the file
        for n, (name, (lo, hi, joint, *_)) in enumerate(PIECES.items()):
            used, f = np.unique(faces[kind == n], return_inverse=True)
            f = f.reshape(-1, 3)
            p = at['POSITION'][used].copy()
            # Points of triangles that cross a cut are moved onto it, so that the edge is straight.
            cut = (p[:, 0] > FORK[0]) & (p[:, 0] < FORK[1]) | (n == 0)
            p[cut, 1] = p[cut, 1].clip(lo, hi)
            p = turn((p - [MIDDLE, joint, 0]) * UNIT)
            uv = at['TEXCOORD_0'][used]
            near[name] = {'POSITION': p, 'NORMAL': turn(at['NORMAL'][used]), 'TEXCOORD_0': uv, 'index': f}
            # The far one: one point for each place, with the mean of the colours that meet there, so that no seams are left.
            spots, back = np.unique(np.round(p * 1e5).astype('i8'), axis=0, return_inverse=True)
            back = back.ravel()
            px = paint[np.clip((uv[:, 1] * 512).astype(int), 0, 511), np.clip((uv[:, 0] * 512).astype(int), 0, 511)]
            c = np.stack([np.bincount(back, px[:, k]) for k in range(3)], 1) / np.bincount(back)[:, None]
            g = back[f]
            g = g[(g[:, 0] != g[:, 1]) & (g[:, 1] != g[:, 2]) & (g[:, 0] != g[:, 2])]
            far[name] = {'POSITION': spots / 1e5, 'COLOR_0': c, 'index': g}
            print(f'{name}: {len(f)} triangles, from', p.min(0).round(3), 'to', p.max(0).round(3))
        # gltfpack takes one share for a whole file, so each piece is made lighter by itself first.
        for suffix, parts, col, more in (('', near, 3, ['-se', '0.03']), ('-far', far, 4, ['-se', '0.3', '-sv'])):
            for name, part in parts.items():
                write(tmp / f'{name}{suffix}.gltf', {name: part}, False)
                share = PIECES[name][col] / len(part['index'])
                subprocess.run([*pack, '-i', tmp / f'{name}{suffix}.gltf', '-o', tmp / f'{name}{suffix}-out.glb', '-noq', '-kv', '-kn', '-si', f'{share:.5f}', *more], check=True)
                d, b = load(tmp / f'{name}{suffix}-out.glb')
                q = d['meshes'][0]['primitives'][0]
                part.clear()
                part.update({k: read(d, b, i) / (255 if d['accessors'][i]['componentType'] == 5121 else 1) for k, i in q['attributes'].items()}, index=read(d, b, q['indices']).astype('u4').reshape(-1, 3))
                print(f'{name}{suffix}: {len(part["index"])} triangles')
            write(tmp / f'turret{suffix}.gltf', parts, not suffix)
            target = out / f'turret{suffix}.glb'
            subprocess.run([*pack, '-i', tmp / f'turret{suffix}.gltf', '-o', target, '-noq', '-kn', '-km', '-kv'], check=True)
            print(f'{target.name}: {target.stat().st_size / 1e6:.2f} MB')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
