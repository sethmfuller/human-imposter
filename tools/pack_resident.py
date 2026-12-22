#!/usr/bin/env python3
"""Turn a generated character GLB into the three files the game loads.

  python3 tools/pack_resident.py concepts/some-model.glb tourist

Writes dist/assets/<name>.glb (close up), <name>-mid.glb and <name>-far.glb. The lighter two are bare shapes:
the game paints them with pictures it takes of the first one, because generated models have texture seams everywhere
and seams stop a mesh from being simplified. Needs ImageMagick (`magick`) and gltfpack (`npx --yes gltfpack`, or set GLTFPACK).
"""
import json, os, pathlib, shlex, struct, subprocess, sys, tempfile

SIZES = {'': 34000, '-mid': 10000, '-far': 3000}  # triangles

def main(src, name):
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
            subprocess.run(['magick', raw, '-resize', f'{edge}x{edge}>', '-quality', '91', tmp / f't{i}.jpg'], check=True)
            doc['images'][i] = {'uri': f't{i}.jpg', 'mimeType': 'image/jpeg'}
        doc.pop('extensionsUsed', None), doc.pop('extensionsRequired', None)
        pbr['metallicFactor'] = 0
        (tmp / 'full.gltf').write_text(json.dumps(doc))
        for key in ('images', 'textures', 'samplers'):
            doc.pop(key, None)
        doc.pop('materials', None)
        only = doc['meshes'][0]['primitives'][0]
        only.pop('material', None)
        only['attributes'] = {k: v for k, v in only['attributes'].items() if k in ('POSITION', 'NORMAL')}
        (tmp / 'bare.gltf').write_text(json.dumps(doc))
        for suffix, want in SIZES.items():
            light = ['-sv', '-se', '0.05'] if suffix else []
            target = out / f'{name}{suffix}.glb'
            subprocess.run([*pack, '-i', tmp / ('bare.gltf' if suffix else 'full.gltf'), '-o', target, '-noq', '-si', f'{min(1, want / faces):.4f}', *light], check=True)
            print(f'{target.name}: {target.stat().st_size / 1e6:.2f} MB')

if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
