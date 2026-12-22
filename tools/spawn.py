"""Read the Born and Revival actions, their two detail levels and the emitters."""
from hashlib import sha256
from struct import pack, unpack_from
from zipfile import ZipFile
from zlib import crc32

import lz4.block
from apk_fields import components, fields
from effect_mesh import effect_geometry
from export import export_args, Image, UnityPy, decode, json, out, root, sources, texture2ddecoder
from level_up import gradient_keys, particle_layer, size_keys
from skill_actions import Action, EFFECT, text
from unpack import unpack, values

KEYS = {
    'birth': '1afce03f882c543e', 'self': '2bf2320f99f031df', 'schemas': '7e9a5d098c1ae3fa',
    'revive': 'd4eae48e0622fcc6', 'reviveAlt': '3b3d86eb89c1ddc0',
    'returnFull': '5e4e35014caf39c4', 'returnLow': 'dd93f699ef2474f2',
    'mist': '955acaf7a78dd867', 'fall': '190e81896b446774',
    'full': 'cc4f42df9e155072', 'low': '4782b9753519ba19', 'mesh': 'd0016e1ac2ae9e9f',
    'controller': '16481cd4046b25f5', 'motion': 'bcf7831a6e158fc7',
    'spiral': 'cf5581e8fd665d0b', 'shader': 'a7c980ba95c36d2b',
    'pillar': '79e90d660b334dc0', 'flash': '05c6d00a776ba10e'
}
# Texture2D references are bound by path ID. Detached texture streams are
# visual matches by dimensions, format and profile, not named references.
IMAGES = {
    'mist': ('mist', '_MainTex', '77349533c55efdcc', 'a49f42ca363cba0c'),
    'fall': ('fall', '_MainTex', 'bf126baf0d60389c', '179e052f651e0236'),
    'trail': ('spiral', '_MainTex1', 'c3f95206b12a98ec', '4e21b4725c078c15'),
    'glow': ('spiral', '_MainTex2', '47a47a63f53b7f49', '101db40742e10fe8'),
    'beam': ('pillar', '_MainTex', '832aecb8f123517e', '105ab79bc235dae4'),
    'flash': ('flash', '_MainTex', '93e930b121848e8d', '43d3cf6eb198d146')
}
# The song and loading-screen exporters already write these ASTC streams.
SHARED = {'mist': 'song-head', 'fall': 'cheer-light'}
GRAVITY = -9.81
for name, (_, _, texture, stream) in IMAGES.items():
    KEYS[name+'/texture'] = texture
    KEYS[name+'/stream'] = stream


def ribbon(p):
    init, shape, size = p.InitialModule, p.ShapeModule, p.SizeModule
    burst, = p.EmissionModule.m_Bursts
    # Both count curves already start at the emitter's live particle cap.
    assert burst.countCurve.minMaxState == 3
    assert burst.countCurve.scalar >= burst.countCurve.minScalar == init.maxNumParticles
    assert init.startLifetime.minMaxState == init.startSpeed.scalar == 0
    assert p.RotationModule.enabled and shape.enabled and shape.type in (4, 8)

    def span(curve):
        assert curve.minMaxState == 3
        return [curve.minScalar, curve.scalar]

    ranges = [span(init.startSize)]
    if init.size3D:
        ranges += [span(init.startSizeY), span(init.startSizeZ)]
    layer = dict(life=round(init.startLifetime.scalar, 4), count=init.maxNumParticles,
                 radius=shape.radius.value, thickness=shape.radiusThickness,
                 coneLength=shape.length if shape.type == 8 else 0,
                 coneAngle=shape.angle, sizes=ranges, rotation=span(init.startRotation),
                 angle=0, spin=size_keys(p.RotationModule.curve, 1), **gradient_keys(p))
    if p.VelocityModule.enabled:
        assert not p.VelocityModule.inWorldSpace
        layer['lift'] = size_keys(p.VelocityModule.z, 1)
    if size.enabled:
        assert size.separateAxes and init.size3D
        layer.update(width=size_keys(size.curve, 1), length=size_keys(size.y, 1), depth=size_keys(size.z, 1))
    else:
        layer['width'] = [[0, 1, 0, 0]]
    return layer


def extract(blobs, check):
    for key in ('birth', 'self', 'revive', 'reviveAlt'):
        revive = key.startswith('revive')
        action = Action(KEYS[key], blobs[key])
        at, _, event = next(action.events(EFFECT))
        path = 'huijidi_dead' if revive else 'chusheng_01'
        assert at == 0 and text(event[6]).endswith('/born_back_reborn/'+path)
        at, _, cue = next(action.events(0xc10a035c))
        assert at == 0 and text(cue[1]) == ('Play_Revive' if revive else 'Play_Born')
    schemas = {k: bytes(v) for k, v in values(blobs['schemas'])}

    def obj(key):
        item, = UnityPy.load(blobs[key]).objects
        return item

    materials = {key: fields(obj(key), schemas) for key in ('spiral', 'pillar', 'flash', 'mist', 'fall')}
    props = {k: v['m_SavedProperties'] for k, v in materials.items()}
    for name, (mat, slot, _, _) in IMAGES.items():
        image = obj(name+'/texture')
        ref = dict(props[mat]['m_TexEnvs'])[slot]
        assert ref['m_Texture']['m_PathID'] == image.path_id
        t = image.read()
        w, h = t.m_Width, t.m_Height
        stream = blobs[name+'/stream']
        assert len(stream) == t.m_CompleteImageSize
        if t.m_TextureFormat == 50:
            pixels = texture2ddecoder.decode_astc(stream, w, h, 6, 6)
        else:
            decode_pixels = {45: texture2ddecoder.decode_etc2, 47: texture2ddecoder.decode_etc2a8}
            pixels = decode_pixels[t.m_TextureFormat](stream, w, h)
        decoded = Image.frombytes('RGBA', (w, h), pixels, 'raw', 'BGRA')
        decoded = decoded.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        path = out/(SHARED.get(name, 'spawn-'+name)+'.png')
        if check:
            with Image.open(path) as saved:
                assert saved.size == decoded.size and saved.convert('RGBA').tobytes() == decoded.tobytes(), path
        else:
            decoded.save(path)

    assert materials['spiral']['m_Shader']['m_PathID'] == obj('shader').path_id
    shader = blobs['shader']
    start = shader.rindex(pack('<5I', 1, 9, 1, 0, 1))+20
    length, _, size, _ = unpack_from('<4I', shader, start)
    program = lz4.block.decompress(shader[start+16:start+16+length], uncompressed_size=size)
    assert all(s in program for s in (b'texture(_MainTex1', b'_UVXX.xx', b'_Scroll2X', b'texture(_MainTex2'))
    mask = dict(props['spiral']['m_TexEnvs'])['_MainTex2']
    colors = dict(props['spiral']['m_Colors'])
    assert colors['_VisualClarity']['g'] == 1
    floats = dict(props['spiral']['m_Floats'])
    assert (floats['_SrcBlend'], floats['_DestBlend']) == (5, 1)
    glow = dict(repeat=list(mask['m_Scale'].values()), offset=list(mask['m_Offset'].values()),
                scroll=floats['_Scroll2X']/20, distort=colors['_UVXX']['r'],
                gain=list(colors['_VisualClarity'].values())[:3])
    model = obj('mesh')
    mesh, _ = effect_geometry(model.read(), vertex_alpha=True)
    assert pack('<q', obj('motion').path_id) in blobs['controller']
    clip = decode(blobs['motion'], {}, ui=True)
    offsets = {key: i for i, (key, kind) in enumerate(clip['tracks']) if kind == 'scalar'}
    scroll = (crc32(b'_MainTex1_ST') & 0x0fffffff) | 0x20000000
    names = ['luoxuan', 'luoxuan02']
    indices = [offsets[crc32(n.encode()), scroll] for n in names]
    frames = [[row[i] for i in indices] for row in clip['rows']]

    def prefab(key):
        revival = key.startswith('return')
        nodes = {}
        for path, o, d in components(UnityPy.load(blobs[key]).objects, schemas):
            node = nodes.setdefault(path.split('/')[-1], {})
            node[o.type.name] = o if o.type.name == 'ParticleSystem' else d
        if key == 'full':
            assert nodes['chusheng_ani']['Animator']['m_Controller']['m_PathID'] == obj('controller').path_id
        layers = {}
        for name, node in nodes.items():
            if 'ParticleSystem' not in node:
                continue
            p = node['ParticleSystem'].read()
            burst, = p.EmissionModule.m_Bursts
            assert not p.looping and p.playOnAwake and p.simulationSpeed == 1
            assert burst.time == p.startDelay.minMaxState == 0
            if name != '3':
                assert p.EmissionModule.rateOverTime.scalar == 0
            render = node['ParticleSystemRenderer']
            if revival:
                mat, mode = ('fall' if name == '3' else 'mist'), 2
            else:
                mat, mode = {'01': ('pillar', 1), '03': ('flash', 2)}.get(name, ('spiral', 4))
            assert render['m_RenderMode'] == mode
            assert render['m_Materials'][0]['m_PathID'] == obj(mat).path_id
            transform = node['Transform']
            assert all(abs(x-1) < 1e-5 for x in transform['m_LocalScale'].values())
            pos = list(transform['m_LocalPosition'].values())
            rotation = list(transform['m_LocalRotation'].values())
            if mode == 4:
                assert render['m_Mesh']['m_PathID'] == model.path_id
                layer = dict(position=pos, quaternion=rotation, **ribbon(p))
            else:
                assert burst.countCurve.scalar == 1 and not burst.countCurve.minMaxState
                tint = dict(props[mat]['m_Colors'])['_TintColor']
                gain = dict(props[mat]['m_Floats'])['_TintColorMultiplier']
                init = p.InitialModule
                assert init.startSize.minMaxState == init.startSpeed.minMaxState == 0
                track = particle_layer(p) if p.SizeModule.enabled else dict(
                    life=round(init.startLifetime.scalar, 4), width=[[0, init.startSize.scalar, 0, 0]],
                    **gradient_keys(p))
                # The two roots tilt local Z upwards (01) and downwards (glow).
                height = pos[1]
                if name == '03':
                    height = nodes['01']['Transform']['m_LocalPosition']['y']+pos[2]
                if key == 'returnFull' and name != 'glow':
                    height = nodes['glow']['Transform']['m_LocalPosition']['y']-pos[2]
                layer = dict(name=materials[mat]['m_Name'], height=round(height, 5),
                             tint=[c*gain for c in tint.values()], **track)
                if revival:
                    assert not p.ShapeModule.enabled and not init.gravityModifier.minMaxState
                    layer.update(speed=-init.startSpeed.scalar, texture=SHARED[mat])
                    if name == '3':
                        rate = p.EmissionModule.rateOverTime.scalar
                        assert rate > 0 and init.startLifetime.scalar > p.lengthInSec
                        assert round(p.lengthInSec*rate) == init.maxNumParticles
                        layer.update(gravity=GRAVITY*init.gravityModifier.scalar,
                                     interval=1/rate, count=init.maxNumParticles)
                if mode == 1:
                    assert render['m_VelocityScale'] == 0 and render['m_LengthScale'] < 0
                    layer.update(stretch=-render['m_LengthScale'], speed=p.InitialModule.startSpeed.scalar)
            layers[name] = dict(delay=round(p.startDelay.scalar, 4), **layer)
        return layers

    full, low = prefab('full'), prefab('low')
    assert set(full) == {'01', '03', *names}
    assert low == {k: full[k] for k in ('01', '03')}
    revival = prefab('returnFull')
    assert set(revival) == {'glow', '2', '3'}
    assert prefab('returnLow') == {k: revival[k] for k in ('2', '3')}
    return dict(revival=dict(floor=revival['glow'], wave=revival['2'], fall=revival['3']),
                pillar=full['01'], flash=full['03'], spiral=mesh, glow=glow,
                tint=list(colors['_Color'].values()), layers=[full[n] for n in names],
                clip=dict(rate=clip['rate'], frames=frames))


def export_spawn(check=False, apk=None):
    if apk:
        with ZipFile(apk) as archive:
            # Only the first Gravity vector is needed from PhysicsManager.
            managers = UnityPy.load(archive.read('assets/bin/Data/globalgamemanagers'))
            physics, = (o for o in managers.objects if o.type.name == 'PhysicsManager')
            gx, gy, gz = unpack_from('<3f', physics.get_raw_data())
            assert (gx, round(gy, 2), gz) == (0, GRAVITY, 0)
            records = {k: bytes(v) for k, v in unpack(archive, 'assets/bin/Data/Package/builtin/0/0')
                       if k in KEYS.values()}
        blobs = {k: records[v] for k, v in KEYS.items()}
    else:
        blobs = {k: (root/v).read_bytes() for k, v in KEYS.items()}
    result = extract(blobs, check)
    for name, key in KEYS.items():
        entry = dict(key=key, sha256=sha256(blobs[name]).hexdigest())
        label = 'spawn/'+name
        if name.endswith('/stream'):
            entry['match'] = 'visual'
            if name.split('/')[0] not in SHARED:
                label = 'spawn-'+name.split('/')[0]+'.png'
        sources[label] = entry
    path = out/'spawn.json'
    body = json.dumps(result, separators=(',', ':'), allow_nan=False)+'\n'
    if check:
        assert path.read_text() == body, f'Stale {path}'
    else:
        path.write_text(body)


if __name__ == '__main__':
    args = export_args(__doc__)
    export_spawn(args.check, args.apk)
    manifest = out/'sources.json'
    records = json.loads(manifest.read_text())
    if args.check:
        assert all(records.get(k) == v for k, v in sources.items()), f'Stale {manifest}'
    else:
        records.update(sources)
        manifest.write_text(json.dumps(records, indent=2)+'\n')
    print('Verified Born and Revival, LOD3 and LOD4 emitters, six texture streams and the spiral mask')
