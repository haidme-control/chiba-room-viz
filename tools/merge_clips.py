"""Copy animations from an animation-only GLB into the girl GLB (asset .b64.txt), matching target nodes by name.
  python3 tools/merge_clips.py assets/girl.b64.txt newclips.glb   (replaces clips of the same name; keeps all others)
"""
import base64, copy, sys
from pygltflib import GLTF2

def load_b64(p):
    return GLTF2.load_from_bytes(base64.b64decode(open(p).read().strip()))

def main(dst_path, src_path):
    dst = load_b64(dst_path)
    src = GLTF2().load(src_path)
    dbin = bytearray(dst.binary_blob()); sbin = src.binary_blob()
    names = {n.name: i for i, n in enumerate(dst.nodes)}
    new = {a.name for a in src.animations}
    dst.animations = [a for a in dst.animations if a.name not in new]
    acc_map = {}
    def copy_acc(i):
        if i in acc_map: return acc_map[i]
        a = copy.deepcopy(src.accessors[i]); bv = copy.deepcopy(src.bufferViews[a.bufferView])
        while len(dbin) % 4: dbin.append(0)
        data = sbin[bv.byteOffset or 0:(bv.byteOffset or 0) + bv.byteLength]
        bv.byteOffset = len(dbin); bv.buffer = 0; dbin.extend(data)
        dst.bufferViews.append(bv); a.bufferView = len(dst.bufferViews) - 1
        dst.accessors.append(a); acc_map[i] = len(dst.accessors) - 1
        return acc_map[i]
    for an in src.animations:
        an = copy.deepcopy(an)
        for s in an.samplers:
            s.input = copy_acc(s.input); s.output = copy_acc(s.output)
        for c in an.channels:
            nm = src.nodes[c.target.node].name
            if nm not in names: raise SystemExit('node not in girl: ' + nm)
            c.target.node = names[nm]
        dst.animations.append(an); print('added', an.name, len(an.channels), 'channels')
    while len(dbin) % 4: dbin.append(0)
    dst.buffers[0].byteLength = len(dbin); dst.set_binary_blob(bytes(dbin))
    out = b''.join(dst.save_to_bytes())
    open(dst_path, 'w').write(base64.b64encode(out).decode())
    print('wrote', dst_path, len(out), 'bytes glb; clips:', [a.name for a in dst.animations])

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
