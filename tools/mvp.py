"""Export the UI_MVP emblem, the Skin_Mvp controller and its two motions."""
from struct import pack, unpack_from
from zlib import crc32
from export import Image, UnityPy, decode, json, out, rig, source, texture2ddecoder
from effect_mesh import effect_geometry, flatten


# The material points to a Texture2D. Match its detached ETC2 RGBA stream
# by dimensions, artwork and coverage of this set of meshes' UV triangles.
textures = {
    5: ('6e70ab22fc3d2cb4', '83f6afef71942c01', 256),
    6: ('82e6fe3c10b15fd5', '932313eee1fd6457', 512),
    7: ('2e2d21e5bc54cc81', '58d7e9428a834c29', 256),
}
materials = {
    '4d7e9328ff974ecf': 5, '4eee699c5c9a4b7a': 6,
    '30ea3ff622771d88': 6, '2eec7cf1bcc7fca2': 7,
    '40b9a435d28c01e3': 7, '26d6d25f349cc876': 5,
    '72135b656033a584': 7, '182b4aaf0ae3947f': 5,
}


def objects(blob, kind):
    return [o for o in UnityPy.load(blob).objects if o.type.name == kind]


def export_maps():
    ids = {}
    for number, (asset, stream, size) in textures.items():
        file = f'mvp-crest-{number}.png'
        tex, = objects(source(file+'/texture', asset), 'Texture2D')
        ids[number] = pack('<q', tex.path_id)
        info = tex.read()
        assert info.m_Name == f'Skin_Mvp_0{number}'
        assert (info.m_Width, info.m_Height, info.m_TextureFormat) == (size, size, 47)
        data = source(file, stream)
        assert len(data) == info.m_StreamData.size == size**2
        rgba = texture2ddecoder.decode_etc2a8(data, size, size)
        image = Image.frombytes('RGBA', (size, size), rgba, 'raw', 'BGRA')
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    links = {}
    for key, number in materials.items():
        data = source('mvp-crest/material/'+key, key)
        material, = objects(data, 'Material')
        assert ids[number] in data
        links[material.path_id] = number
    return links


def motion(key, frames, controller, nodes):
    data = source('mvp-crest/'+key, key)
    obj, = objects(data, 'AnimationClip')
    assert pack('<q', obj.path_id) in controller
    scalar = {}
    clip = decode(data, nodes, materials=scalar)
    assert clip['rate'] == 30 and len(clip['rows']) == frames
    assert len(clip['tracks']) == (131 if frames == 107 else 115)
    panels = [scalar.pop((crc32(name.encode()), crc32(b'm_Alpha')))
              for name in ('AchievementTextPanel', 'AchievementTextPanelSilvery')]
    assert panels[0] == panels[1]
    clip['text'] = panels[0]
    clip['opacity'] = {}
    if frames == 107:
        for name in ('MVP_01', 'MVP_08'):
            prop = crc32(b'_TintColor') & 0xfffffff
            for i in range(4):
                values = scalar.pop((crc32(name.encode()), (4+i) << 28 | prop))
                if i == 3:
                    clip['opacity'][name] = values
                else:
                    assert all(v == 1 for v in values)
    assert not scalar
    return clip


def export_mvp():
    maps = export_maps()
    prefab = source('mvp-crest/prefab', '967d4727c40354e2')
    controller = source('mvp-crest/controller', '8edc6ffa1cde4cfc')
    ctrl, = objects(controller, 'AnimatorController')
    assert pack('<q', ctrl.path_id) in prefab
    nodes, skins = rig(prefab)
    anchor, = [k for k, n in nodes.items() if n['name'] == 'Skin_Mvp']
    nodes[anchor]['parent'] = '0'
    # Do not include the viewport transform above the animated root.
    keep = {anchor}
    while True:
        children = {k for k, n in nodes.items() if n['parent'] in keep} - keep
        if not children:
            break
        keep |= children
    nodes = {k:n for k,n in nodes.items() if k in keep}
    material = {}
    for renderer in objects(prefab, 'SkinnedMeshRenderer'):
        data = renderer.get_raw_data()
        ident, = unpack_from('<q', data, 192)
        mat, = unpack_from('<q', data, 124)
        material[ident] = maps[mat]
    parts = []
    for obj in objects(source('mvp-crest/geometry', '4be5959d799ead7b'), 'Mesh'):
        if obj.path_id not in skins:
            continue
        mesh = obj.read()
        part, h = effect_geometry(mesh)
        joints = skins[obj.path_id]
        assert set(joints) <= keep and len(joints) == len(mesh.m_BindPose)
        part.update(bones=joints, map=material[obj.path_id], weights=flatten(h.m_BoneWeights),
                    joints=flatten(h.m_BoneIndices), bind=[[getattr(b, f'e{i}{j}')
                    for i in range(4) for j in range(4)] for b in mesh.m_BindPose])
        parts.append(part)
    assert len(parts) == len(material) == 9
    data = dict(nodes=nodes, parts=sorted(parts, key=lambda p:p['name']),
                enter=motion('c913e328fb64250b', 107, controller, nodes),
                idle=motion('2c3b9ec47ed61a25', 92, controller, nodes))
    (out/'mvp-crest.json').write_text(json.dumps(data, separators=(',', ':'))+'\n')
