"""Export the Radiance reveal mesh and three mobile particle layers."""
from hashlib import sha256
from apk_fields import components
from effect_mesh import effect_geometry
from export import UnityPy, export_args, json, out, package_records, rig
from level_up import gradient_keys, particle_layer

keys = dict(prefab='466b096694168fbe', mesh='c4ee7a04d61204de', schemas='7e9a5d098c1ae3fa',
            huanrao='79d9da198b9274d2', shangsheng='c7e48e43f551dd7e', Glow_wenli='a0b5024272877c56',
            line='2977d3d5dbe15014', mask='89153f42fbe5218b', noise='be9fb173acae5e45',
            rays='40b034d8d235095b', light='9da161eaef4d0596',
            scan='2a344f7378a5ead4', band='4a1f136998bd3683', edge='5d89ec44af9c4779',
            mist='321db415a07d210a', flash='f8da20de6a349bb3', pool='f08ce310229aa228',
            stripe='f21e874d60e5ebe8', grain='2c491b4b3e495342', veil='7182614c83c658f5',
            cloud='9a6b02b3487a8c61', glint='c545d4e7374bf773', wash='aac438e878b8c4b1')


def rgba(color):
    return [color.r, color.g, color.b, color.a]


def export_mirror_domain(sources, apk=None, check=False):
    from unpack import values
    raw = package_records({'0': set(keys.values())}, apk)
    records = {name: raw[k] for name, k in keys.items()}
    manifest = {'mirror-domain/'+n: dict(key=k, sha256=sha256(raw[k]).hexdigest()) for n, k in keys.items()}

    def linked(name, ref):
        obj, = UnityPy.load(records[name]).objects
        assert obj.path_id == ref
        return obj.read()

    prefab = records['prefab']
    nodes = {n['name']: n for n in rig(prefab)[0].values()}
    root = 'zhuangbei_jinweixingzhao_xianyin_001_LOD3'
    schema = {name: bytes(blob) for name, blob in values(records['schemas'])}
    parts = {}
    for path, obj, data in components(UnityPy.load(prefab).objects, schema):
        if obj.type.name in ('ParticleSystem', 'ParticleSystemRenderer'):
            owner, name = path.split('/')
            assert owner == root
            parts.setdefault(name, {})[obj.type.name] = (obj, data)

    def layer(name, mode, textures):
        renderer = parts[name]['ParticleSystemRenderer'][1]
        assert renderer['m_RenderMode'] == mode
        ref, = renderer['m_Materials']
        props = linked(name, ref['m_PathID']).m_SavedProperties
        colors, floats = dict(props.m_Colors), dict(props.m_Floats)
        env = dict(props.m_TexEnvs)
        p = parts[name]['ParticleSystem'][0].read()
        init = p.InitialModule
        burst, = p.EmissionModule.m_Bursts
        assert not p.looping and not p.startDelay.scalar and not p.ShapeModule.enabled
        assert (burst.time, burst.countCurve.scalar, init.startLifetime.scalar) == (0, 1, 3)
        node = nodes[name]
        result = dict(name=name, height=node['position'][1], scale=node['scale'], level=floats['_Level'],
                      tint=rgba(colors['_TintColor' if mode == 0 else '_Color']))
        for i, texture in enumerate(textures):
            slot = env['_MainTex'+('' if mode == 0 else str(i+1))]
            tex = linked(texture, slot.m_Texture.path_id)
            assert (tex.m_Width, tex.m_Height, tex.m_TextureFormat) == (128, 128, 50 if texture == 'noise' else 47)
            if mode:
                result['uv'+str(i)] = [slot.m_Scale.x, slot.m_Scale.y, floats['_Scroll'+('2' if i else '')+'X']]
        if mode == 0:
            assert (init.startColor.minMaxState, init.startSize.minMaxState, init.startRotation.minMaxState) == (2, 3, 3)
            result.update(speed=p.simulationSpeed, rate=p.EmissionModule.rateOverTime.scalar,
                          minColor=rgba(init.startColor.minColor), minSize=init.startSize.minScalar/init.startSize.scalar,
                          angle=[init.startRotation.minScalar, init.startRotation.scalar])
            # Export the maximum envelope. Vary the tint and scale per particle at playback.
            init.startColor.minMaxState = 0
            result.update(particle_layer(p))
        else:
            assert not p.SizeModule.enabled and not init.startSize.minMaxState and not p.EmissionModule.rateOverTime.scalar
            result.update(life=init.startLifetime.scalar, width=[[0, init.startSize.scalar, 0, 0]],
                          gain=floats['_MMultiplier'], **gradient_keys(p))
            if mode == 4:
                mesh = linked('mesh', renderer['m_Mesh']['m_PathID'])
                assert p.RotationModule.enabled and not p.RotationModule.curve.minMaxState
                result.update(part=effect_geometry(mesh, vertex_alpha=True)[0], rotation=node['rotation'],
                              spin=p.RotationModule.curve.scalar)
            else:
                result.update(stretch=renderer['m_LengthScale'], speed=init.startSpeed.scalar)
        return result

    data = dict(orbit=layer('huanrao', 4, ['line', 'mask']), rise=layer('shangsheng', 1, ['noise', 'rays']),
                glow=layer('Glow_wenli', 0, ['light']))
    # The moving scan and the mark attached to a revealed hero are separate
    # effects. The two scan materials share one annulus with four UV rows.
    nodes = {n['name']: n for n in rig(records['scan'])[0].values()}
    parts = {}
    for path, obj, fields in components(UnityPy.load(records['scan']).objects, schema):
        if obj.type.name in ('ParticleSystem', 'ParticleSystemRenderer'):
            parts.setdefault(path.split('/')[-1], {})[obj.type.name] = (obj, fields)
    scan = {}
    for key, name, textures in [('edge', 'kuosanhuan (1)', ['stripe', 'grain']),
                                ('mist', 'cjb_rj (1)', ['veil', 'cloud']),
                                ('flash', 'glow_a', ['glint']), ('pool', 'glow_b', ['wash'])]:
        renderer = parts[name]['ParticleSystemRenderer'][1]
        ref, = renderer['m_Materials']
        mat = linked(key, ref['m_PathID']).m_SavedProperties
        p = parts[name]['ParticleSystem'][0].read()
        burst, = p.EmissionModule.m_Bursts
        assert not p.looping and not p.ShapeModule.enabled and not p.startDelay.scalar
        assert (burst.time, burst.countCurve.scalar, p.simulationSpeed) == (0, 1, 1)
        layer = scan[key] = particle_layer(p)
        layer['height'] = nodes[name]['position'][1]+nodes['chuyingjingshi_zhuangbei_01']['position'][1]
        floats = dict(mat.m_Floats)
        band = len(textures) == 2
        layer['tint'] = rgba(dict(mat.m_Colors)['_Color' if band else '_TintColor'])
        layer['gain'] = floats['_MMultiplier' if band else '_TintColorMultiplier']
        for i, texture in enumerate(textures):
            suffix = str(i+1) if band else ''
            env = dict(mat.m_TexEnvs)['_MainTex'+suffix]
            linked(texture, env.m_Texture.path_id)
            if band:
                scroll = '_Scroll'+('2' if i else '')
                layer['uv'+str(i)] = [env.m_Scale.x, env.m_Scale.y, floats[scroll+'X'], floats[scroll+'Y']]
        if band:
            assert renderer['m_RenderMode'] == 4
            mesh = linked('band', renderer['m_Mesh']['m_PathID'])
            scan['part'] = effect_geometry(mesh)[0]
            layer['rotation'] = nodes[name]['rotation']
    data['scan'] = scan
    body = json.dumps(data, separators=(',', ':'), allow_nan=False)
    path = out/'mirror-domain.json'
    if check:
        assert path.read_text() == body
        for name, meta in manifest.items():
            assert sources[name] == meta, name
    else:
        path.write_text(body)
        sources.update(manifest)


if __name__ == '__main__':
    args = export_args(__doc__)
    path = out/'sources.json'
    sources = json.loads(path.read_text())
    export_mirror_domain(sources, args.apk, args.check)
    if not args.check:
        path.write_text(json.dumps(sources, indent=2)+'\n')
