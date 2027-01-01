"""Double and approach emitters from both mobile tiers of Furious Advance."""
from apk_fields import fields
from wukong_finish import finish_particles
from zlib import crc32
from export import Image, UnityPy, decode, rig, source, sources
from level_up import gradient_keys, size_keys
from bow_impacts import extent, particle_image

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
    ps=[o.read() for o in objects if o.type.name=='ParticleSystem']
    rs=[fields(o) for o in objects if o.type.name=='ParticleSystemRenderer']
    return ({names[p.m_GameObject.path_id]:p for p in ps},
            {names[r['m_GameObject']['m_PathID']]:r for r in rs},
            {n['name']:dict(n,parentName=nodes[n['parent']]['name'] if n['parent']!='0' else None)
             for n in nodes.values()})

def binding(name,out,check):
    mat,meta,key,file=bindings[name]
    prefix='wukong/vault/'+name
    material,=UnityPy.load(source(prefix+'/material',mat)).objects
    texture,=UnityPy.load(source(prefix+'/texture',meta)).objects
    props=material.read(check_read=False).m_SavedProperties
    assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==texture.path_id
    tint=dict(props.m_Colors)['_TintColor']
    assert all(getattr(tint,c)==.5 for c in 'rgba') and dict(props.m_Floats)['_TintColorMultiplier']==2
    record=texture.read(check_read=False)
    own=file.startswith('vault-')
    raw=source(file if own else prefix+'/stream',key)
    image=particle_image(record,raw)
    if own:sources[file].update(match='visual',texture=record.m_Name)
    if check:
        with Image.open(out/file) as saved:
            assert saved.size==image.size and saved.convert('RGBA').tobytes()==image.convert('RGBA').tobytes(),file
    elif own:image.save(out/file)
    return material.path_id,file

def layer(p):
    init=p.InitialModule
    assert not p.looping and p.simulationSpeed==1 and not p.EmissionModule.rateOverTime.scalar
    a,b=extent(init.startLifetime)
    data=dict(life=b,lifeRange=[a,b],size=extent(init.startSize),angle=extent(init.startRotation),
              delay=round(p.startDelay.scalar,5),**gradient_keys(p))
    if init.size3D:data['sizeY']=init.startSizeY.scalar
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

def vault_particles(out,check=False):
    materials={name:binding(name,out,check) for name in bindings}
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
            for name,p in ps.items():
                data=layer(p)
                ref,file=materials[name]
                renderer=rs[name]
                material,=renderer['m_Materials']
                assert material['m_PathID']==ref
                assert renderer['m_RenderMode']=={'smoke':0,'BAOQI':1,'Particle System':2,'daoguang':4}[name]
                if name=='daoguang':
                    assert renderer['m_RenderAlignment']==2
                    assert renderer['m_Mesh']['m_PathID']==-2776332087394481373
                data.update(file=file,offset=nodes[name]['position'],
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
                        assert not shape.randomDirectionAmount and not shape.sphericalDirectionAmount
                        data.update(box=[getattr(shape.m_Scale,c) for c in 'xyz'],
                                    speed=p.InitialModule.startSpeed.scalar,
                                    stretch=renderer['m_LengthScale'],velocity=renderer['m_VelocityScale'])
                layers[name]=data
        key={3:'1b1441aa294c1754',4:'5c40accc0e1847ba'}[lod]
        blob=source('wukong/double/execute-lod'+str(lod),key)
        ps,rs,nodes=components(blob)
        layers['execute']=finish_particles(out,ps,rs,nodes,check)
        layers['execute']['start']=activation('ci')
        tiers.append(layers)
    assert tiers[0]==tiers[1] and set(tiers[0])==set(bindings)|{'mount','execute'}
    return tiers[0]

if __name__=='__main__':
    from export import json, out
    layers=vault_particles(out,check=True)
    assert layers==json.loads((out/'wukong.json').read_bytes())['particles']
    manifest=json.loads((out/'sources.json').read_bytes())
    for key,value in sources.items():
        assert manifest[key]==value,key
    print(f'Furious Advance verified both mobile tiers, {len(bindings)+7} textures and {len(sources)} source records')
