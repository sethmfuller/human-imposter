#!/usr/bin/env python3
"""Turn the generated model of the three guns into the two files the game loads.

  python3 -I tools/pack_guns.py model-sources/guns.glb

The three guns stand above each other in one mesh with one picture. This takes them apart, gives each its own size, and
puts it where the hands expect it: metres, the barrel towards -z, up is +y, and the top of the grip at the origin.

  dist/assets/guns.glb      revolver, rifle and sniper with their picture, for the hands
  dist/assets/guns-far.glb  the same, light and with one colour per point: on the back, and on display in the stores

Needs numpy, Pillow and gltfpack (`npx --yes gltfpack`, or set GLTFPACK).
"""
import io, json, os, pathlib, shlex, struct, subprocess, sys, tempfile

import numpy as np
from PIL import Image

# Heights between which each gun lies in the file, metres per unit, the top of its grip there (x, y), and its triangles near and far.
GUNS = {
    'revolver': ((.38, 1), .32, (.41, .69), 16000, 1800),
    'rifle': ((-.2, .38), .6, (.0, .105), 18000, 2400),
    'sniper': ((-1, -.6), .85, (.315, -.83), 16000, 2600),
}
KIND = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f'}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

def main(src):
    out = pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'assets'
    pack = shlex.split(os.environ.get('GLTFPACK', 'npx --yes gltfpack'))
    data = pathlib.Path(src).read_bytes()
    size = struct.unpack('<I', data[12:16])[0]
    doc, body = json.loads(data[20:20 + size]), data[28 + size:]

    def read(i):
        a = doc['accessors'][i]
        v = doc['bufferViews'][a['bufferView']]
        n = WIDE[a['type']]
        q = np.frombuffer(body, KIND[a['componentType']], a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0))
        return q.reshape(-1, n)

    def picture(ref, edge):
        v = doc['bufferViews'][doc['images'][doc['textures'][ref['index']]['source']]['bufferView']]
        o = v.get('byteOffset', 0)
        return Image.open(io.BytesIO(body[o:o + v['byteLength']])).convert('RGB').resize((edge, edge), Image.LANCZOS)

    only = doc['meshes'][0]['primitives'][0]
    at = {k: read(i) for k, i in only['attributes'].items()}
    faces = read(only['indices']).reshape(-1, 3)
    mat = doc['materials'][0]
    pbr = mat['pbrMetallicRoughness']
    # Small, so that each pixel is already an average; as linear light, the way colours per point are read.
    paint = (np.asarray(picture(pbr['baseColorTexture'], 512)) / 255.) ** 2.2

    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        for name, ref, edge, q in (('colour', pbr['baseColorTexture'], 2048, 84), ('rough', pbr['metallicRoughnessTexture'], 1024, 84), ('bumps', mat['normalTexture'], 1024, 88)):
            picture(ref, edge).save(tmp / f'{name}.jpg', quality=q)

        def write(path, parts, material):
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
                if material:
                    prim['material'] = 0
                meshes.append({'name': name, 'primitives': [prim]})
            path.with_suffix('.bin').write_bytes(blob)
            g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(meshes)))}], 'nodes': [{'mesh': i, 'name': m['name']} for i, m in enumerate(meshes)],
                 'meshes': meshes, 'accessors': accessors, 'bufferViews': views, 'buffers': [{'uri': path.with_suffix('.bin').name, 'byteLength': len(blob)}]}
            if material:
                g.update(images=[{'uri': f'{n}.jpg'} for n in ('colour', 'rough', 'bumps')], samplers=[{}], textures=[{'source': i, 'sampler': 0} for i in range(3)],
                         materials=[{'name': 'guns', 'normalTexture': {'index': 2}, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicRoughnessTexture': {'index': 1}}}])
            path.write_text(json.dumps(g))

        near, far = {}, {}
        for name, ((lo, hi), unit, (x0, y0), many, few) in GUNS.items():
            y = at['POSITION'][:, 1]
            mine = (y > lo) & (y < hi)
            f = faces[mine[faces].all(1)]
            used, f = np.unique(f, return_inverse=True)
            f = f.reshape(-1, 3)
            turn = lambda v: np.stack([-v[:, 2], v[:, 1], v[:, 0]], 1)  # the barrel points to -x in the file
            p = turn((at['POSITION'][used] - [x0, y0, 0]) * unit)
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
            print(f'{name}: {len(f)} triangles, {np.ptp(p[:, 2]):.2f} m long, from', p.min(0).round(3), 'to', p.max(0).round(3))
            # gltfpack takes one share for a whole file, so each gun is made lighter by itself first.
        for suffix, parts, col, more in (('', near, 3, ['-se', '0.02']), ('-far', far, 4, ['-se', '0.2', '-sv'])):
            for name, part in parts.items():
                write(tmp / f'{name}{suffix}.gltf', {name: part}, False)
                share = GUNS[name][col] / len(part['index'])
                subprocess.run([*pack, '-i', tmp / f'{name}{suffix}.gltf', '-o', tmp / f'{name}{suffix}-out.glb', '-noq', '-kv', '-kn', '-si', f'{share:.5f}', *more], check=True)
                b = (tmp / f'{name}{suffix}-out.glb').read_bytes()
                n = struct.unpack('<I', b[12:16])[0]
                doc, body = json.loads(b[20:20 + n]), b[28 + n:]  # read() looks at these
                q = doc['meshes'][0]['primitives'][0]
                part.clear()
                part.update({k: read(i) / (255 if doc['accessors'][i]['componentType'] == 5121 else 1) for k, i in q['attributes'].items()}, index=read(q['indices']).astype('u4'))
                part['index'] = part['index'].reshape(-1, 3)
                print(f'{name}{suffix}: {len(part["index"])} triangles')
            write(tmp / f'guns{suffix}.gltf', parts, not suffix)
            target = out / f'guns{suffix}.glb'
            subprocess.run([*pack, '-i', tmp / f'guns{suffix}.gltf', '-o', target, '-noq', '-kn', '-km', '-kv'], check=True)
            print(f'{target.name}: {target.stat().st_size / 1e6:.2f} MB')

if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
