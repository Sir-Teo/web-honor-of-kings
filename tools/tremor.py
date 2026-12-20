"""Lian Po's Spell03 impact and team range prefabs, 12.1.1.10."""
from struct import pack, unpack_from
from zlib import crc32
from export import UnityPy, source, sources, decode, rig
from level_up import particle_layer, gradient_keys


def tremor_layers():
    layers = {}
    prefix = 'lian-po/tremor/'

    def linked(parent, label, key, kind):
        obj, = [o for o in UnityPy.load(source(prefix+label, key)).objects if o.type.name == kind]
        assert pack('<q', obj.path_id) in parent.get_raw_data()
        return obj

    def node(group, key):
        raw = source(prefix+group+'/prefab', key)
        nodes = {n['name']: n for n in rig(raw)[0].values()}
        objects = list(UnityPy.load(raw).objects)
        names = {o.path_id: o.read().m_Name for o in objects if o.type.name == 'GameObject'}
        def component(name, kind):
            obj, = [o for o in objects if o.type.name == kind and
                    names[unpack_from('<q', o.get_raw_data(), 4)[0]] == name]
            return obj
        return nodes, component

    def material(renderer, label, key, main, mask=None):
        obj = linked(renderer, label+'/material', key, 'Material')
        props = obj.read().m_SavedProperties
        textures = dict(props.m_TexEnvs)
        layer = {}
        for field, stream in [('_MainTex', main), ('_ColorMaskTex', mask)]:
            if stream is None:
                continue
            image = linked(obj, label+'/'+field, stream, 'Texture2D')
            tex = textures[field]
            assert tex.m_Texture.path_id == image.path_id
            layer['map' if field == '_MainTex' else 'mask'] = [
                tex.m_Scale.x, tex.m_Scale.y, tex.m_Offset.x, tex.m_Offset.y]
        tint = dict(props.m_Colors)['_TintColor']
        floats = dict(props.m_Floats)
        layer.update(tint=[tint.r, tint.g, tint.b, tint.a],
                     gain=next(floats[k] for k in ('_TintColorMultiplier','_TintColorMul','_Level') if k in floats))
        return layer

    def animation(anchor, controller, clip, label):
        ctrl = linked(component(anchor, 'Animator'), label+'/controller', controller, 'AnimatorController')
        obj = linked(ctrl, label+'/clip', clip, 'AnimationClip')
        anim = decode(bytes(144)+obj.get_raw_data(), {}, ui=True)
        assert anim['rate'] == 60 and all(t == 'scalar' for _, t in anim['tracks'])
        paths = {k:i for i, (k, _) in enumerate(anim['tracks'])}
        def bind(name, *fields):
            indices = []
            for field in fields:
                key = crc32(field.encode())
                start = 4 if field == '_TintColor' else 0
                keys = [key] if field == 'm_Enabled' else [
                    (key & 0xfffffff) | (i << 28) for i in range(start, start+4)]
                indices.extend(paths[crc32(name.encode()), prop] for prop in keys)
            return dict(rate=60, frames=[[row[i] for i in indices] for row in anim['rows']])
        return bind

    plane = '49ff60cb7b3d9943'
    ground = '5ca8101bcef4d690'
    emitter = {
        'crater': ('Particle System (1)', 'dce603fe4e0235b6', 'cd735f737f2c702a', 'd9f5c0c46b3daacb'),
        'flash': ('kuoshan02 (1)', ground, 'e3034d76d199c099', '12c3c9e3c0157b22'),
        'cracks': ('dilie03', ground, '37c4181d05e62b2b', '240cff98f63ed2d7', 'd7d815dce56bcd18'),
        'light': ('kuoshan05', ground, '2f22d8409d078c74', 'dd92e8c1afa35446'),
        'halo': ('glow1', None, 'ad00e56b5f7c3d2e', 'f2de855b20898ade'),
        'ray': ('guangci01', None, '54f0f559862835a7', 'a84836b67a8c3fdd', '5342b723a1f00043'),
        'burst': ('Particle System (1)', plane, '64afb54376ec0aa8', 'c8f70ee39a4b795a'),
        'surge': ('Particle System (2)', plane, '64afb54376ec0aa8', 'c8f70ee39a4b795a'),
        'ally': ('fanweiquan', '3445666a26c257d1', 'd816a5634a6b7b59', 'c24cb58cd0451914', 'f447481326e3d30c'),
        'enemy': ('fanweiquan', '3445666a26c257d1', '47e2aa5d350936cf', 'c24cb58cd0451914', 'f447481326e3d30c')
    }
    for group, prefab, particles, surfaces in [
        ('A3','66ae2aebf49ef076',['crater','flash'],['pull']),
        ('A4','730a0d6d4128e9d9',['burst','flash'],[]),
        ('B3','f483c37ce66aa551',['cracks','light'],['pull','lava']),
        ('B4','f4583b5266e692bc',['cracks','light','surge'],[]),
        ('C3','5308c238217aa0dd',['cracks','halo','ray'],['lava']),
        ('C4','ea3171cbb89f51c9',['cracks','halo','ray'],[]),
        ('E3','082790e29ac1572b',['ally'],[]),
        ('E4','97dbe39a657fb2fb',['ally'],[]),
        ('E_E3','945aac0386dbbf91',['enemy'],[]),
        ('E_E4','481b2ee41a1d8152',['enemy'],[])
    ]:
        nodes, component = node(group, prefab)
        for key in particles:
            name, mesh, *binding = emitter[key]
            renderer = component(name,'ParticleSystemRenderer')
            if mesh:
                linked(renderer,key+'/mesh',mesh,'Mesh')
            layer = material(renderer, key, *binding)
            p = component(name,'ParticleSystem').read()
            init = p.InitialModule
            burst, = p.EmissionModule.m_Bursts
            assert not p.looping and p.simulationSpeed == 1 and burst.time == 0
            assert min(init.maxNumParticles, burst.countCurve.scalar) == 1
            if p.SizeModule.enabled:
                layer.update(particle_layer(p))
            else:
                layer.update(gradient_keys(p), life=round(init.startLifetime.scalar,5),
                             width=[[0,init.startSize.scalar,0,0]])
            layer.update(delay=round(p.startDelay.scalar,5),
                         size=nodes[name]['scale'][0] if p.scalingMode == 1 else 1)
            label = 'fracture' if key == 'cracks' and group.startswith('C') else key
            previous = layers.setdefault(label, layer)
            assert previous == layer, (group, label)
        if surfaces:
            bind = animation('zeze_van_01','84917af1961184c5','99ae75b96bac5b5d','impact')
            for key in surfaces:
                pull = key == 'pull'
                name = 'dianzan_quan_01' if pull else 'dianzan_quan_03'
                linked(component(name,'MeshFilter'), 'surface/mesh', plane, 'Mesh')
                textures = ('b5aea7bd479fdabe','c8f70ee39a4b795a') if pull else (
                    '410bb839f36097bf','9e732f490c2fb073','05d75ff137b0b650')
                layer = material(component(name,'MeshRenderer'), key, *textures)
                layer.update(bind(name,'m_Enabled',*(['_MainTex_ST'] if pull else []),'_TintColor'))
                assert len(layer['frames']) == 92
                layers.setdefault('sizes', {})[group[0]+key] = nodes[name]['scale'][0]
                previous = layers.setdefault(key, layer)
                assert previous == layer
        if group in ('E3','E_E3'):
            enemy = group == 'E_E3'
            keys = ('5eda88a44cc1090e','1091d6884260ccd4') if enemy else ('85b8af3637cf1622','128bea5380784ae0')
            bind = animation('GameObject', *keys, key)
            motion = bind('fanweiquan','_MainTex_ST','_ColorMaskTex_ST')
            assert len(motion['frames']) == (122 if enemy else 303)
            layers[key+'Scroll'] = dict(rate=60, frames=[row[2::4] for row in motion['frames'][:49]])
    # Texture references survive, but the detached streams have unrelated
    # filenames. Record the visually matched browser textures separately.
    for key, files in {
        'ally': ('halberd-attack-trail-mask','cinders-mask'), 'enemy': ('halberd-attack-trail-mask','cinders-mask'),
        'lava': ('halberd-attack-trail-mask','magma-tide'),
        'ray': ('cinders-spiral','halberd-attack-trail-mask'),
        'flash': ('crystal-glow',), 'crater': ('slam-crater',), 'light': ('level-glow_shan',),
        'halo': ('barrage-halo',), 'cracks': (None,'winter-cracks'),
        'pull': ('slam-vortex',), 'burst': ('slam-vortex',), 'surge': ('slam-vortex',)
    }.items():
        for field, name in zip(('_MainTex','_ColorMaskTex'), files):
            if not name:
                continue
            sources[prefix+key+'/'+field].update(match='visual', pixels=name+'.png')
    return layers
