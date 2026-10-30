#!/usr/bin/env python3
"""Convert extracted Unity rigs to exact, compact, browser-safe reflected-X rigs.

No animation, weight renormalization, rest-pose correction or invented bones.
Matrix arrays are column-major, compatible with THREE.Matrix4.fromArray.
Only stdlib is required. Fail closed on ambiguous or incomplete pointer joins.
"""
import argparse
import hashlib
import json
import math
from pathlib import Path


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def mul(a, b):
    return [[sum(a[r][k] * b[k][c] for k in range(4)) for c in range(4)] for r in range(4)]


def inverse(a):
    v = [list(row) + [float(r == c) for c in range(4)] for r, row in enumerate(a)]
    for c in range(4):
        pivot = max(range(c, 4), key=lambda r: abs(v[r][c]))
        assert abs(v[pivot][c]) > 1e-15, 'Singular rest transform'
        v[c], v[pivot] = v[pivot], v[c]
        scale = v[c][c]
        v[c] = [x / scale for x in v[c]]
        for r in range(4):
            if r != c:
                scale = v[r][c]
                v[r] = [x - scale * y for x, y in zip(v[r], v[c])]
    return [row[4:] for row in v]


def compose(p, q, s):
    x, y, z, w = q
    return [[(1 - 2 * (y*y + z*z))*s[0], 2*(x*y-z*w)*s[1], 2*(x*z+y*w)*s[2], p[0]],
            [2*(x*y+z*w)*s[0], (1-2*(x*x+z*z))*s[1], 2*(y*z-x*w)*s[2], p[1]],
            [2*(x*z-y*w)*s[0], 2*(y*z+x*w)*s[1], (1-2*(x*x+y*y))*s[2], p[2]],
            [0, 0, 0, 1]]


def column_major(a):
    return [a[r][c] for c in range(4) for r in range(4)]


def obj_geometry(path, expected):
    attrs = {'v': [], 'vt': [], 'vn': []}
    indices = []
    for line in path.read_text().splitlines():
        a = line.split()
        if not a:
            continue
        if a[0] in attrs:
            attrs[a[0]].extend(float(x) for x in a[1:])
        elif a[0] == 'f':
            assert len(a) == 4, 'Only exact exported triangles are supported'
            for corner in a[1:]:
                parts = [int(x) for x in corner.split('/')]
                assert len(parts) == 3 and parts[0] == parts[1] == parts[2], 'Separate OBJ corner attributes require an explicit split mapping'
                index = parts[0] - 1
                assert 0 <= index < expected
                indices.append(index)
    assert len(attrs['v']) == len(attrs['vn']) == expected * 3
    assert len(attrs['vt']) == expected * 2
    return {'positions': attrs['v'], 'normals': attrs['vn'], 'uv': attrs['vt'], 'indices': indices}


def prepare(source, output):
    source_hash = sha(source)
    rows = json.loads(source.read_text())['heroes']
    apk_manifest_path = source.parent/'manifest.json'
    apk_manifest = json.loads(apk_manifest_path.read_text()) if apk_manifest_path.exists() else None
    summary = []
    for hero in rows:
        renderer = hero['renderer']['renderer']
        raw_nodes = list(hero['hierarchy'].values())
        # Source exporter has already resolved external files. Retain resolved file
        # keys; permit local path-only joins only when globally unique in this rig.
        by_id = {}
        for i, raw in enumerate(raw_nodes):
            identity = str(raw['path_id'])
            assert identity not in by_id, 'Ambiguous pointer ID across recovered files'
            by_id[identity] = i
        def resolve(pointer):
            identity = str(pointer['m_PathID'])
            if identity == '0':
                return -1
            assert identity in by_id, f'Unresolved transform pointer {pointer}'
            return by_id[identity]
        nodes = []
        mesh_matches = []
        for i, raw in enumerate(raw_nodes):
            t = raw['transform']
            p = t['m_LocalPosition']; q = t['m_LocalRotation']; s = t['m_LocalScale']
            nodes.append({'id': str(raw['path_id']), 'fileKey': raw['file_key'], 'name': raw['name'],
                          'gameObjectId': str(t['m_GameObject']['m_PathID']), 'parent': resolve(t['m_Father']),
                          'position': [-p['x'], p['y'], p['z']], 'quaternion': [q['x'], -q['y'], -q['z'], q['w']],
                          'scale': [s['x'], s['y'], s['z']]})
            if str(t['m_GameObject']['m_PathID']) == str(renderer['m_GameObject']['m_PathID']):
                mesh_matches.append(i)
        assert len(mesh_matches) == 1, 'Renderer GameObject must join exactly one mesh transform'
        mesh_node = mesh_matches[0]
        bones = [resolve(b) for b in renderer['m_Bones']]
        assert all(i >= 0 for i in bones)
        root_bone = resolve(renderer['m_RootBone'])
        assert root_bone in bones
        # Check both parent and child lists wherever nodes were included by the
        # exporter. Unexported unused child branches are retained as source limits.
        missing_children = 0
        for i, raw in enumerate(raw_nodes):
            for child in raw['transform']['m_Children']:
                j = by_id.get(str(child['m_PathID']))
                if j is None:
                    missing_children += 1
                else:
                    assert nodes[j]['parent'] == i, 'Inconsistent hierarchy parent/child links'
        if hero.get('hierarchy_scope','').startswith('Complete Transform'):
            assert missing_children == 0, 'Claimed complete hierarchy has missing child branches'
        matrices = {}
        visiting = set()
        def world(i):
            if i not in matrices:
                assert i not in visiting, 'Hierarchy cycle'
                visiting.add(i)
                n = nodes[i]; local = compose(n['position'], n['quaternion'], n['scale'])
                matrices[i] = mul(world(n['parent']), local) if n['parent'] >= 0 else local
                visiting.remove(i)
            return matrices[i]
        for i in range(len(nodes)):
            world(i)
        bind_poses = []
        native_bind = hero['mesh']['data']['m_BindPose']
        assert len(native_bind) == len(bones)
        C = [-1, 1, 1, 1]
        for b in native_bind:
            bind_poses.append([[C[r] * b[f'e{r}{c}'] * C[c] for c in range(4)] for r in range(4)])
        mesh_inverse = inverse(world(mesh_node))
        rest_skin = [mul(mul(mesh_inverse, world(bone)), bind) for bone,bind in zip(bones,bind_poses)]
        residuals = [max(abs(v-float(r == c)) for r, row in enumerate(matrix) for c,v in enumerate(row)) for matrix in rest_skin]
        count = hero['vertex_count']
        bi, bw = hero['decoded_bone_indices'], hero['decoded_bone_weights']
        assert len(bi) == len(bw) == count
        assert all(len(x) == 4 for x in bi+bw)
        assert all(isinstance(i,int) and 0 <= i < len(bones) for row in bi for i in row)
        assert all(math.isfinite(w) and w >= 0 for row in bw for w in row)
        weight_error = max(abs(sum(w)-1) for w in bw)
        obj_path = source.parent / (hero['hero'] + '.obj')
        assert sha(obj_path) == hero['obj_sha256'], 'OBJ no longer matches decoded skin vertex ordering'
        if apk_manifest:
            asset = next(a for a in apk_manifest['assets'] if a['id'] == hero['hero'])
            assert asset['meshSha256'] == hero['obj_sha256']
        geometry = obj_geometry(obj_path, count)
        assert len(geometry['indices']) == hero['triangle_count']*3
        displacements = []
        for i in range(count):
            point = geometry['positions'][3*i:3*i+3] + [1]
            skinned = [sum(weight * sum(rest_skin[bone][r][c] * point[c] for c in range(4))
                           for bone,weight in zip(bi[i],bw[i])) for r in range(3)]
            displacements.append(math.sqrt(sum((skinned[r]-point[r])**2 for r in range(3))))
        out = {'schemaVersion': 1, 'hero': hero['hero'],
               'source': {'materialsPath': source.as_posix(), 'materialsSha256': source_hash,
                          'objPath': obj_path.as_posix(), 'objSha256': hero['obj_sha256'],
                          'meshFileKey': hero['mesh']['file_key'], 'meshFileSha256': hero['mesh']['file_sha256'],
                          'meshPathId': str(hero['mesh']['path_id']), 'rendererFileKey': hero['renderer']['key'],
                          'rendererPathId': str(hero['renderer']['path_id']),
                          'rendererGameObjectId': str(renderer['m_GameObject']['m_PathID']),
                          'hierarchyScope': hero.get('hierarchy_scope','Weighted bones, parent chains and renderer node'),
                          'hierarchySourceFiles': hero.get('hierarchy_source_files',[])},
               'coordinates': {'position': '(-x,y,z)', 'quaternion': '(x,-y,-z,w)',
                               'bindPose': 'C*B*C, C=diag(-1,1,1,1)', 'matrixOrder': 'column-major',
                               'geometry': 'Exact UnityPy OBJ reflected-X vertex order and reversed face winding; do not reflect again'},
               'types': {'positions': 'Float32Array', 'normals': 'Float32Array', 'uv': 'Float32Array',
                         'indices': 'Uint16Array', 'skinIndices': 'Uint16Array', 'skinWeights': 'Float32Array',
                         'bindPoses': 'Float32Array', 'bones': 'Int32Array'},
               'nodes': nodes, 'meshNode': mesh_node, 'rootBone': root_bone, 'bones': bones,
               'bindPoses': [v for b in bind_poses for v in column_major(b)],
               'skinIndices': [v for row in bi for v in row], 'skinWeights': [v for row in bw for v in row],
               **geometry,
               'validation': {'nodes': len(nodes), 'bones': len(bones), 'vertices': count,
                              'triangles': len(geometry['indices'])//3, 'unexportedUnusedChildBranches': missing_children,
                              'maxWeightSumError': weight_error, 'maxRestMatrixIdentityError': max(residuals),
                              'maxRestVertexDisplacement': max(displacements),
                              'rmsRestVertexDisplacement': math.sqrt(sum(x*x for x in displacements)/count),
                              'restMatrixIdentityErrorPerBone': residuals,
                              'restMatrixFormula': 'inverse(meshWorld)*boneWorld*bindPose - identity'},
               'limits': ['No animation clips or runtime clip-to-bone binding recovered in this export.',
                          ('Complete packaged Transform subtrees recovered; other component types are not represented.' if not missing_children else 'Hierarchy contains weighted bones, parent chains and renderer node; unused child branches are omitted.'),
                          'JSON numeric arrays retain source values; listed typed arrays describe browser GPU upload, not extra quantization.',
                          'No rest-pose normalization, weight renormalization, or model import rotation removal applied.']}
        if apk_manifest:
            out['source'].update({'apkVersion': apk_manifest['apkVersion'], 'apkSha256': apk_manifest['apkSha256'],
                                  'apkManifestPath': apk_manifest_path.as_posix(), 'apkManifestSha256': sha(apk_manifest_path)})
        target = output / (hero['hero'] + '.rig.json')
        output.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(out,separators=(',',':'),allow_nan=False)+'\n')
        summary.append({'hero': hero['hero'], 'path': target.as_posix(), 'sha256': sha(target),
                        'bytes': target.stat().st_size, **out['validation']})
        print(hero['hero'], 'bytes', target.stat().st_size, 'max rest error', max(residuals), 'max weight error', weight_error)
    (output/'rig-manifest.json').write_text(json.dumps({'schemaVersion':1,'sourceSha256':source_hash,'rigs':summary},indent=2)+'\n')


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source',type=Path,default=Path('public/assets/native/heroes/native-materials.json'))
    parser.add_argument('--output',type=Path,default=Path('public/assets/native/heroes'))
    args=parser.parse_args()
    prepare(args.source,args.output)
