"""Double and approach emitters from both mobile tiers of Furious Advance."""
from struct import pack, unpack_from
from zlib import crc32
from export import Image, UnityPy, decode, rig, source, sources, texture2ddecoder
from level_up import gradient_keys, size_keys
from bow_impacts import extent

# Material, texture record, detached stream, browser file. Two already
# ship with the staff swings and Hou Yi hit effects. Reuse those files.
bindings={
    'smoke':('f59a3da087621daf','f5a9fa068775f6c5','5a12407648eea3ff','vault-smoke.png'),
    'daoguang':('0ae3751a1862ea73','12526d0200086dfd','e62a63f33494f835','swing-staff-low.png'),
    'BAOQI':('c0df5b8752b1f53b','7e78a46cecf08295','242ceefeb6d73217','vault-dust.png'),
    'Particle System':('2e6308553c01d062','258a2bee570f745d','18f5a002cab524d5','bow-hit-flash.png')
}

def components(blob):
    nodes,_=rig(blob)
    objects=list(UnityPy.load(blob).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    def group(kind):
        return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==kind}
    return group('ParticleSystem'),group('ParticleSystemRenderer'),{n['name']:n for n in nodes.values()}

def binding(name,renderer,out):
    mat,meta,key,file=bindings[name]
    prefix='wukong/vault/'+name
    material,=UnityPy.load(source(prefix+'/material',mat)).objects
    texture,=UnityPy.load(source(prefix+'/texture',meta)).objects
    props=material.read(check_read=False).m_SavedProperties
    assert pack('<q',material.path_id) in renderer.get_raw_data()
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==texture.path_id
    tint=dict(props.m_Colors)['_TintColor']
    assert all(getattr(tint,c)==.5 for c in 'rgba') and dict(props.m_Floats)['_TintColorMultiplier']==2
    if file.startswith('vault-'):
        record=texture.read(check_read=False)
        data=source(file,key)
        w,h=record.m_Width,record.m_Height
        assert record.m_TextureFormat==47 and len(data)==record.m_StreamData.size==w*h
        raw=texture2ddecoder.decode_etc2a8(data,w,h)
        Image.frombytes('RGBA',(w,h),raw,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
        sources[file].update(match='visual',texture=record.m_Name)
    else:
        assert len(source(prefix+'/stream',key))==texture.read(check_read=False).m_StreamData.size
    return file

def layer(p):
    init=p.InitialModule
    assert not p.looping and p.simulationSpeed==1 and not p.EmissionModule.rateOverTime.scalar
    a,b=extent(init.startLifetime)
    data=dict(life=b,lifeRange=[a,b],size=extent(init.startSize),angle=extent(init.startRotation),
              delay=round(p.startDelay.scalar,5),**gradient_keys(p))
    if p.EmissionModule.m_Bursts:
        burst,=p.EmissionModule.m_Bursts
        assert burst.time==0 and burst.cycleCount==1 and burst.probability==1
        data['count']=int(burst.countCurve.scalar)
    if p.SizeModule.enabled:data['width']=size_keys(p.SizeModule.curve,1)
    else:data['width']=[[0,1]]
    if p.RotationModule.enabled:
        data['angle']=init.startRotation.scalar
        data['spin']=size_keys(p.RotationModule.curve,1)
    return data

def vault_particles(out):
    values={}
    clip=decode(source('wukong/double/curves','944d0c7586c32653'),{},ui=True,materials=values)
    def activation(path):
        return values[crc32(path.encode()),crc32(b'm_IsActive')].index(1)/clip['rate']
    tiers=[]
    for lod,smoke,attack in [(3,'db9c7d00e90af29f','a79818fd1558dd54'),
                             (4,'e62ad675f407f2ed','710c4e830370035e')]:
        layers={}
        for label,key in [('trail',smoke),('strike',attack)]:
            ps,rs,nodes=components(source('wukong/vault/'+label+str(lod),key))
            if label=='strike':
                layers['mount']=nodes['Ani']['rotation']
            for name,record in ps.items():
                p=record.read()
                data=layer(p)
                data.update(file=binding(name,rs[name],out),offset=nodes[name]['position'],
                            rotation=nodes[name]['rotation'])
                if name=='smoke':
                    uv=p.UVModule
                    assert uv.enabled and (uv.tilesX,uv.tilesY,uv.cycles,uv.timeMode)==(2,2,1,0)
                    assert not p.ShapeModule.enabled and not p.InitialModule.startSpeed.scalar
                    data.update(tiles=[uv.tilesX,uv.tilesY],frames=size_keys(uv.frameOverTime,1),
                                distance=p.EmissionModule.rateOverDistance.scalar,span=p.lengthInSec)
                else:
                    data['delay']+=activation('daoguang')
                    if name=='BAOQI':
                        shape=p.ShapeModule
                        assert shape.enabled and shape.type==5
                        data.update(box=[getattr(shape.m_Scale,c) for c in 'xyz'])
                layers[name]=data
        tiers.append(layers)
    assert tiers[0]==tiers[1] and set(tiers[0])==set(bindings)|{'mount'}
    return tiers[0]
