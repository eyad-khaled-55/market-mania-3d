#!/usr/bin/env python3
"""Offline GLB -> Market Mania compact model data (v2-24, phases 3+4).

Build-time only; never shipped in the service-worker precache and never run
by the game. Raw .glb files stay OUTSIDE the game tree (license: converted /
embedded geometry may be used in the project, raw model files must not be
redistributed). Output is js/scene/model-data.js: quantized positions
(int16 mm), normals (int8), indices (uint16), per-model color palette +
per-triangle palette index, rigid joint per vertex, bone hierarchy +
inverse-bind matrices + selected animation clips (quantized TRS), all
base64-packed typed arrays decoded once at runtime by js/scene/models.js.

Usage:
  python3 tools/glb2mm.py <dirA-models> <dirB-glb> [out.js] [report.json]
  dirA = Pocket Diorama sampler models/   dirB = reodesuxz pack GLB/
"""
import struct, json, math, io, sys, os, base64
from PIL import Image

COMP = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

# Selected models only (triangle budget enforced below). keepColors strips
# baked-in goods from fixtures so shelves/fridges show REAL stock only.
SELECT = [
    # key, pack, file, keepColors(None=all), anims(None=all/none)
    ('shopper', 'A', 'shopper_01.glb', None,
     ['Idle', 'Walk', 'Run', 'Wave', 'Talk', 'PushCart', 'Scan', 'Stock', 'Pick', 'Wait', 'Pay', 'Carry']),
    ('cashier', 'A', 'cashier.glb', None,
     ['Idle', 'Walk', 'Run', 'Wave', 'Talk', 'PushCart', 'Scan', 'Stock', 'Pick', 'Wait', 'Pay', 'Carry']),
    ('checkout', 'A', 'checkout.glb', None, []),
    ('milk', 'A', 'milk.glb', None, []),
    ('can', 'A', 'can_tomato.glb', None, []),
    ('soda_can', 'A', 'soda_can.glb', None, []),
    ('cereal', 'A', 'cereal.glb', None, []),
    ('chips', 'A', 'chips.glb', None, []),
    ('apple', 'A', 'apple.glb', None, []),
    ('bread', 'A', 'bread.glb', None, []),
    ('shelf_frame', 'B', 'grocery_shelf.glb', [(218, 218, 225)], []),
    ('fridge_frame', 'B', 'fridge_case.glb',
     [(33, 89, 185), (59, 61, 70), (243, 238, 225), (154, 205, 230)], [], 0.35),
    ('cart', 'B', 'shopping_cart.glb', None, []),
    ('basket', 'B', 'shopping_basket.glb', None, []),
]
TRI_BUDGET = 800  # per model; anything heavier is rejected, not shipped


def load_glb(path):
    d = open(path, 'rb').read()
    assert d[:4] == b'glTF', 'not GLB: ' + path
    clen, ctype = struct.unpack('<I4s', d[12:20]); assert ctype == b'JSON'
    j = json.loads(d[20:20 + clen]); off = 20 + clen; binchunk = b''
    if off < len(d):
        blen, btype = struct.unpack('<I4s', d[off:off + 8])
        if btype == b'BIN\x00':
            binchunk = d[off + 8:off + 8 + blen]
    return j, binchunk


def accessor(j, binchunk, idx):
    a = j['accessors'][idx]; bv = j['bufferViews'][a['bufferView']]
    fmt, size = COMP[a['componentType']]; n = NCOMP[a['type']]
    stride = bv.get('byteStride', size * n); base = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    out = []
    for i in range(a['count']):
        vals = struct.unpack_from('<' + fmt * n, binchunk, base + i * stride)
        if a.get('normalized'):
            mx = {5121: 255, 5123: 65535, 5120: 127, 5122: 32767}[a['componentType']]
            vals = tuple(max(v / mx, -1.0) for v in vals)
        out.append(vals if n > 1 else vals[0])
    return out


def mat_mul(A, B):
    return [sum(A[k * 4 + r] * B[c * 4 + k] for k in range(4)) for c in range(4) for r in range(4)]


def trs_mat(t, r, s):
    x, y, z, w = r
    R = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
         2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
         2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, 0, 0, 0, 1]
    S = [s[0], 0, 0, 0, 0, s[1], 0, 0, 0, 0, s[2], 0, 0, 0, 0, 1]
    T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, t[0], t[1], t[2], 1]
    return mat_mul(T, mat_mul(R, S))


def node_local(n):
    if 'matrix' in n:
        return list(n['matrix'])
    return trs_mat(n.get('translation', [0, 0, 0]), n.get('rotation', [0, 0, 0, 1]),
                   n.get('scale', [1, 1, 1]))


def xform(m, p):
    return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
            m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
            m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]]


def xform_dir(m, p):
    v = [m[0] * p[0] + m[4] * p[1] + m[8] * p[2],
         m[1] * p[0] + m[5] * p[1] + m[9] * p[2],
         m[2] * p[0] + m[6] * p[1] + m[10] * p[2]]
    l = math.sqrt(sum(c * c for c in v)) or 1
    return [c / l for c in v]


def lin2srgb_byte(c):
    c = max(0.0, min(1.0, c))
    s = c * 12.92 if c <= 0.0031308 else 1.055 * (c ** (1 / 2.4)) - 0.055
    return round(s * 255)


def embedded_image(j, binchunk, img_idx):
    im = j['images'][img_idx]; bv = j['bufferViews'][im['bufferView']]
    data = binchunk[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
    return Image.open(io.BytesIO(data)).convert('RGB')


def convert(path, keep_colors=None, keep_anims=None, strip_front_z=None):
    j, binchunk = load_glb(path)
    parents, world = {}, {}

    def walk(idx, parent_m, parent):
        parents[idx] = parent
        world[idx] = mat_mul(parent_m, node_local(j['nodes'][idx]))
        for c in j['nodes'][idx].get('children', []):
            walk(c, world[idx], idx)

    ident = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
    for root in j['scenes'][j.get('scene', 0)]['nodes']:
        walk(root, ident, -1)
    palette_cache = {}
    pos, nrm, idx, tri_col, joints = [], [], [], [], []
    uniform = total_tri = kept_tri = 0
    skinned_node = None
    for ni, node in enumerate(j['nodes']):
        if 'mesh' not in node:
            continue
        is_skinned = 'skin' in node
        if is_skinned:
            skinned_node = ni
        mesh = j['meshes'][node['mesh']]
        for prim in mesh['primitives']:
            assert prim.get('mode', 4) == 4, 'only TRIANGLES supported'
            P = accessor(j, binchunk, prim['attributes']['POSITION'])
            N = accessor(j, binchunk, prim['attributes']['NORMAL']) if 'NORMAL' in prim['attributes'] else [(0, 1, 0)] * len(P)
            UV = accessor(j, binchunk, prim['attributes']['TEXCOORD_0']) if 'TEXCOORD_0' in prim['attributes'] else None
            JO = accessor(j, binchunk, prim['attributes']['JOINTS_0']) if 'JOINTS_0' in prim['attributes'] else None
            WE = accessor(j, binchunk, prim['attributes']['WEIGHTS_0']) if 'WEIGHTS_0' in prim['attributes'] else None
            I = accessor(j, binchunk, prim['indices']) if 'indices' in prim else list(range(len(P)))
            mat = j['materials'][prim['material']] if 'material' in prim else {}
            pbr = mat.get('pbrMetallicRoughness', {})
            base_col = pal = None
            if 'baseColorTexture' in pbr:
                src = j['textures'][pbr['baseColorTexture']['index']]['source']
                if src not in palette_cache:
                    palette_cache[src] = embedded_image(j, binchunk, src)
                pal = palette_cache[src]
            if 'baseColorFactor' in pbr:
                f = pbr['baseColorFactor']
                base_col = [lin2srgb_byte(f[0]), lin2srgb_byte(f[1]), lin2srgb_byte(f[2])]

            def vert_col(i):
                if pal is not None and UV is not None:
                    u, v = UV[i]; w, h = pal.size
                    return list(pal.getpixel((min(w - 1, max(0, int(u * w))),
                                              min(h - 1, max(0, int(v * h))))))
                return base_col or [200, 200, 200]

            start = len(pos) // 3
            for i, p in enumerate(P):
                wp = p if is_skinned else xform(world[ni], p)
                wn = N[i] if is_skinned else xform_dir(world[ni], N[i])
                pos += list(wp); nrm += list(wn)
                if JO is not None:
                    # Rigid-part skinning is required by the runtime emitter:
                    # exactly one non-zero weight per vertex (true for pack A).
                    nz = [(JO[i][k], WE[i][k]) for k in range(4) if WE[i][k] > 0.001]
                    assert len(nz) == 1 and abs(nz[0][1] - 1) < 0.01, 'non-rigid vertex in ' + path
                    joints.append(nz[0][0])
            for t in range(0, len(I), 3):
                tri = I[t:t + 3]; total_tri += 1
                cols = [vert_col(i) for i in tri]
                if cols[0] == cols[1] == cols[2]:
                    uniform += 1
                avg = tuple(round(sum(c[k] for c in cols) / 3) for k in range(3))
                if keep_colors is not None and avg not in [tuple(c) for c in keep_colors]:
                    continue  # baked goods stripped: real stock only
                if strip_front_z is not None and avg != (154, 205, 230):
                    # Solid shell front would hide real stock: strip +Z faces
                    # in front of the goods cavity, keep the glass pane.
                    pts = [P[i] if is_skinned else xform(world[ni], P[i]) for i in tri]
                    e1 = [pts[1][k] - pts[0][k] for k in range(3)]
                    e2 = [pts[2][k] - pts[0][k] for k in range(3)]
                    nz = e1[0] * e2[1] - e1[1] * e2[0]
                    if nz > 0 and sum(p[2] for p in pts) / 3 > strip_front_z:
                        continue
                kept_tri += 1
                tri_col += list(avg)
                idx += [start + tri[0], start + tri[1], start + tri[2]]
    if keep_colors is not None:
        # Prune vertices of stripped (baked-goods) triangles.
        remap, npos, nnrm, nidx = {}, [], [], []
        for vi in idx:
            if vi not in remap:
                remap[vi] = len(npos) // 3
                npos += pos[vi * 3:vi * 3 + 3]; nnrm += nrm[vi * 3:vi * 3 + 3]
            nidx.append(remap[vi])
        pos, nrm, idx = npos, nnrm, nidx
    out = {'pos': pos, 'nrm': nrm, 'idx': idx, 'triCol': tri_col,
           'tris': kept_tri, 'srcTris': total_tri, 'verts': len(pos) // 3,
           'uniformColorTris': uniform}
    if skinned_node is not None:
        skin = j['skins'][j['nodes'][skinned_node]['skin']]
        joint_nodes = skin['joints']
        ibm = accessor(j, binchunk, skin['inverseBindMatrices'])
        bones = []
        for jn in joint_nodes:
            n = j['nodes'][jn]
            bones.append({'name': n.get('name'),
                          'parent': joint_nodes.index(parents[jn]) if parents[jn] in joint_nodes else -1,
                          't': n.get('translation', [0, 0, 0]),
                          'r': n.get('rotation', [0, 0, 0, 1]),
                          's': n.get('scale', [1, 1, 1])})
        out['skin'] = {'bones': bones,
                       'inverseBind': [[round(c, 5) for c in m] for m in ibm],
                       'joints': joints}
        anims = {}
        for a in j.get('animations', []):
            if keep_anims is not None and a['name'] not in keep_anims:
                continue
            chans, dur = {}, 0
            for ch in a['channels']:
                samp = a['samplers'][ch['sampler']]
                times = accessor(j, binchunk, samp['input'])
                vals = accessor(j, binchunk, samp['output'])
                dur = max(dur, times[-1] if times else 0)
                ji = joint_nodes.index(ch['target']['node']) if ch['target']['node'] in joint_nodes else -1
                if ji < 0:
                    continue
                chans.setdefault(str(ji), {})[ch['target']['path']] = {
                    'times': [round(t, 4) for t in times],
                    'values': [[round(c, 5) for c in v] for v in vals],
                    'interp': samp.get('interpolation', 'LINEAR')}
            anims[a['name']] = {'duration': round(dur, 4), 'channels': chans}
        out['anims'] = anims
    return out


def b64(fmt, vals):
    return base64.b64encode(struct.pack('<' + fmt * len(vals), *vals)).decode()


def pack_model(m):
    palette, pal_idx = [], {}
    ci = []
    for t in range(m['tris']):
        c = tuple(m['triCol'][t * 3:t * 3 + 3])
        if c not in pal_idx:
            pal_idx[c] = len(palette); palette.append(list(c))
        ci.append(pal_idx[c])
    assert len(palette) < 256
    q = lambda v, s, lo, hi: max(lo, min(hi, round(v * s)))
    out = {
        't': m['tris'], 'v': m['verts'], 'pal': palette,
        'p': b64('h', [q(c, 1000, -32768, 32767) for c in m['pos']]),
        'n': b64('b', [q(c, 127, -127, 127) for c in m['nrm']]),
        'i': b64('H', m['idx']),
        'c': b64('B', ci),
    }
    if m.get('skin'):
        out['j'] = b64('B', m['skin']['joints'])
        out['bones'] = [{'p': b['parent'],
                         't': [round(c, 5) for c in b['t']],
                         'r': [round(c, 5) for c in b['r']],
                         's': [round(c, 5) for c in b['s']]} for b in m['skin']['bones']]
        out['ibm'] = m['skin']['inverseBind']
        anims = {}
        for name, a in m['anims'].items():
            chans = {}
            for ji, paths in a['channels'].items():
                chans[ji] = {}
                for path, ch in paths.items():
                    scale = 32767 if path == 'rotation' else 1000
                    chans[ji][path[0]] = {  # t/r/s
                        'k': b64('H', [q(t, 1000, 0, 65535) for t in ch['times']]),
                        'v': b64('h', [q(c, scale, -32768, 32767)
                                       for v in ch['values'] for c in v]),
                        'n': len(ch['values'][0]) if ch['values'] else 3,
                        'step': 1 if ch['interp'] == 'STEP' else 0}
            anims[name] = {'d': a['duration'], 'ch': chans}
        out['anims'] = anims
    return out


def main():
    dir_a, dir_b = sys.argv[1], sys.argv[2]
    out_js = sys.argv[3] if len(sys.argv) > 3 else 'js/scene/model-data.js'
    out_rep = sys.argv[4] if len(sys.argv) > 4 else 'tools/models-report.json'
    models, report = {}, []
    for entry in SELECT:
        key, pack, fname, keep, anims = entry[:5]
        strip_front_z = entry[5] if len(entry) > 5 else None
        path = os.path.join(dir_a if pack == 'A' else dir_b, fname)
        m = convert(path, keep, anims, strip_front_z)
        assert m['tris'] <= TRI_BUDGET, f"{key}: {m['tris']} tris over budget {TRI_BUDGET}"
        assert m['uniformColorTris'] == m['srcTris'], f"{key}: non-uniform triangle colors"
        models[key] = pack_model(m)
        xs, ys, zs = m['pos'][0::3], m['pos'][1::3], m['pos'][2::3]
        report.append({'key': key, 'pack': pack, 'file': fname, 'tris': m['tris'],
                       'srcTris': m['srcTris'], 'verts': m['verts'],
                       'bbox': [round(min(xs), 3), round(max(xs), 3), round(min(ys), 3),
                                round(max(ys), 3), round(min(zs), 3), round(max(zs), 3)],
                       'palette': models[key]['pal'],
                       'anims': sorted(m.get('anims', {}).keys())})
        print(key, 'tris', m['tris'], '(src', m['srcTris'], ') verts', m['verts'],
              'anims', len(m.get('anims', {})))
    body = json.dumps(models, separators=(',', ':'))
    with open(out_js, 'w') as f:
        f.write('// GENERATED by tools/glb2mm.py — do not edit by hand.\n'
                '// Converted/embedded geometry from licensed free packs (see ASSET-CREDITS.md);\n'
                '// raw model files are not part of this repo. Quantized + base64 typed arrays,\n'
                '// decoded once by js/scene/models.js. Regenerate:\n'
                '//   python3 tools/glb2mm.py <PocketDiorama models/> <reodesuxz GLB/>\n'
                'export const MODEL_DATA = ' + body + ';\n')
    with open(out_rep, 'w') as f:
        json.dump({'models': report, 'totalTris': sum(r['tris'] for r in report)},
                  f, indent=1, ensure_ascii=False)
    print('wrote', out_js, os.path.getsize(out_js), 'bytes;',
          'total tris', sum(r['tris'] for r in report))


if __name__ == '__main__':
    main()
