"""Lu Bu LOD3 effect meshes and their APK material references."""
from struct import pack, unpack_from
from zlib import crc32
from area_spells import animation
from effect_mesh import effect_mesh, effect_geometry
from level_up import particle_layer, gradient_keys, size_keys
from halberd_attacks import export_attacks
from export import Image, MeshHandler, UnityPy, json, out, rig, source, sources, texture2ddecoder


def effect_parts(group, key):
    prefab = source('lu-bu/'+group+'/prefab', key)
    nodes, _ = rig(prefab)
    objects = list(UnityPy.load(prefab).objects)
    def components(kind):
        return {unpack_from('<q', o.get_raw_data(), 4)[0]:o for o in objects if o.type.name == kind}
    names = {o.read().m_Name:o.path_id for o in objects if o.type.name == 'GameObject'}
    by_name = {node['name']:node for node in nodes.values()}
    emitters = components('ParticleSystem')
    renderers = components('ParticleSystemRenderer')
    def asset(label, key):
        return next(iter(UnityPy.load(source('lu-bu/'+group+'/'+label, key)).objects))
    return nodes, names, by_name, emitters, renderers, asset


def effect_texture(name, image, pixels, fmt=47):
    record = image.read()
    assert (record.m_Width,record.m_Height,record.m_TextureFormat) == (128,128,fmt)
    file = 'halberd-'+name+'.png'
    data = source(file,pixels)
    sources[file]['match'] = 'visual'
    assert len(data) == record.m_StreamData.size
    raw = (texture2ddecoder.decode_etc2 if fmt==45 else texture2ddecoder.decode_etc2a8)(data,128,128)
    Image.frombytes('RGBA',(128,128),raw,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    return file


def soul_shield():
    _, names, by_name, emitters, renderers, asset = effect_parts('souls','510b56d5a33b08d8')
    layers = {}
    for name,key,channels in [
        ('qiu_an','0536ab1fb780342a',[('_MainTex','bdb2a9044f84cecf','ba16ab9c6876f5b0')]),
        ('wind','709a8a7622e4adfc',[('_MainTex1','e223da97b07499f2','69f76d7e9bf458f9'),
                                    ('_MainTex2','e73fc7a555d57f2b','03828cf3f1d0f46f')])
    ]:
        owner = names[name]
        renderer = renderers[owner].get_raw_data()
        material = asset(name+'/material',key)
        assert pack('<q',material.path_id) in renderer
        props = material.read().m_SavedProperties
        floats = dict(props.m_Floats)
        maps = []
        for prop,tex,pixels in channels:
            ref = dict(props.m_TexEnvs)[prop]
            image = asset(name+'/'+prop,tex)
            assert ref.m_Texture.m_PathID == image.path_id
            file = effect_texture(name+prop,image,pixels)
            maps.append(dict(texture=file,offset=[ref.m_Offset.x,ref.m_Offset.y],
                             repeat=[ref.m_Scale.x,ref.m_Scale.y]))
        p = emitters[owner].read()
        assert p.startDelay.scalar==0 and not p.looping and not p.RotationModule.enabled
        node = by_name[name]
        layer = particle_layer(p)
        assert layer['life']==5
        layer.update(position=node['position'],rotation=node['rotation'],scale=node['scale'],
                     angle=p.InitialModule.startRotation.scalar,maps=maps)
        if name=='wind':
            mesh = asset('mesh','e7715d13558a0305')
            assert pack('<q',mesh.path_id) in renderer
            layer.update(scroll=floats['_ScrollX'],gain=floats['_MMultiplier'])
        else:
            layer['gain']=floats['_TintColorMultiplier']
        layers[name]=layer
    return layers


def slash_trails(swing):
    nodes, names, by_name, emitters, renderers, asset = effect_parts('trails','97851fc625116a86')
    mesh = asset('mesh', '46df3a8894ce1f24')
    layers = []
    # The detached ETC streams are visual matches. The renderer links the
    # mesh and material, and the material identifies the main texture record.
    for name, mat, tex, pixels, fmt in [
        ('daoguang_01','117ae3d723b30888','b65c9a1f242dcae0','7ba5300949006c56',45),
        ('daoguang_05','dd82deee2f8cf26f','bef4b30c6c4303ff','5848e5bb0acf230c',47)
    ]:
        owner = names[name]
        renderer = renderers[owner].get_raw_data()
        material = asset(name+'/material',mat)
        image = asset(name+'/texture',tex)
        assert all(pack('<q',obj.path_id) in renderer for obj in (mesh,material))
        props = material.read().m_SavedProperties
        assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.m_PathID == image.path_id
        file = effect_texture(name,image,pixels,fmt)
        p = emitters[owner].read()
        burst, = p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.InitialModule.startSpeed.scalar)==(0,1,1,0)
        spin = p.RotationModule.curve
        assert p.RotationModule.enabled and spin.minMaxState==1 and not p.RotationModule.separateAxes
        first,last = spin.maxCurve.m_Curve
        assert (first.time,last.time,first.outSlope,last.inSlope)==(0,1,0,0)
        node = by_name[name]
        assert nodes[node['parent']]['name']=='New'
        # Animator paths are relative to LvBu_daooguang_1. Select the
        # two main texture scales, offsets and the four tint channels.
        path = crc32(('New/'+name).encode())
        props_ids = [base+(k<<28) for base in (109495689,1090582214) for k in range(4)]
        clip = animation('trails','bf0059910d61f57e',[(path,v,0) for v in props_ids],'lu-bu')
        assert clip['rate']==30 and len(clip['frames'])==79
        layers.append(dict(name=name,texture=file,delay=round(p.startDelay.scalar,5),
            spin=[first.value*spin.scalar,last.value*spin.scalar],
            position=node['position'],rotation=node['rotation'],scale=node['scale'],
            gain=dict(props.m_Floats).get('_TintColorMultiplier',1),material=clip,**particle_layer(p)))
    # The basic swing and both ribbons share one mesh, with vertex opacity
    # applied only to the ribbons.
    geometry = MeshHandler(mesh.read(),version=(2022,3,5,1))
    geometry.process()
    assert [round(c,6) for vertex in geometry.m_Vertices for c in vertex]==swing['position']
    assert len(geometry.m_Colors)==len(geometry.m_Vertices)
    colors = [round(c,6) for vertex in geometry.m_Colors for c in vertex]
    return dict(layers=layers,rgba=colors,rotation=by_name['LvBu_daooguang_1']['rotation'])


def sweep_trails(trails):
    # Both mobile prefabs use the same controller, materials and mesh.
    layers = []
    for lod, key in [(3, 'f8aca9266a27d976'), (4, 'ae36139a7ce0c7db')]:
        group = 'sweep-lod'+str(lod)
        nodes, names, by_name, emitters, renderers, asset = effect_parts(group, key)
        assert 'LvBu_attack06_spell03_LOD'+str(lod) in names
        controller = asset('controller', '74c14bb766823259')
        controller_id = pack('<q', controller.path_id)
        assert any(controller_id in o.get_raw_data() for o in UnityPy.load(source('lu-bu/'+group+'/prefab', key)).objects
                   if o.type.name == 'Animator')
        motion = 'ea6e5cbfb88a5ee3'
        assert pack('<q', asset('clip', motion).path_id) in controller.get_raw_data()
        # The controller rotates New about its Y axis and scales the parent.
        pivot = by_name['New']
        assert nodes[pivot['parent']]['name'] == 'LvBu_daooguang_1'
        parent = by_name['LvBu_daooguang_1']['rotation']
        transform = animation('sweep', motion, [(crc32(b'New'), 4, 1), (0, 3, 0)], 'lu-bu')
        assert len(transform['frames']) == 56 and transform['rate'] == 30
        mesh = asset('mesh', '46df3a8894ce1f24')
        current = []
        for layer, mat, tex in zip(trails['layers'], ['117ae3d723b30888', 'd5e07333a759a713'],
                                   ['b65c9a1f242dcae0', 'bef4b30c6c4303ff'], strict=True):
            name = layer['name']
            owner = names[name]
            renderer = renderers[owner].get_raw_data()
            material = asset(name+'/material', mat)
            assert all(pack('<q', o.path_id) in renderer for o in (mesh, material))
            props = material.read().m_SavedProperties
            assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.m_PathID == asset(name+'/texture', tex).path_id
            assert tex == sources['lu-bu/trails/'+name+'/texture']['key']
            floats = dict(props.m_Floats)
            assert floats['_ZTestMode'] == 8
            if name == 'daoguang_05':
                assert (floats['_BlendSrc'], floats['_BlendDst']) == (5, 10)
            p = emitters[owner].read()
            burst, = p.EmissionModule.m_Bursts
            assert (burst.time, burst.countCurve.scalar, p.startDelay.scalar, p.simulationSpeed) == (0, 1, 0, 1)
            assert p.InitialModule.startSpeed.scalar == 0 and p.scalingMode == 1
            assert p.RotationModule.enabled and not p.RotationModule.separateAxes
            node = by_name[name]
            assert nodes[node['parent']] is pivot
            path = crc32(('New/'+name).encode())
            ids = [base+(k<<28) for base in (109495689, 1090582214) for k in range(4)]
            clip = animation('sweep', motion, [(path, v, 0) for v in ids], 'lu-bu')
            current.append(dict(name='sweep_'+name, texture=layer['texture'], delay=0,
                                position=node['position'], rotation=node['rotation'], scale=node['scale'],
                                angle=p.InitialModule.startRotation.scalar, spin=size_keys(p.RotationModule.curve, 1),
                                gain=floats.get('_TintColorMultiplier', 1), material=clip,
                                additive=name == 'daoguang_01', **particle_layer(p)))
        if lod == 3:
            layers = current
        else:
            assert current == layers
    assert all(layer['life'] == .74 for layer in layers)
    return dict(layers=layers, rotation=parent, transform=transform, scale=pivot['scale'])


def weapon_enchant():
    layers = {}
    specs = [
        ('ms_2','651c9dcc97b9481c','de04404a0c173db3',[('_MainTex1','4bdd58373926bce4')]),
        ('baodian','f382184ac179570c','ec2c63a53e630a4d',[('_MainTex','ea779b6978d95467')]),
        ('qiliu01','d6ba397f841a117b','1399e1cbe1885938',
         [('_MainTex1','d601b62904feae3f'),('_MainTex2','8ab42ff698b3f6bd')])
    ]
    for lod,key in [(3,'ba86ab076867fa4e'),(4,'275f10d615b97cc1')]:
        nodes,names,by_name,emitters,renderers,asset = effect_parts('enchant-lod'+str(lod),key)
        assert 'LvBU_buff01_Bip001_Prop1_spell03_LOD'+str(lod) in names
        for name,geometry,material,textures in specs:
            if lod==4 and name=='qiliu01':
                assert name not in names
                continue
            node = by_name[name]
            assert nodes[node['parent']]['name']=='all'
            binding = renderers[names[name]].get_raw_data()
            mesh = asset(name+'/mesh',geometry)
            mat = asset(name+'/material',material)
            assert all(pack('<q',o.path_id) in binding for o in (mesh,mat))
            props = mat.read().m_SavedProperties
            colors,floats = dict(props.m_Colors),dict(props.m_Floats)
            tint = colors.get('_Color') or colors['_TintColor']
            gain = floats.get('_MMultiplier',floats.get('_TintColorMultiplier'))
            maps = []
            for prop,k in textures:
                ref = dict(props.m_TexEnvs)[prop]
                record = asset(name+'/'+prop,k)
                assert ref.m_Texture.m_PathID==record.path_id
                maps.append(dict(name=record.read().m_Name,offset=[ref.m_Offset.x,ref.m_Offset.y],
                                 repeat=[ref.m_Scale.x,ref.m_Scale.y]))
            p = emitters[names[name]].read()
            init = p.InitialModule
            burst, = p.EmissionModule.m_Bursts
            assert (burst.time,burst.countCurve.scalar,init.startSpeed.scalar,p.startDelay.scalar)==(0,1,0,0)
            assert not p.SizeModule.enabled and not p.RotationModule.enabled and init.size3D
            assert p.looping==(name=='ms_2') and init.maxNumParticles==1
            part,_ = effect_geometry(mesh.read(),vertex_alpha=True)
            part.update(positionOffset=node['position'],rotation=node['rotation'],maps=maps,
                        size=[init.startSize.scalar,init.startSizeY.scalar,init.startSizeZ.scalar],
                        gain=gain,tint=[tint.r,tint.g,tint.b,tint.a],scroll=floats.get('_ScrollY',0),
                        life=round(init.startLifetime.scalar,4),**gradient_keys(p))
            if lod==4:
                assert layers[name]==part
            else:
                layers[name]=part
    return layers


def export_lu_bu():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('arena','a32093ee1113edf8','3770f332058557db','5a007e5e88ac188b','c65d966694b8b49a'),
        ('rim','a32093ee1113edf8','eb137acad9d21e52','95aaca94e7effdd2','b197a4fec3f5d066'),
        ('warning','3c3ffb926e6ea2b0','af3b30aa1dee0f30','52f98a8ac0996581','df1a444c2d019c9b'),
        ('impact','3c3ffb926e6ea2b0','fb45cd31c97aa11a','c7260a26b59e9f6d','e448cc55b6287ce9'),
        ('blade','97851fc625116a86','9757f88425138cda','9d92e2c26fa09864','4ba6d0a7b9995f29'),
        ('slash','97851fc625116a86','2b95d9a89995de94','3008928ae2578ab6','0233e20d10e98620'),
        ('soul','ebadbb15d9621340','076e6b79b593fc84','39b66d084b8428c7','ae22b712bc3564ab'),
        ('shield','510b56d5a33b08d8','e7715d13558a0305','709a8a7622e4adfc','e223da97b07499f2'),
        ('swing','2676982474a9c8c3','46df3a8894ce1f24','194d87842b46e959','ce9290ccdc61d480')
    ]:
        if name=='arena':
            arena,clip=effect_mesh('lu-bu/arena',prefab,mesh,material,tex,
                animation_root='ms_Cpmj_pxy_125_s',clip_key='7ecdd0cdec4147e3')
            assert len(clip['tracks'])==160 and len(clip['rows'])==143
            parts[name]=arena
            (out/'halberds-rise.json').write_text(json.dumps(clip,separators=(',',':'),allow_nan=False)+'\n')
        else:
            parts[name]=effect_mesh('lu-bu/'+name,prefab,mesh,material,tex)
    parts['trails']=slash_trails(parts['swing'])
    parts['sweep']=sweep_trails(parts['trails'])
    parts['souls']=soul_shield()
    parts['attacks']=export_attacks(parts['swing'],effect_parts)
    parts['enchant']=weapon_enchant()
    (out/'lu-bu.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
