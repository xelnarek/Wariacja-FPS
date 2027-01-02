"""Lossless GLB repack: remove unused high-LOD textures, keep all geometry bytes.

The runtime always swaps only geometry from the high template onto the low
template's textured rig. Keep any high full-art export outside src/assets,
then run this on a copy *after* deriving the textured low variant.
"""
import argparse
import hashlib
import json
import struct
from pathlib import Path

def read_glb(path):
    raw = Path(path).read_bytes()
    magic, version, size = struct.unpack_from('<4sII', raw)
    assert magic == b'glTF' and version == 2 and size == len(raw)
    length, kind = struct.unpack_from('<I4s', raw, 12)
    assert kind == b'JSON'
    doc = json.loads(raw[20:20+length])
    bin_len, bin_kind = struct.unpack_from('<I4s', raw, 20+length)
    assert bin_kind == b'BIN\0' and 28+length+bin_len == len(raw)
    return doc, raw[28+length:]

def pack_glb(doc, binary):
    j = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode()
    j += b' ' * (-len(j) % 4)
    binary += b'\0' * (-len(binary) % 4)
    return (struct.pack('<4sII', b'glTF', 2, 28+len(j)+len(binary))
            + struct.pack('<I4s', len(j), b'JSON') + j
            + struct.pack('<I4s', len(binary), b'BIN\0') + binary)

def refs(obj, key):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == key:
                yield obj, k, v
            else:
                yield from refs(v, key)
    elif isinstance(obj, list):
        for v in obj:
            yield from refs(v, key)

def strip(source, output):
    doc, raw = read_glb(source)
    if not doc.get('images'):
        raise ValueError('Expected a textured source GLB')
    assert len(doc['buffers']) == 1 and not doc['buffers'][0].get('uri')
    assert not any('EXT_meshopt_compression' in view.get('extensions', {}) for view in doc['bufferViews'])
    original_views = doc.pop('bufferViews')
    removed = {image['bufferView'] for image in doc.pop('images')}
    doc.pop('textures'); doc.pop('samplers', None)
    for material in doc['materials']:
        for container in [material, material.get('pbrMetallicRoughness', {})]:
            for key in list(container):
                if key.endswith('Texture'):
                    del container[key]
        # Unknown extension texture references must not be silently retained.
        assert not any(key.endswith('Texture') for key in material.get('extensions', {}))
        assert not list(refs(material, 'index'))
    for key in ('extensionsUsed','extensionsRequired'):
        if key in doc:
            doc[key] = [e for e in doc[key] if e not in ('EXT_texture_webp','KHR_texture_basisu','MSFT_texture_dds')]
    geometry_refs = list(refs(doc, 'bufferView'))
    assert not removed.intersection(v for _,_,v in geometry_refs), 'image and geometry share bufferView'
    keep = [i for i in range(len(original_views)) if i not in removed]
    assert set(keep) == {v for _,_,v in geometry_refs}, 'unknown bufferView ownership'
    new = bytearray()
    remap = {}
    views = []
    for i in keep:
        view = dict(original_views[i])
        start = view.get('byteOffset', 0)
        data = raw[start:start+view['byteLength']]
        assert len(data) == view['byteLength'] and view['buffer'] == 0
        new.extend(b'\0' * (-len(new)%4))
        view['byteOffset'] = len(new)
        new.extend(data)
        remap[i] = len(views)
        views.append(view)
    for owner,key,old in geometry_refs:
        owner[key] = remap[old]
    doc['bufferViews'] = views
    doc['buffers'][0]['byteLength'] = len(new)
    result = pack_glb(doc, bytes(new))
    Path(output).write_bytes(result)
    final, packed = read_glb(output)
    for old, index in remap.items():
        a = original_views[old]; b = final['bufferViews'][index]
        assert raw[a.get('byteOffset',0):a.get('byteOffset',0)+a['byteLength']] == packed[b['byteOffset']:b['byteOffset']+b['byteLength']]
    return len(result), hashlib.sha256(result).hexdigest()

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('source'); p.add_argument('output')
    args = p.parse_args()
    size = Path(args.source).stat().st_size
    after, sha = strip(args.source,args.output)
    print(f'{size} -> {after} bytes, removed {size-after}; geometry byte-preserved; sha256 {sha}')
