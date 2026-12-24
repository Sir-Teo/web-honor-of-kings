"""Extract the two team acceleration emitters and check the glow-only mobile tier."""
from hashlib import sha256
from apk_fields import components
from effect_mesh import effect_geometry, effect_pose
from export import Image, UnityPy, export_args, json, out, package_records, rig, texture2ddecoder
from level_up import gradient_keys, particle_layer, size_keys

keys = dict(prefab='ec6f4061fefa6fce', eco='05fa4a3b37235ded', schemas='7e9a5d098c1ae3fa',
            glow='17a4e52e2521761a', glowTex='dd92e8c1afa35446', glowPixels='6f571803dd3e1351',
            smoke='08decf445a022362',
            smokeTex='a9942b1adb1a6015', mesh='1bd73ec3696e3612', pixels='a09fc37d32518740')


def pair(curve):
    assert curve.minMaxState == 2
    def keys(track):
        assert all(not f.weightedMode for f in track.m_Curve)
        s = curve.scalar
        return [[f.time, f.value*s, f.inSlope*s, f.outSlope*s] for f in track.m_Curve]
    return [keys(curve.minCurve), keys(curve.maxCurve)]


def export_rally(sources, apk=None, check=False):
    from unpack import values
    raw = package_records({'0': set(keys.values())}, apk)
    records = {name: raw[k] for name, k in keys.items()}
    manifest = {'rally/'+n: dict(key=k, sha256=sha256(raw[k]).hexdigest()) for n, k in keys.items()}
    schema = {name: bytes(blob) for name, blob in values(records['schemas'])}

    def linked(name, ref):
        obj, = UnityPy.load(records[name]).objects
        assert obj.path_id == ref
        return obj.read(check_read=False)

    def layers(prefab, tier):
        nodes = rig(prefab)[0]
        parts = {}
        for path, obj, data in components(UnityPy.load(prefab).objects, schema):
            if obj.type.name in ('ParticleSystem', 'ParticleSystemRenderer'):
                root, parent, name = path.split('/')
                assert (root, parent) == ('zhuangbei_tuanduijiasu_LOD'+tier, 'xunjiebufa')
                parts.setdefault(name, {})[obj.type.name] = (obj, data)
        result = {}
        for name, part in parts.items():
            pos, rotation = effect_pose(nodes, next(n for n in nodes.values() if n['name'] == name))
            renderer = part['ParticleSystemRenderer'][1]
            mode = renderer['m_RenderMode']
            assert mode in (0, 4)
            key = 'smoke' if mode else 'glow'
            ref, = {m['m_PathID'] for m in renderer['m_Materials']}
            props = linked(key, ref).m_SavedProperties
            tex = linked(key+'Tex', dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id)
            assert (tex.m_Width, tex.m_Height, tex.m_TextureFormat) == (128, 128, 47)
            floats = dict(props.m_Floats)
            assert (floats['_TintColorMultiplier'], floats['_ZTestMode']) == (2, 8)
            p = part['ParticleSystem'][0].read()
            init, emit = p.InitialModule, p.EmissionModule
            assert not p.startDelay.scalar and p.simulationSpeed == 1
            layer = result[key] = dict(height=pos[1], forward=pos[2], span=p.lengthInSec,
                                       rate=emit.rateOverTime.scalar, limit=init.maxNumParticles)
            if not mode:
                burst, = emit.m_Bursts
                assert (burst.time, burst.countCurve.scalar, p.looping, p.moveWithTransform) == (0, 1, True, 0)
                assert rotation.apply([1, 0, 0])[2] < -.999 and not p.VelocityModule.inWorldSpace
                assert sources['level-glow_shan/texture']['key'] == keys['glowTex']
                layer.update(particle_layer(p), velocity=size_keys(p.VelocityModule.x, 1))
                continue
            assert not emit.m_Bursts and not p.looping and p.moveWithTransform == 1
            assert rotation.apply([0, 0, 1])[2] < -.999 and renderer['m_RenderAlignment'] == 2
            assert init.size3D and init.rotation3D and not p.SizeModule.separateAxes
            mesh = linked('mesh', renderer['m_Mesh']['m_PathID'])
            uv, clamp = p.UVModule, p.ClampVelocityModule
            assert uv.enabled and uv.cycles == 1 and clamp.enabled and not clamp.drag.scalar
            angles = [init.startRotationX, init.startRotationY, init.startRotation]
            assert all(c.minMaxState == 3 for c in angles)
            layer.update(part=effect_geometry(mesh)[0], lifetime=pair(init.startLifetime),
                         axes=[pair(c) for c in (init.startSize, init.startSizeY, init.startSizeZ)],
                         angles=[[c.minScalar, c.scalar] for c in angles], spin=p.RotationModule.curve.scalar,
                         speed=size_keys(init.startSpeed, 1), dampen=clamp.dampen, cap=clamp.magnitude.scalar,
                         width=size_keys(p.SizeModule.curve, 1), life=1, **gradient_keys(p),
                         frames=size_keys(uv.frameOverTime, 1), columns=uv.tilesX, rows=uv.tilesY)
            # The detached 4x4 sequence was matched visually, independently of the texture header.
            manifest['rally-smoke.png'] = dict(**manifest['rally/pixels'], texture=tex.m_Name, match='visual')
        return result

    data = layers(records['prefab'], '3')
    assert layers(records['eco'], '4') == dict(glow=data['glow'])
    body = json.dumps(data, separators=(',', ':'), allow_nan=False)
    def texture(key):
        pixels = texture2ddecoder.decode_etc2a8(records[key], 128, 128)
        return Image.frombytes('RGBA', (128, 128), pixels, 'raw', 'BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)

    assert Image.open(out/'level-glow_shan.png').tobytes() == texture('glowPixels').tobytes()
    image = texture('pixels')
    path, sheet = out/'rally.json', out/'rally-smoke.png'
    if check:
        assert path.read_text() == body and Image.open(sheet).tobytes() == image.tobytes()
        for name, meta in manifest.items():
            assert sources[name] == meta, name
    else:
        path.write_text(body)
        image.save(sheet)
        sources.update(manifest)


if __name__ == '__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_rally(sources, args.apk, args.check)
    if not args.check:
        path.write_text(json.dumps(sources, indent=2)+'\n')
