"""Basic attack emitters from both mobile quality tiers."""
from struct import pack, unpack_from
from effect_mesh import effect_geometry
from export import Image, UnityPy, json, out, rig, source, sources, texture2ddecoder
from level_up import gradient_keys, particle_layer, size_keys

# Tiers are independent. Wuyan's second swing even changes mesh and pivot.
prefabs = {
    166: ('XiangYu', [
        ('d65b8618c41a0678','b201d1dc60840f95'),
        ('c9e924eafb605dae','a38e7f0391849360')]),
    153: ('LanLingWang', [
        ('a060313932a7b777','cad24c9558935099'),
        ('7f4540fccd5ac718','84d75952562299e8'),
        ('7717ef27c5397bff','67942d21d52842a7')]),
    129: ('DianWei', [
        ('7e7149bf6cb7cdf9','5d6af1ebef04aea4'),
        ('ccec1f985eaca4ab','013c27d8f3642106'),
        ('7231facb2051cce6','a8aa7fa43afe537a')]),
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
    'arthur': ('3b4acf5989843261','7e2e52092c0da172','6b761cb659e3f97f'),
    'shadow-blade': ('844e6704d6922eff','ae24e83ebc1e769b','ade78cd65f272e10'),
    'shadow-glow': ('15be53c927b2b910','6dff5e9f1f8dbe39','31a512dac32f560a'),
    'shadow-base': ('0dfa1ae6ff11394d','878cd553f54a6af2','881a4b3ada27422d'),
    'shadow-flare': ('cb83b0b2f9a639bf','930442d9e16694d1','7ae8088e288d1beb'),
    'shadow-trail': ('3a864c8c6872f892','3f5519798d4c0f9f','9f6822526db975bd'),
    'shadow-ray': ('c41f51b11640254d','4706dafaf57baf62','3fae7fd60d742325'),
    'axe-shadow': ('77efe7c1c5fdcf31','3d41999e4f1d9aa4','59d4e9066b573142'),
    'axe-edge': ('92d354e240542449','da9cf8d80897abc9','8ac8398598e83cf7'),
    'axe-halo': ('6e9bb04cbcea0539','7be8724149818baf','c5231fb6772c8d45'),
    'axe-blade': ('4f07fd6a7d43bc33','6d6b77af9f3da833','515f493063b0c5fa'),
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
    'arthur':'0213491850e29813',
    'shadow-blade':'03de7b2e714c79ff', 'shadow-plane':'421b2a1550609f17',
    'axe-arc':'d1f8766be3411576', 'axe-edge':'3b2ee37b096a9ab1', 'axe-halo':'a227bc69f020e640',
    'staff1':'3d9b845d4f1b967b', 'staff2':'1858bb9f8aeb73bf',
    'rays':'ffd768ce4d07dee7', 'hammer':'7018663ee2dc952f',
    'hammer-low':'257adfecd78bac7c'
}

extended_axes = [
    ('dd888110ef197aba','3e54c1b02c535d49'),
    ('ab2cc3e3999215ff','84777f6d160585b9'),
    ('c78cc03bb52318cf','7d57147c8f1da807')
]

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
    # Sling already exports the same texture. The swing needs its own UVs.
    file = 'sling-trail.png' if label=='shadow-trail' else 'swing-'+label+'.png'
    raw = source(file,pixels)
    w,h = record.m_Width,record.m_Height
    assert record.m_StreamData.size==len(raw)
    decode = {45:texture2ddecoder.decode_etc2,47:texture2ddecoder.decode_etc2a8,
              50:lambda data,x,y:texture2ddecoder.decode_astc(data,x,y,6,6)}
    data = decode[record.m_TextureFormat](raw,w,h)
    Image.frombytes('RGBA',(w,h),data,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file].update(match='visual',texture=record.m_Name)
    opaque=min(data[3::4])==255
    options = {}
    if dict(props.m_Floats).get('_BlendDst')==10 and label.startswith('axe-'):
        assert dict(props.m_Floats)['_BlendSrc']==5
        options['normal']=True
    return dict(**options,file=file,opaque=opaque,repeat=record.m_TextureSettings.m_WrapU==0,
                uv=[main.m_Scale.x,main.m_Scale.y,main.m_Offset.x,main.m_Offset.y],
                tint=[tint.r,tint.g,tint.b,tint.a],gain=dict(props.m_Floats)['_TintColorMultiplier'])

def emitters(hero, index, lod, key, geometry, variant=''):
    name = '%s_attack_%02d%s_LOD%d'%(prefabs[hero][0],index,variant,lod)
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
        raw = renderers[owner].get_raw_data()
        # Each additional renderer material adds a serialized PPtr.
        slots = unpack_from('<i',raw,116)[0]
        assert slots in (1,2)
        offset = 180+12*(slots-1)
        mode = unpack_from('<i',raw,offset)[0]
        thrust = hero==153 and index==4
        if thrust:
            assert mode==1 and not p.looping and not p.ShapeModule.enabled
            label={'Particle System':'shadow-ray','Particle System (1)':'shadow-flare',
                   'Particle System_01':'shadow-trail'}[node]
        elif hero==153:
            assert mode==4 and initial.maxNumParticles==1 and not initial.size3D
            label={'daoguang_andi':'shadow-base','daoguang_glow':'shadow-glow',
                   'daoguang_liang (1)':'shadow-blade','daoguang (2)':'shadow-blade'}[node]
        elif hero==129:
            label={'daoguang_andi':'axe-shadow','daoguang_01_gl':'axe-edge',
                   'glow (1)':'axe-halo','daoguang_01_bule':'axe-blade'}[node]
            assert mode==4 and initial.maxNumParticles==1 and not initial.size3D
        elif hero==166:
            assert mode==4 and initial.maxNumParticles==1 and p.RotationModule.enabled
            label='arthur'
        elif hero==167:
            label = 'staff' if index<3 else 'rays' if node=='ray002' else 'thrust'
            if lod==4:label+='-low'
        else:
            label = 'hammer' if index<3 else {'pingmian_ring':'ring','quan':'shock'}[node]
            if lod==4 and index==2:label+='-low'
        burst, = p.EmissionModule.m_Bursts
        scaling = 0 if hero in (129,153) and not thrust else 2
        assert (burst.time,p.simulationSpeed,p.scalingMode,initial.startSize.minMaxState)==(0,1,scaling,0)
        if label=='shadow-flare':
            assert not p.SizeModule.enabled and not initial.startLifetime.minMaxState
            motion=dict(life=round(initial.startLifetime.scalar,4),width=[[0,initial.startSize.scalar]],
                        **gradient_keys(p))
        else:
            motion=particle_layer(p)
        layer = dict(name=label, delay=round(p.startDelay.scalar,5), count=int(burst.countCurve.scalar),
                     angle=initial.startRotation.scalar,**motion,**material(label,raw))
        # Ignore the staging location of the prefab root. Intermediate
        # transforms apply to the emitter origin even in Shape scaling mode.
        chain = []
        parent, = (n for n in nodes.values() if n['name']==node)
        while parent['name']!=name:
            chain.insert(0,{k:parent[k] for k in ('position','rotation','scale')})
            parent=nodes[parent['parent']]
        layer['chain']=chain
        if hero==129:
            # The halo asks for a burst of 30 with a one-particle cap.
            # Particle size curves multiply the same start size on all axes.
            layer.update(hierarchy=True,limit=initial.maxNumParticles)
            if p.SizeModule.separateAxes:
                layer.update(length=size_keys(p.SizeModule.y,initial.startSize.scalar),
                             depth=size_keys(p.SizeModule.z,initial.startSize.scalar))
        if mode==4:
            mesh = 'staff'+str(index) if hero==167 and index<3 else label
            if hero==153:
                layer['hierarchy']=True
                if label!='shadow-blade':mesh='shadow-plane'
            if label in ('axe-blade','axe-shadow'):mesh='axe-arc'
            link = asset(meshes[mesh],'Mesh','swings/'+mesh)
            assert pack('<q',link.path_id) in raw
            geometry[mesh],_ = effect_geometry(link.read(),vertex_alpha=mesh in ('rays','axe-edge','axe-arc','shadow-blade'))
            layer['mesh']=mesh
            if p.RotationModule.enabled:
                if p.RotationModule.curve.minMaxState:
                    layer['angularVelocity']=size_keys(p.RotationModule.curve,1)
                else:
                    layer['spin']=p.RotationModule.curve.scalar
        elif mode==1:
            assert label.startswith('thrust') or thrust
            layer['stretch']=-unpack_from('<f',raw,offset+20)[0]
            uv=p.UVModule
            if uv.enabled:
                assert uv.tilesX==1 and not uv.frameOverTime.minMaxState and not uv.startFrame.scalar
                layer.update(rows=uv.tilesY,row=int(uv.frameOverTime.scalar*uv.tilesY))
        else:
            assert mode==2 and not initial.startSpeed.scalar
            layer['randomAngle']=initial.startRotation.minMaxState==3
        if initial.startSpeed.scalar:
            assert thrust or p.ShapeModule.enabled and p.ShapeModule.angle==0
            layer['speed']=initial.startSpeed.scalar
        layers.append(layer)
    if hero==153:
        assert len(layers)==(3 if lod==3 else 1)
        return sorted(layers,key=lambda x:x['name'])
    if hero==129:
        assert len(layers)==(4 if lod==3 else 2)
        order=['axe-shadow','axe-blade','axe-edge','axe-halo']
        return sorted(layers,key=lambda x:order.index(x['name']))
    assert len(layers)==(2 if index==3 and (hero==117 or lod==3) else 1)
    return sorted(layers,key=lambda x:x['name'])

def sword_glint(geo):
    """Interpolate the brightest texels back onto the nine-triangle arc."""
    image = Image.open(out/'swing-arthur.png')
    bright = [(x,y) for x in range(image.width) for y in range(image.height)
              if min(image.getpixel((x,y))[:3])==255]
    assert len(bright)==3
    u,v = [(sum(axis)/len(axis)+.5)/128 for axis in zip(*bright)]
    v = 1-v
    uv,xyz = geo['uv'],geo['position']
    for i in range(0,len(geo['index']),3):
        triangle = geo['index'][i:i+3]
        (a,b),(c,d),(e,f) = [uv[2*j:2*j+2] for j in triangle]
        det = (d-f)*(a-e)+(e-c)*(b-f)
        p = ((d-f)*(u-e)+(e-c)*(v-f))/det
        q = ((f-b)*(u-e)+(a-e)*(v-f))/det
        weights = (p,q,1-p-q)
        if min(weights)>=0:
            return [round(sum(w*xyz[3*j+k] for w,j in zip(weights,triangle)),8) for k in range(3)]
    raise ValueError('Sword highlight falls outside the mesh')

def export_swings():
    for hero,(_,attacks) in prefabs.items():
        for lod in (3,4):
            geometry = {}
            # LanLingWang Atk3 binds attack_04 in the action, skipping 03.
            indices=(1,2,4) if hero==153 else range(1,len(attacks)+1)
            layers = [emitters(hero,i,lod,tiers[lod-3],geometry)
                      for i,tiers in zip(indices,attacks,strict=True)]
            data=dict(geometry=geometry,layers=layers)
            if hero==166:data['glint']=sword_glint(geometry['arthur'])
            if hero==129:
                for i,tiers in enumerate(extended_axes,1):
                    wide=emitters(hero,i,lod,tiers[lod-3],geometry,'_A')
                    for normal,extended in zip(layers[i-1],wide,strict=True):
                        # Share the geometry and material. Only send the fields
                        # changed by the longer swing in this quality tier.
                        assert normal.keys()==extended.keys()
                        assert extended['mesh']==normal['mesh'] and extended['file']==normal['file']
                        assert extended['chain'][0]['scale'][2]>normal['chain'][0]['scale'][2]
                        normal['extended']={k:v for k,v in extended.items() if normal[k]!=v}
            file = out/f'{hero}-swings-{lod}.json'
            file.write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
