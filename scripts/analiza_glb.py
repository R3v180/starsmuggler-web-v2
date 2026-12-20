#!/usr/bin/env python3
"""Analiza GLB: bounding box, nº mallas, materiales — para configurar escala/orientación."""
import struct, sys, json, os

def read_glb(path):
    with open(path, 'rb') as f:
        data = f.read()
    if data[:4] != b'glTF':
        return None
    json_len = struct.unpack('<I', data[12:16])[0]
    json_data = json.loads(data[20:20+json_len].decode('utf-8', errors='ignore'))
    bin_start = 20 + json_len
    bin_chunk_len = struct.unpack('<I', data[bin_start:bin_start+4])[0]
    bin_data = data[bin_start+8:bin_start+8+bin_chunk_len]
    return json_data, bin_data

def accessor_min_max(g, acc_idx, bin_data):
    acc = g['accessors'][acc_idx]
    return acc.get('min'), acc.get('max'), acc.get('count', 0)

def analyze(path):
    try:
        g, bin_data = read_glb(path)
    except Exception as e:
        return {'error': str(e)}
    mins = [1e9]*3; maxs = [-1e9]*3
    total_verts = 0
    meshes = 0
    for node in g.get('nodes', []):
        if 'mesh' not in node: continue
        mesh = g['meshes'][node['mesh']]
        for prim in mesh['primitives']:
            if 'POSITION' not in prim['attributes']: continue
            mn, mx, cnt = accessor_min_max(g, prim['attributes']['POSITION'], bin_data)
            if mn:
                for i in range(3):
                    mins[i] = min(mins[i], mn[i]); maxs[i] = max(maxs[i], mx[i])
                total_verts += cnt
        meshes += 1
    dims = [round(maxs[i]-mins[i],2) for i in range(3)] if mins[0] < 1e8 else None
    return {'dims': dims, 'min': [round(x,2) for x in mins] if mins[0]<1e8 else None, 'meshes': meshes, 'verts': total_verts}

if __name__ == '__main__':
    base = '/home/z/my-project/game_assets'
    files = []
    for d in ['naves', 'estaciones', 'entorno', 'props']:
        for f in sorted(os.listdir(os.path.join(base, d))):
            if f.endswith('.glb'):
                files.append(os.path.join(d, f))
    for p in files:
        r = analyze(os.path.join(base, p))
        print(f"{p}: dims={r.get('dims')} min={r.get('min')} meshes={r.get('meshes')} verts={r.get('verts')}")
