"""Wukong and Wuyan basic attack emitters from both mobile quality tiers."""
from struct import pack, unpack_from
from effect_mesh import effect_geometry
from export import Image, UnityPy, json, out, rig, source, sources, texture2ddecoder
from level_up import particle_layer

# Tiers are independent. Wuyan's second swing even changes mesh and pivot.
prefabs = {
    167: ('Wukong', [
        ('67783dd0d5086340','f1f1dd41830b579b'),
        ('51cd3e0fa3cd70d5','9244343f00dc38aa'),
        ('c877150e1a72801a','695252bc9b301143')]),
    117: ('zhongwuyan', [
        ('4240bdb4100fa8ce','87b9c283f5f72dcf'),
        ('2b6068b719809a5e','dbe6a08aa9a5b9c5'),
        ('f924b8f98b200e46','32248b87a0abfb90')])
}
# Material and Texture2D pointers are verified. Detached streams are visual
# matches, with the crescent choices checked against the trimmed mesh UVs.
materials = {
    'staff': ('0f9a2e50fdfc0f6d','4adda24c18508da9','76a8180f248a0240'),
    'staff-low': ('77f199bbc593662f','12526d0200086dfd','e62a63f33494f835'),
    'thrust': ('ace74256fe824b32','91a754dde351eb37','4fcd1954bd62e966'),
    'rays': ('10fbc29d42ef28d2','af037a079d7f5569','3aa8b939682b5a0d'),
    'thrust-low': ('e1bc95b213ec1e72','4b92b821b95675ac','00d13aa6d2eb6362'),
    'hammer': ('4eea7e1e1c0ee85a','0fc8a2333d26b496','3a857e1c68caac6d'),
    'hammer-low': ('e576d46c178a5121','994dfa6c2b0c1b26','608ba9ddf208b758'),
    'ring': ('de7e56a04cc421a2','b86462bcea66aa45','748c1cec66ea8402'),
    'shock': ('686565bcba14c62e','77d94b37c513b8dc','2bd55d111978770a')
}
meshes = {
    'staff1':'3d9b845d4f1b967b', 'staff2':'1858bb9f8aeb73bf',
    'rays':'ffd768ce4d07dee7', 'hammer':'7018663ee2dc952f',
    'hammer-low':'257adfecd78bac7c'
}

def asset(key, kind, path):
    data = source(path+'/'+kind,key)
    return next(o for o in UnityPy.load(data).objects if o.type.name==kind)

def material(label, renderer):
    path = 'swings/'+label
    key,texture,pixels = materials[label]
    obj = asset(key,'Material',path)
    assert pack('<q',obj.path_id) in renderer
    props = obj.read().m_SavedProperties
    tint = dict(props.m_Colors)['_TintColor']
    main = dict(props.m_TexEnvs)['_MainTex']
    tex = asset(texture,'Texture2D',path)
    assert tex.path_id==main.m_Texture.m_PathID
    record = tex.read()
    file = 'swing-'+label+'.png'
    raw = source(file,pixels)
    w = record.m_Width
    assert w==record.m_Height and record.m_StreamData.size==len(raw)
    decode = {45:texture2ddecoder.decode_etc2,47:texture2ddecoder.decode_etc2a8,
              50:lambda data,x,y:texture2ddecoder.decode_astc(data,x,y,6,6)}
    data = decode[record.m_TextureFormat](raw,w,w)
    Image.frombytes('RGBA',(w,w),data,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file].update(match='visual',texture=record.m_Name)
    return dict(file=file,opaque=min(data[3::4])==255,repeat=record.m_TextureSettings.m_WrapU==0,
                uv=[main.m_Scale.x,main.m_Scale.y,main.m_Offset.x,main.m_Offset.y],
                tint=[tint.r,tint.g,tint.b,tint.a],gain=dict(props.m_Floats)['_TintColorMultiplier'])

def emitters(hero, index, lod, key, geometry):
    name = '%s_attack_%02d_LOD%d'%(prefabs[hero][0],index,lod)
    data = source('swings/'+name+'/prefab',key)
    nodes,_ = rig(data)
    objects = list(UnityPy.load(data).objects)
    names = {o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    assert name in names.values()
    def components(kind):
        return {unpack_from('<q',o.get_raw_data(),4)[0]:o for o in objects if o.type.name==kind}
    renderers = components('ParticleSystemRenderer')
    layers = []
    for owner,component in components('ParticleSystem').items():
        node = names[owner]
        p = component.read()
        initial = p.InitialModule
        burst, = p.EmissionModule.m_Bursts
        assert (burst.time,p.simulationSpeed,p.scalingMode,initial.startSize.minMaxState)==(0,1,2,0)
        raw = renderers[owner].get_raw_data()
        mode = unpack_from('<i',raw,180)[0]
        if hero==167:
            label = 'staff' if index<3 else 'rays' if node=='ray002' else 'thrust'
            if lod==4:label+='-low'
        else:
            label = 'hammer' if index<3 else {'pingmian_ring':'ring','quan':'shock'}[node]
            if lod==4 and index==2:label+='-low'
        layer = dict(name=label, delay=round(p.startDelay.scalar,5), count=int(burst.countCurve.scalar),
                     angle=initial.startRotation.scalar,**particle_layer(p),**material(label,raw))
        # Ignore the staging location of the prefab root. Intermediate
        # transforms apply to the emitter origin even in Shape scaling mode.
        chain = []
        parent, = (n for n in nodes.values() if n['name']==node)
        while parent['name']!=name:
            chain.insert(0,{k:parent[k] for k in ('position','rotation','scale')})
            parent=nodes[parent['parent']]
        layer['chain']=chain
        if mode==4:
            mesh = 'staff'+str(index) if hero==167 and index<3 else label
            link = asset(meshes[mesh],'Mesh','swings/'+mesh)
            assert pack('<q',link.path_id) in raw
            geometry[mesh],_ = effect_geometry(link.read(),vertex_alpha=mesh=='rays')
            layer['mesh']=mesh
            if p.RotationModule.enabled:
                assert not p.RotationModule.curve.minMaxState
                layer['spin']=p.RotationModule.curve.scalar
        elif mode==1:
            assert label.startswith('thrust') and p.UVModule.enabled
            uv=p.UVModule
            assert uv.tilesX==1 and not uv.frameOverTime.minMaxState and not uv.startFrame.scalar
            layer.update(stretch=-unpack_from('<f',raw,200)[0],rows=uv.tilesY,
                         row=int(uv.frameOverTime.scalar*uv.tilesY))
        else:
            assert mode==2 and not initial.startSpeed.scalar
            layer['randomAngle']=initial.startRotation.minMaxState==3
        if initial.startSpeed.scalar:
            assert p.ShapeModule.enabled and p.ShapeModule.angle==0
            layer['speed']=initial.startSpeed.scalar
        layers.append(layer)
    assert len(layers)==(2 if index==3 and (hero==117 or lod==3) else 1)
    return sorted(layers,key=lambda x:x['name'])

def export_swings():
    for hero,(_,attacks) in prefabs.items():
        for lod in (3,4):
            geometry = {}
            layers = [emitters(hero,i,lod,tiers[lod-3],geometry) for i,tiers in enumerate(attacks,1)]
            file = out/f'{hero}-swings-{lod}.json'
            file.write_text(json.dumps(dict(geometry=geometry,layers=layers),separators=(',',':'),allow_nan=False)+'\n')
