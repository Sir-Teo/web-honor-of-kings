"""Five emitters on the execution double of Furious Advance, EN 12.1.1.10."""
from math import isfinite
from zlib import crc32
from bow_impacts import extent, particle_image
from effect_mesh import effect_geometry
from export import Image, UnityPy, source, sources, shader_program
from level_up import gradient_keys, size_keys

# Material and mesh links are serialized PPtrs. The detached .resS streams
# are visual matches from sheets of the corresponding format and size.
materials = {
    'ci': '4951cb367b7d9966', 'trail1': '5ba7b8f6a953790c', 'lizi1': '4a3a2d2e18f285c0',
    'wind_03': '8a39f28cd85902d1', 'xianxian03': '236de65b113b67f4'
}
meshes = {'wind_03': '36849d22246714f0', 'xianxian03': 'd32731716100b522'}
textures = {
    'ci': ('glow','4e1aeea65cbbd435','1646e364049176b8'),
    'trail1': ('trail','c1a21c34b3630276','020c4d1490e6fa11'),
    'lizi1': ('spark','43ed34d9f1889a80','0193e97f33645a0b'),
    'wind_03': ('wind','4bc0a909b9be314c','f3d2dee5c196f93b'),
    'noise': ('noise','39fd697bcb6dd6be','c94b6e4cfb9a18a4'),
    'xianxian03': ('ray','5d2b43c3afcc8264','07fe6a77f52bf4f4'),
    'line': ('line','d9d181422b15e6db','1b0b1b90e96b896e')
}

def record(label,key):
    obj, = UnityPy.load(source('wukong/finish/'+label,key)).objects
    return obj

def texture(out,name,slot,check):
    label,meta,stream = textures[name]
    obj = record(label+'/texture',meta)
    assert slot.m_Texture.path_id == obj.path_id
    tex = obj.read(check_read=False)
    file = 'vault-finish-'+label+'.png'
    data = source(file,stream)
    sources[file].update(match='visual',texture=tex.m_Name)
    if tex.m_TextureFormat == 3:
        assert len(data) == tex.m_StreamData.size == 3*tex.m_Width*tex.m_Height
        image = Image.frombytes('RGB',(tex.m_Width,tex.m_Height),data).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    else:
        image = particle_image(tex,data)
    if check:
        with Image.open(out/file) as saved:
            assert saved.size == image.size and saved.convert('RGBA').tobytes() == image.convert('RGBA').tobytes(),file
    else:
        image.save(out/file)
    settings = tex.m_TextureSettings
    assert settings.m_WrapU == settings.m_WrapV
    return dict(file=file,repeat=[slot.m_Scale.x,slot.m_Scale.y],offset=[slot.m_Offset.x,slot.m_Offset.y],
                wrap=settings.m_WrapU==0)

def material(out,name,renderer,check):
    obj = record(name+'/material',materials[name])
    ref, = renderer['m_Materials']
    assert ref['m_PathID'] == obj.path_id
    mat = obj.read(check_read=False)
    props = mat.m_SavedProperties
    colors,floats,maps = map(dict,(props.m_Colors,props.m_Floats,props.m_TexEnvs))
    ray = name=='xianxian03'
    tint = colors['_Color' if ray else '_TintColor']
    result = dict(tint=[tint.r,tint.g,tint.b,tint.a],
                  gain=floats['_MMultiplier' if ray else '_TintColorMultiplier'],
                  map=texture(out,name,maps['_MainTex1' if ray else '_MainTex'],check),
                  depthTest=floats['_ZTest' if ray else '_ZTestMode']!=8)
    if ray:
        assert floats['_DestBlend']==10 and colors['_UVXX'].r==0
        result.update(mask=texture(out,'line',maps['_MainTex2'],check),
                      scroll=[floats['_ScrollX']/20,floats['_Scroll2X']/20])
    if name=='wind_03':
        shader,code = shader_program(source('wukong/finish/dissolve','e21c2623f0e6c91e'))
        assert mat.m_Shader.path_id==shader and b'_PlifeDissolve==1' in code
        assert floats['_PlifeDissolve']==1 and floats['_BlendDst']==10
        result.update(mask=texture(out,'noise',maps['_DissolveTex'],check),
                      threshold=floats['_dissolveThreshold'],range=floats['_dissolveThresholdRange'],
                      fade=floats['_dissolveAlpha'])
    if name in meshes:
        mesh = record(name+'/mesh',meshes[name])
        assert mesh.path_id==renderer['m_Mesh']['m_PathID'] and renderer['m_RenderAlignment']==2
        result['mesh'],_ = effect_geometry(mesh.read(),vertex_alpha=True)
    return result

def keys(curve):
    return [[x if isfinite(x) else None for x in k] for k in size_keys(curve,1)]

def finish_particles(out,systems,renderers,nodes,check):
    assert systems.keys()==renderers.keys()==materials.keys()
    layers={}
    for name,p in systems.items():
        r,node=renderers[name],nodes[name]
        assert node['parentName']==('Ani' if name=='ci' else 'ci')
        assert p.playOnAwake and not p.looping and not p.EmissionModule.rateOverTime.scalar
        burst,=p.EmissionModule.m_Bursts
        assert burst.time==0 and burst.cycleCount==1 and burst.probability==1
        assert r['m_RenderMode']==(4 if name in meshes else 1)
        init,size,shape,limit=p.InitialModule,p.SizeModule,p.ShapeModule,p.ClampVelocityModule
        assert init.size3D and size.enabled and p.scalingMode==0
        data=material(out,name,r,check)
        data.update(position=node['position'],rotation=node['rotation'],scale=node['scale'],
                    delay=p.startDelay.scalar,rate=p.simulationSpeed,count=int(burst.countCurve.scalar),
                    life=init.startLifetime.scalar,lifeRange=extent(init.startLifetime),speed=extent(init.startSpeed),
                    size=[extent(c) for c in (init.startSize,init.startSizeY,init.startSizeZ)],
                    width=keys(size.curve),**gradient_keys(p))
        if size.separateAxes:
            data.update(length=keys(size.y),depth=keys(size.z))
        if name not in meshes:
            assert shape.enabled and shape.type==4
            data.update(stretch=r['m_LengthScale'],pivot=r['m_Pivot']['y'],
                        radius=shape.radius.value,cone=shape.angle,thickness=shape.radiusThickness)
        if limit.enabled:
            data.update(limit=extent(limit.magnitude),drag=limit.drag.scalar,dampen=limit.dampen)
        if name=='wind_03':
            data.update(angle=0,rotationRange=extent(init.startRotation),spin=keys(p.RotationModule.curve))
        if name=='xianxian03':
            data['roll']=p.RotationModule.x.scalar
        layers[name]=data
    return layers
