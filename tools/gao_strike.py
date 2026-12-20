"""Gao Changgong's three landing cuts and two trailing cuts in APK 12.1.1.10."""
from struct import pack, unpack_from
from zlib import crc32

import numpy as np
from scipy.spatial.transform import Rotation

from effect_mesh import effect_geometry
from export import Image, UnityPy, decode, out, rig, source, texture2ddecoder


def strike_blades():
    def asset(label, key, kind):
        raw = source('gao/strike/'+label, key)
        obj, = (o for o in UnityPy.load(raw).objects if o.type.name == kind)
        return obj

    model = asset('blade', '226fddd970844611', 'Mesh')
    data, _ = effect_geometry(model.read(), vertex_alpha=True)
    vertices = np.asarray(data.pop('position')).reshape(-1, 3)
    image = asset('edge', 'd0f7807202b8f460', 'Texture2D')
    tex = image.read()
    assert (tex.m_Width, tex.m_Height, tex.m_TextureFormat, tex.m_MipCount) == (128, 128, 47, 1)
    assert tex.m_TextureSettings.m_WrapU == 1
    # The external stream has no matching directory name in the package.
    # A broad monochrome streak keeps the thin mesh visible from above.
    # The left and right edges are transparent for clamped UV animation.
    raw = source('gao-strike.png', '8510669237d16aa8')
    assert len(raw) == tex.m_StreamData.size
    pixels = texture2ddecoder.decode_etc2a8(raw, 128, 128)
    Image.frombytes('RGBA', (128, 128), pixels, 'raw', 'BGRA').transpose(
        Image.Transpose.FLIP_TOP_BOTTOM).save(out/'gao-strike.png')

    materials = {}
    for name, key, queue in [('dao01','8173d75df338f34b',3001), ('dao02','651aa5ab9761855f',2999)]:
        obj = asset(name, key, 'Material')
        props = obj.read().m_SavedProperties
        assert obj.read().m_CustomRenderQueue == queue
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == image.path_id
        assert dict(props.m_Floats)['_TintColorMultiplier'] == 2
        materials[name] = obj
    data.update(gain=2, rate=30, cuts=[])
    for group, ctrl, clip, prefabs, count in [
        ('landing','7c092f1cee662aa3','3b81b78809c3e1a2',('b1dd1355c3c4f196','3e16d954eceead3a'),16),
        ('trail','3af819ace8976458','cdca92e47f644926',('155faa8ba7dc8e08','2370800391dd5dbd'),15)
    ]:
        controller = asset(group+'/controller', ctrl, 'AnimatorController')
        anim = asset(group+'/clip', clip, 'AnimationClip')
        assert pack('<q', anim.path_id) in controller.get_raw_data()
        motion = decode(bytes(144)+anim.get_raw_data(), {}, ui=True)
        assert motion['rate'] == 30 and len(motion['rows']) == count
        assert all(kind == 'scalar' for _, kind in motion['tracks'])
        columns = {binding: i for i,(binding,_) in enumerate(motion['tracks'])}

        def frames(path):
            # Resolve the parent's active track and the material curves by
            # full path. All five cuts reuse the same two leaf names.
            owners = [crc32(path[:i].encode()) for i,c in enumerate(path) if c == '/']
            active = [columns[k,crc32(b'm_IsActive')] for k in owners if (k,crc32(b'm_IsActive')) in columns]
            fields = []
            for prop, indices in [(b'_MainTex_ST', [0,2]), (b'_TintColor', range(4,8))]:
                for i in indices:
                    key = (crc32(prop) & 0xfffffff) | (i << 28)
                    fields.append(columns[crc32(path.encode()),key])
            return [[round(row[i],6) for i in fields] if all(row[i] for i in active) else None
                    for row in motion['rows']]

        layers = {}
        for tier, key in enumerate(prefabs, 3):
            raw = source(f'gao/strike/{group}/LOD{tier}', key)
            nodes, _ = rig(raw)
            objects = list(UnityPy.load(raw).objects)
            transforms = {o.read().m_GameObject.m_PathID: str(o.path_id)
                          for o in objects if o.type.name == 'Transform'}
            components = {(transforms[unpack_from('<q',o.get_raw_data(),4)[0]], o.type.name): o.get_raw_data()
                          for o in objects if o.type.name in ('Animator','MeshFilter','MeshRenderer')}
            for ident, node in nodes.items():
                name = node['name']
                if name not in materials:
                    continue
                assert pack('<q', model.path_id) in components[ident,'MeshFilter']
                assert pack('<q', materials[name].path_id) in components[ident,'MeshRenderer']
                # These transforms are static. Bake the hierarchy once so
                # the browser only needs the animated UV and color tracks.
                points = vertices
                parts = []
                cursor = ident
                while nodes[cursor]['parent'] != '0':
                    n = nodes[cursor]
                    points = Rotation.from_quat(n['rotation']).apply(points*n['scale'])+n['position']
                    if n['name'] == 'effect':
                        assert pack('<q', controller.path_id) in components[cursor,'Animator']
                        break
                    parts.insert(0, n['name'])
                    cursor = n['parent']
                assert nodes[cursor]['name'] == 'effect'
                path = '/'.join(parts)
                pos = points.round(6).flatten().tolist()
                if tier == 4:
                    assert layers[path]['position'] == pos
                    layers[path]['low'] = True
                    continue
                layers[path] = dict(trail=group=='trail', dark=name=='dao02',
                                    position=pos, frames=frames(path))
        data['cuts'].extend(layers[key] for key in sorted(layers))
    assert len(data['cuts']) == 10 and sum(bool(c.get('low')) for c in data['cuts']) == 4
    return data
