#!/usr/bin/env python3
"""Turn a generated character GLB into the three files the game loads.

  python3 tools/pack_resident.py concepts/some-model.glb tourist

Writes dist/assets/<name>.glb (close up), <name>-mid.glb and <name>-far.glb. The lighter two are bare shapes:
the game paints them with pictures it takes of the first one, because generated models have texture seams everywhere
and seams stop a mesh from being simplified. With --colours they carry the texture as one colour per point instead, for
bodies whose parts hide each other from the front and the back.

  python3 tools/pack_resident.py --crowd tourist sara warden

makes <name>-crowd.glb and <name>-stand.glb out of <name>-far.glb, for people far away and in the stands (throng.js). Needs ImageMagick (`magick`, or `convert` of version 6) and gltfpack (`npx --yes gltfpack`, or set GLTFPACK).
"""
import json, os, pathlib, shlex, shutil, struct, subprocess, sys, tempfile
from array import array

MAGICK = 'magick' if shutil.which('magick') else 'convert'  # version 6 has no `magick`
SIZES = {'': 34000, '-mid': 10000, '-far': 3000}  # triangles
CROWD = {'-crowd': (.32, .05), '-stand': (.13, .2)}  # share of the triangles of -far, and how far the shape may give

def lighter(names):
    out = pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'assets'
    pack = shlex.split(os.environ.get('GLTFPACK', 'npx --yes gltfpack'))
    for name in names:
        for suffix, (share, error) in CROWD.items():
            target = out / f'{name}{suffix}.glb'
            subprocess.run([*pack, '-i', out / f'{name}-far.glb', '-o', target, '-noq', '-si', str(share), '-se', str(error), '-sv', *(['-sa'] if error > .1 else [])], check=True)
            print(f'{target.name}: {target.stat().st_size / 1e3:.0f} kB')

def colours(doc, body, only, raw, tmp):
    """The texture's colour at every point, as the square root of linear light: eight bits are too few for dark cloth otherwise,
    and the game squares it again. Points at the same place share one, so that no seams come back."""
    def read(i, n):
        a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        L = array('f'); L.frombytes(body[o:o + a['count'] * n * 4]); return [tuple(L[k:k + n]) for k in range(0, len(L), n)]
    edge = 512  # small, so that each pixel is already an average
    subprocess.run([MAGICK, raw, '-resize', f'{edge}x{edge}!', '-depth', '8', f'rgb:{tmp / "c.rgb"}'], check=True)
    pix, sums, keys = (tmp / 'c.rgb').read_bytes(), {}, []
    for p, (u, v) in zip(read(only['attributes']['POSITION'], 3), read(only['attributes']['TEXCOORD_0'], 2)):
        o = (min(edge - 1, max(0, int(v * edge))) * edge + min(edge - 1, max(0, int(u * edge)))) * 3
        keys.append(tuple(round(c * 2e4) for c in p)); t = sums.setdefault(keys[-1], [0, 0, 0, 0])
        for k in range(3): t[k] += (pix[o + k] / 255) ** 2.2
        t[3] += 1
    return array('f', [(sums[k][c] / sums[k][3]) ** .5 for k in keys for c in range(3)]).tobytes()

def main(src, name, bake=False):
    out = pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'assets'
    pack = shlex.split(os.environ.get('GLTFPACK', 'npx --yes gltfpack'))
    data = pathlib.Path(src).read_bytes()
    if data[:4] != b'glTF':
        sys.exit(f'{src} is not a GLB file')
    size = struct.unpack('<I', data[12:16])[0]
    doc, body = json.loads(data[20:20 + size]), data[28 + size:]
    if len(doc['meshes']) != 1 or len(doc['meshes'][0]['primitives']) != 1:
        sys.exit('Expected one mesh with one material; join the parts first.')
    faces = doc['accessors'][doc['meshes'][0]['primitives'][0]['indices']]['count'] // 3
    pbr = doc['materials'][0]['pbrMetallicRoughness']
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        (tmp / 'm.bin').write_bytes(body)
        doc['buffers'] = [{'uri': 'm.bin', 'byteLength': len(body)}]
        for t in doc['textures']:
            webp = t.pop('extensions', {}).get('EXT_texture_webp', {})
            t['source'] = t.get('source', webp.get('source'))
        colour = doc['textures'][pbr['baseColorTexture']['index']]['source']
        for i, image in enumerate(doc['images']):
            view = doc['bufferViews'][image['bufferView']]
            start = view.get('byteOffset', 0)
            raw = tmp / f'raw{i}'
            raw.write_bytes(body[start:start + view['byteLength']])
            edge = 2048 if i == colour else 1024
            subprocess.run([MAGICK, raw, '-resize', f'{edge}x{edge}>', '-quality', '91', tmp / f't{i}.jpg'], check=True)
            doc['images'][i] = {'uri': f't{i}.jpg', 'mimeType': 'image/jpeg'}
        doc.pop('extensionsUsed', None), doc.pop('extensionsRequired', None)
        pbr['metallicFactor'] = 0
        (tmp / 'full.gltf').write_text(json.dumps(doc))
        for key in ('images', 'textures', 'samplers'):
            doc.pop(key, None)
        doc.pop('materials', None)
        only = doc['meshes'][0]['primitives'][0]
        only.pop('material', None)
        kept = {'attributes': dict(only['attributes'])}
        only['attributes'] = {k: v for k, v in only['attributes'].items() if k in ('POSITION', 'NORMAL')}
        if bake:
            paint = colours(doc, body, kept, tmp / f'raw{colour}', tmp)
            (tmp / 'c.bin').write_bytes(paint)
            doc['buffers'].append({'uri': 'c.bin', 'byteLength': len(paint)})
            doc['bufferViews'].append({'buffer': 1, 'byteOffset': 0, 'byteLength': len(paint)})
            doc['accessors'].append({'bufferView': len(doc['bufferViews']) - 1, 'componentType': 5126, 'type': 'VEC3', 'count': len(paint) // 12})
            only['attributes']['COLOR_0'] = len(doc['accessors']) - 1
        (tmp / 'bare.gltf').write_text(json.dumps(doc))
        jobs = []
        for suffix, want in SIZES.items():  # side by side; each is one single-threaded process
            light = ['-sv', '-se', '0.05'] if suffix else []
            target = out / f'{name}{suffix}.glb'
            jobs.append((target, subprocess.Popen([*pack, '-i', tmp / ('bare.gltf' if suffix else 'full.gltf'), '-o', target, '-noq', '-si', f'{min(1, want / faces):.4f}', *light])))
        failed = [target.name for target, job in jobs if job.wait()]
        if failed:
            sys.exit('gltfpack failed for ' + ', '.join(failed))
        for target, _ in jobs:
            print(f'{target.name}: {target.stat().st_size / 1e6:.2f} MB')

if __name__ == '__main__':
    if '--crowd' in sys.argv:
        lighter([a for a in sys.argv[1:] if a != '--crowd']); sys.exit()
    args = [a for a in sys.argv[1:] if a != '--colours']
    if len(args) != 2:
        sys.exit(__doc__)
    main(*args, bake='--colours' in sys.argv)
