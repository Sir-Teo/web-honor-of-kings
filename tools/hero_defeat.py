"""Check the shared hero defeat particle tracks in both mobile detail levels."""
from hashlib import sha256
from struct import pack
from zlib import crc32
from export import Image, UnityPy, decode, export_args, json, out, package_records, rig, texture2ddecoder
from effect_mesh import effect_geometry, effect_pose
from level_up import gradient_keys, size_keys

keys = {
    'LOD3': '9a35b657080bc2f1', 'LOD4': 'cb5f67d939fc6090',
    'guangzhu': 'd3afd23de19309e0', 'glow_baodian': '0e1079769c81b195',
    'beam': '29bdfd2edbdf6cf3', 'glow': '1feac1bbadc393ce',
    'mesh': '53c1d837616e3fbd', 'controller': 'a4ecb550f6e0c032', 'clip': 'dae9c6a6c871f475',
    'material': '34b0402c66a3a2d9', 'texture': 'aa3e5215f896b85c', 'pixels': 'ce7d8ed4dc05b701',
}


def export_hero_defeat(sources, apk=None, check=False):
    raw = package_records({'0': set(keys.values())}, apk)
    manifest = {'hero-defeat/'+n: dict(key=k, sha256=sha256(raw[k]).hexdigest()) for n, k in keys.items()}

    def objects(name):
        return list(UnityPy.load(raw[keys[name]]).objects)

    materials = {}
    for name, sheet in [('guangzhu', 'beam'), ('glow_baodian', 'glow')]:
        mat, = objects(name)
        tex, = objects(sheet)
        props = mat.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id == tex.path_id
        assert dict(props.m_Floats)['_TintColorMultiplier'] == 2
        materials[name] = pack('<q', mat.path_id)

    def tracks(lod):
        parts = objects(lod)
        names = {o.path_id: o.read().m_Name for o in parts if o.type.name == 'GameObject'}
        assert 'siwang_tongyong_01_'+lod in names.values()
        layers = {}
        for obj in parts:
            if obj.type.name != 'ParticleSystem':
                continue
            p = obj.read(check_read=False)
            owner = p.m_GameObject.path_id
            name = names[owner]
            def sibling(kind):
                return next(o for o in parts if o.type.name == kind and
                            o.read(check_read=False).m_GameObject.path_id == owner)
            assert materials[name] in sibling('ParticleSystemRenderer').get_raw_data()
            xyz = sibling('Transform').read().m_LocalPosition
            init, size, emit = p.InitialModule, p.SizeModule, p.EmissionModule
            assert not p.looping and not p.startDelay.scalar and p.simulationSpeed == 1
            assert p.scalingMode == 1 and not p.ShapeModule.enabled and not p.VelocityModule.enabled
            assert init.maxNumParticles == 1 and size.enabled and emit.enabled
            burst, = emit.m_Bursts
            assert burst.time == 0 and burst.countCurve.scalar >= 1 and not emit.rateOverTime.scalar
            assert not any(c.minMaxState for c in (init.startLifetime, init.startSpeed, init.startSize, init.startRotation))
            layer = dict(offset=[xyz.x, xyz.y, xyz.z], life=init.startLifetime.scalar,
                         speed=init.startSpeed.scalar, angle=init.startRotation.scalar,
                         width=size_keys(size.curve, init.startSize.scalar), **gradient_keys(p))
            if size.separateAxes:
                assert init.size3D and not init.startSizeY.minMaxState
                layer['length'] = size_keys(size.y, init.startSizeY.scalar)
            layers[name] = layer
        return layers

    data = tracks('LOD3')
    assert set(data) == set(materials) and tracks('LOD4') == {'guangzhu': data['guangzhu']}
    # A separate animator drives the three curved strips around the beam.
    def reference(parent, child):
        obj, = objects(child)
        assert pack('<q', obj.path_id) in raw[keys[parent]]
        return obj

    for lod in ['LOD3', 'LOD4']:
        model = reference(lod, 'mesh').read()
        reference(lod, 'controller')
        mat = reference(lod, 'material').read()
    reference('controller', 'clip')
    tex = reference('material', 'texture').read()
    assert (tex.m_Name, tex.m_Width, tex.m_Height, tex.m_TextureFormat) == ('trail_CPgt_mh_051', 64, 64, 47)
    pixels = raw[keys['pixels']]
    assert len(pixels) == tex.m_StreamData.size
    image = Image.frombytes('RGBA', (64, 64), texture2ddecoder.decode_etc2a8(pixels, 64, 64),
                            'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    manifest['defeat-trail.png'] = dict(**manifest.pop('hero-defeat/pixels'), texture=tex.m_Name, match='visual')
    mesh, _ = effect_geometry(model, vertex_alpha=True)
    nodes, _ = rig(raw[keys['LOD3']])
    position, rotation = effect_pose(nodes, next(n for n in nodes.values() if n['name'] == model.m_Name))
    motion = decode(raw[keys['clip']], {}, ui=True)
    path_id = crc32(model.m_Name.encode())
    scroll = (crc32(b'_MainTex_ST') & 0x0fffffff) | 0x20000000
    alpha = (crc32(b'_TintColor') & 0x0fffffff) | 0x70000000
    assert motion['tracks'][1:4] == [[(path_id, 3), 'scale'], [(path_id, scroll), 'scalar'], [(path_id, alpha), 'scalar']]
    assert motion['rate'] == 30 and len(motion['rows']) == 42
    assert dict(mat.m_SavedProperties.m_Floats)['_TintColorMultiplier'] == 2
    data['trail'] = dict(mesh=mesh, position=position.tolist(), rotation=rotation.as_quat().tolist(),
                         rate=motion['rate'], frames=[[round(v, 6) for v in row[1:6]] for row in motion['rows']])
    body = '// Generated by tools/hero_defeat.py\nexport const defeatLayers='
    body += json.dumps(data, separators=(',', ':'), allow_nan=False)+'\n'
    path = out/'hero-defeat.js'
    sheet = out/'defeat-trail.png'
    if check:
        assert path.read_text() == body
        with Image.open(sheet) as saved:
            assert saved.tobytes() == image.tobytes()
        for name, entry in manifest.items():
            assert sources[name] == entry, name
    else:
        path.write_text(body)
        image.save(sheet, optimize=True)
        sources.update(manifest)


if __name__ == '__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_hero_defeat(sources, args.apk, args.check)
    if not args.check:
        path.write_text(json.dumps(sources, indent=2)+'\n')
