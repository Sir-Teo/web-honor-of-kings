"""Extract the Spiketail blade, Fire Beak emitters and jungle healing orb."""
from hashlib import sha256
from struct import pack
from zlib import crc32
from apk_fields import components
from effect_mesh import effect_pose, effect_geometry
from export import Image, UnityPy, decode, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import particle_layer
from skill_actions import Action, EFFECT, integer, text
from unpack import values

schema_key = '7e9a5d098c1ae3fa'
controller, clip, mesh = '3a8de257a80dfe04', 'b6e1f579e44937d9', 'f2d735d5a0c7c17b'
actions = {
    '690c33e9db2d9e1d': [('self', '5a53bae3486207f6', '33832874018b8fc7')],
    'f59c3bf2c74f5d96': [('self', '7eea537c6cf54101', '0f3cdaaafdda52df'),
                         ('target', '4dd42891ffbb7f62', '0b8a0ee039ceb9e9')]}
# Prefab -> material -> texture links are explicit. Detached ETC2A8
# streams are visual matches for the scrolling blade, streak, ring and star.
layers = {
    'daoguang_01': ('05ce7ff2b7e32905', '360aa130e4264532', '7373a4b841cefc92', 'blade', 'Other_CPmj_WF_jp_007'),
    'jiantou': ('e33bee0cd170dde7', '4807cc129a07f52e', 'e27b2126b0b9d531', 'streak', 'Line_CPmj_WF_lyq_015'),
    'souji': ('f83ef327eac7ccaa', '89798760bbd7c7be', '5ab4e4ba48bb95f5', 'ring', 'Circle_CPmj_WF_lyq_001'),
    'shizixing': ('755f8766071f1e9f', '31e7ae2b43ede65f', 'fb59dd75c92e2def', 'star', 'Glow_CPmj_WF_lyq_015')}


def pose(nodes, node):
    pos, rot = effect_pose(nodes, node)
    scale = node['scale']
    while node['parent'] != '0':
        node = nodes[node['parent']]
        x, y, z = node['scale']
        assert x == y == z
        scale = [v*x for v in scale]
    return dict(pos=pos.round(6).tolist(), rotation=rot.as_quat().round(6).tolist()), [round(v, 6) for v in scale]


orb_keys = ('79e45a630bf6bb88', 'e271621eb0fc4efb')


def healing_orb(raw, schema):
    trail = None
    for key, lod in zip(orb_keys, (3, 4), strict=True):
        parts = list(components(UnityPy.load(raw[key]).objects, schema))
        (path, particle), = [(path, obj.read()) for path, obj, _ in parts if obj.type.name == 'ParticleSystem']
        assert path.startswith(f'Xueqiu_hp_LOD{lod}/') and particle.looping
        layer = particle_layer(particle)
        trails = [data for _, obj, data in parts if obj.type.name == 'TrailRenderer']
        if lod == 3:
            glow = layer
            ribbon, = trails
            line = ribbon['m_Parameters']
            grad = line['colorGradient']
            assert grad['m_Mode'] == 0 and all(k['value'] == 1 for k in line['widthCurve']['m_Curve'])
            def keys(channel, count, channels):
                return [[grad[f'{channel}time{i}']/65535, *(grad[f'key{i}'][c] for c in channels)]
                        for i in range(count)]
            trail = dict(life=ribbon['m_Time'], width=line['widthMultiplier'],
                         color=keys('c', grad['m_NumColorKeys'], 'rgb'),
                         opacity=keys('a', grad['m_NumAlphaKeys'], 'a'))
        else:
            assert not trails and glow == layer
    return dict(glow=glow, trail=trail)


def extract(apk=None, check=False):
    keys = {schema_key, controller, clip, mesh, *actions, *orb_keys}
    for group in actions.values():
        for _, high, low in group:
            keys.update((high, low))
    for mat, tex, pixels, _, _ in layers.values():
        keys.update((mat, tex, pixels))
    raw = package_records({'0': keys}, apk)
    schema = {n: bytes(b) for n, b in values(raw[schema_key])}

    def asset(key, kind):
        obj, = UnityPy.load(raw[key]).objects
        assert obj.type.name == kind
        return obj

    shape = asset(mesh, 'Mesh')
    animator = asset(controller, 'AnimatorController')
    assert pack('<q', asset(clip, 'AnimationClip').path_id) in animator.get_raw_data()

    def prefab(key, root, anchor):
        nodes, _ = rig(raw[key])
        assert any(n['parent'] == '0' and n['name'] == root for n in nodes.values())
        parts = {}
        for path, obj, data in components(UnityPy.load(raw[key]).objects, schema):
            parts.setdefault(path, {})[obj.type.name] = (obj, data)
        result = {}
        for path, group in parts.items():
            name = path.split('/')[-1]
            if 'MeshRenderer' in group:
                assert name == 'daoguang_01'
                assert group['MeshFilter'][1]['m_Mesh']['m_PathID'] == shape.path_id
                parent = parts[path.rsplit('/', 1)[0]]
                assert parent['Animator'][1]['m_Controller']['m_PathID'] == animator.path_id
                renderer = group['MeshRenderer'][1]
            elif 'ParticleSystem' in group:
                renderer = group['ParticleSystemRenderer'][1]
            else:
                continue
            part, scale = pose(nodes, nodes[str(group['Transform'][0].path_id)])
            part['anchor'] = anchor
            mat, _, _, role, _ = layers[name]
            material = asset(mat, 'Material')
            assert renderer['m_Materials'][0]['m_PathID'] == material.path_id
            props = material.read().m_SavedProperties
            floats = dict(props.m_Floats)
            if role == 'blade':
                assert floats['_SrcBlend'] == 5 and floats['_DestBlend'] == 1
                part.update(scale=scale, gain=floats['_MMultiplier'])
            else:
                p = group['ParticleSystem'][0].read()
                assert not p.looping and p.simulationSpeed == 1 and p.scalingMode == 0 and not p.ShapeModule.enabled
                assert renderer['m_RenderAlignment'] == 0 and renderer['m_RenderMode'] == int(role == 'streak')
                burst, = p.EmissionModule.m_Bursts
                assert burst.time == 0 and burst.countCurve.scalar == (30 if role == 'star' else 1)
                assert scale[0] == scale[1] == scale[2]
                tint = dict(props.m_Colors)['_TintColor']
                part.update(particle_layer(p, scale[0]), delay=round(p.startDelay.scalar, 5),
                            gain=floats['_TintColorMultiplier'], tint=[tint.r, tint.g, tint.b, tint.a],
                            depthTest=floats['_ZTestMode'] == 4)
                if role == 'streak':
                    assert p.RotationModule.enabled and not p.RotationModule.curve.minMaxState
                    part.update(stretch=renderer['m_LengthScale'], spin=p.RotationModule.curve.scalar,
                                speed=round(p.InitialModule.startSpeed.scalar*scale[0], 6))
                else:
                    assert not p.RotationModule.enabled and p.InitialModule.startSpeed.scalar == 0
            result[role] = part
        return result

    art = {}
    for key, group in actions.items():
        action = Action(key, raw[key])
        (aim, _, _), = action.events(0xb0bf3fe9, {33: 'targetdir'})
        for (t, _, event), (anchor, high, low) in zip(action.events(EFFECT), group, strict=True):
            assert t == aim and action.slots[integer(event.get(0, bytes(4)), 0)] == anchor
            root = text(event[6]).split('/')[-1].removesuffix('_high')
            data = prefab(high, root+'_LOD3', anchor)
            assert prefab(low, root+'_LOD4', anchor) == {k: v for k, v in data.items() if k != 'star'}
            art.update(data)
    assert set(art) == {'blade', 'streak', 'ring', 'star'}
    blade = art['blade']
    blade['mesh'], _ = effect_geometry(shape.read(), vertex_alpha=True)
    motion = decode(raw[clip], {}, ui=True)
    assert motion['rate'] == 30 and len(motion['rows']) == 24
    # Unity material bindings pack the channel above the property's CRC.
    def columns(prop, first):
        base = crc32(prop.encode()) & 0x0fffffff
        return [motion['tracks'].index([(crc32(b'daoguang_01'), base | (i << 28)), 'scalar'])
                for i in range(first, first+4)]
    x, y, z, w = columns('_MainTex1_ST', 0)
    rgba = columns('_Color', 4)
    (uv,) = {(r[x], r[y], r[w]) for r in motion['rows']}
    blade.update(rate=int(motion['rate']), uv=uv, frames=[[r[i] for i in [z, *rgba]] for r in motion['rows']])

    for mat, tex, pixels, role, name in layers.values():
        record = asset(tex, 'Texture2D')
        props = asset(mat, 'Material').read().m_SavedProperties
        slot = '_MainTex1' if role == 'blade' else '_MainTex'
        assert dict(props.m_TexEnvs)[slot].m_Texture.path_id == record.path_id
        t = record.read()
        n = t.m_Width
        assert t.m_Name == name and n == t.m_Height and t.m_TextureFormat == 47
        assert t.m_StreamData.size == len(raw[pixels]) == n*n
        rgba = texture2ddecoder.decode_etc2a8(raw[pixels], n, n)
        image = Image.frombytes('RGBA', (n, n), rgba, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        file = out/f'camp-swipe-{role}.png'
        if check:
            with Image.open(file) as saved:
                assert saved.size == image.size and saved.tobytes() == image.tobytes(), str(file)
        else:
            image.save(file)
    sources = {key: sha256(raw[key]).hexdigest() for key in sorted(keys)}
    body = '// Extracted by tools/camp_swipes.py from 12.1.1.10.\n'
    for name, value in [('campSwipes', art), ('campOrb', healing_orb(raw, schema)), ('campSwipeSources', sources)]:
        body += 'export const '+name+'='+json.dumps(value, separators=(',', ':'), allow_nan=False)+'\n'
    file = out/'camp-swipes.js'
    if check:
        assert file.read_text() == body, str(file)
    else:
        file.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    extract(args.apk, args.check)
