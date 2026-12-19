"""TowerProtection effects in the international 12.1.1.10 package."""
from struct import pack
from UnityPy.export.Texture2DConverter import astc
from effect_mesh import effect_mesh
from export import Image, UnityPy, decode, json, out, rig, source, sources, texture2ddecoder
from level_up import particle_layer


def color(c):
    return [round(getattr(c, key), 6) for key in 'rgba']


def export_tower_armor():
    # The two skinned side pieces share TowerDM's albedo with the ruins.
    for team, (side,prefab,model,material,born,idle,dead) in enumerate([
        ('Blue','90fa1bf6828dd6bd','595329942ba64096','efec60955d60a1a6',
         '77ed6576c5ab5ed8','72294341604980ac','2b48368e99cc64f6'),
        ('Red','1296e2090042910f','7b728ca449ea84a1','b2d29d10a0f79a26',
         'ff5820534db79b83','5f18128a2d1d9de4','f057f5c5a2641f86')
    ]):
        name = 'tower-armor'+str(team)
        rig_data,pose = effect_mesh(name,prefab,model,material,'4e96824f1c7d4c90',
            animation_root='PVP_P_Tower'+side+'_02A',clip_key=born)
        raw = source(name+'/prefab',prefab)
        clips = {'Born':pose}
        for action,key in [('Idle',idle),('Dead',dead)]:
            data = source(name+'/'+action,key)
            clip = next(o for o in UnityPy.load(data).objects if o.type.name=='AnimationClip')
            assert pack('<q',clip.path_id) in raw
            clips[action] = decode(data,rig_data['nodes'])
        rig_data['clips'] = clips
        (out/(name+'.json')).write_text(json.dumps(rig_data,separators=(',',':'),allow_nan=False)+'\n')


def export_tower_protection():
    export_tower_armor()
    prefix = 'tower-protection/'
    buff = 'e2540601b08952f7'
    flash = '74907f8d26563b89'
    layers = {}
    # Each layer's renderer links a mesh and a material. The streamed
    # images are detached, so record the visual stream matches separately.
    for name, prefab, geometry, material, texture, pixels in [
        ('glow_andi',buff,'afadc61d9d5539ad','cfea95b3bd3ebfd3','56c96cd6c41ea889','179e052f651e0236'),
        ('Glow_Add',buff,'63264308512d781c','5e429e83cccb0855','dd92e8c1afa35446','6f571803dd3e1351'),
        ('Qiliu',buff,'4e1202631c350d04','7c8556176e7cb9e7','f77528d245cd003c','1b220900e9769e9a'),
        ('flare',flash,'4c4dce421e6a49cc','91914adee346785f','5361cd98219535dd','077807a675e859b9')
    ]:
        path = prefix+name
        raw = source(path+'/prefab',prefab)
        nodes = {n['name']:n for n in rig(raw)[0].values()}
        node = nodes[name]
        objects = list(UnityPy.load(raw).objects)
        owner = next(o.path_id for o in objects if o.type.name=='GameObject' and o.read().m_Name==name)

        def component(kind):
            return next(o for o in objects if o.type.name==kind and o.get_raw_data()[4:12]==pack('<q',owner))

        def link(kind, key, parent, suffix=''):
            obj = next(o for o in UnityPy.load(source(path+'/'+kind+suffix,key)).objects if o.type.name==kind)
            assert pack('<q', obj.path_id) in parent
            return obj

        renderer = component('MeshRenderer' if name=='glow_andi' else 'ParticleSystemRenderer')
        model = component('MeshFilter') if name=='glow_andi' else renderer
        link('Mesh',geometry,model.get_raw_data())
        mat = link('Material',material,renderer.get_raw_data())
        props = mat.read().m_SavedProperties
        floats = dict(props.m_Floats)
        tint = dict(props.m_Colors)
        ray = name=='Qiliu'
        mesh = effect_mesh(path,prefab,geometry,material,texture,vertex_alpha=ray or name=='Glow_Add')
        layer = dict(mesh=mesh,position=node['position'],rotation=node['rotation'],scale=node['scale'],
                     color=color(tint['_Color' if ray else '_TintColor']),
                     intensity=floats['_MMultiplier' if ray else '_TintColorMultiplier'])
        if name!='glow_andi':
            p = component('ParticleSystem').read()
            if name=='flare':
                burst, = p.EmissionModule.m_Bursts
                assert not p.looping and burst.countCurve.scalar==1
                layer['particle'] = particle_layer(p)
            else:
                init = p.InitialModule
                assert p.looping and not init.size3D and init.maxNumParticles==1 and not init.startSize.minMaxState
                layer.update(startColor=color(init.startColor.maxColor),size=round(init.startSize.scalar,5))
        if ray:
            maps = dict(props.m_TexEnvs)
            layer['scroll'] = [floats['_ScrollX'],floats['_ScrollY']]
            repeat = maps['_MainTex1'].m_Scale
            layer['repeat'] = [repeat.x,repeat.y]
            assert maps['_MainTex1'].m_Texture.path_id==link('Texture2D',texture,mat.get_raw_data()).path_id
            mask = link('Texture2D','442be6271656d6c7',mat.get_raw_data(),'-mask')
            assert maps['_MainTex2'].m_Texture.path_id==mask.path_id
            file = 'tower-mask.png'
            data = source(file,'18f5a002cab524d5')
            assert mask.read().m_TextureFormat==50 and len(data)==mask.read().m_CompleteImageSize
            astc(data,128,128,(6,6)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
            sources[file]['match']='visual'
        layers[name] = layer
        if name=='Glow_Add':
            # Reuse the same texture as the level-up flash.
            assert sources['level-glow_shan.png']['key']==pixels
            continue
        file = 'tower-'+name+'.png'
        data = source(file,pixels)
        tex = link('Texture2D',texture,mat.get_raw_data()).read()
        assert len(data)==tex.m_CompleteImageSize and (tex.m_Width,tex.m_Height)==(128,128)
        if ray:
            assert tex.m_TextureFormat==47
            data = texture2ddecoder.decode_etc2a8(data,128,128)
            image = Image.frombytes('RGBA',(128,128),data,'raw','BGRA')
        else:
            assert tex.m_TextureFormat==50
            image = astc(data,128,128,(6,6))
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file]['match']='visual'
    root = {n['name']:n for n in rig(source(prefix+'rig',buff))[0].values()}
    layers['rootScale']=root['FX_5V5Base_xiagu_Scene_TowerProtection_Buff_RuoHua_LOD3']['scale']
    layers['rootRotation']=root['FX_5V5Base_xiagu_Scene_TowerProtection_Buff_RuoHua']['rotation']
    (out/'tower-protection.json').write_text(json.dumps(layers,separators=(',',':'),allow_nan=False)+'\n')
