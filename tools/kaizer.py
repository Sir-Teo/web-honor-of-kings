"""MoKai Blade Tempest and Invincible Warrior particle prefabs."""
from effect_mesh import effect_mesh,effect_geometry
from export import root,rig,out,json,texture,hero_material,hero_program,source,sources,Image,UnityPy,texture2ddecoder

from struct import pack,unpack_from
from scipy.spatial.transform import Rotation
from scipy.interpolate import CubicHermiteSpline
import numpy as np
from level_up import gradient_keys,size_keys


def sweep_spin(p,life):
    # Unity stores angular velocity in radians per second. Some tracks
    # stop before the particle dies and hold the last speed.
    curve=p.RotationModule.curve
    times=np.linspace(0,1,31)
    spin=np.full_like(times,p.InitialModule.startRotation.scalar)
    if not curve.minMaxState:
        spin+=times*life*curve.scalar
    else:
        keys=size_keys(curve,1)
        assert keys[0][0]==0 and curve.maxCurve.m_PostInfinity==2
        for (t,a,_,left),(end,b,right,_) in zip(keys,keys[1:]):
            speed=CubicHermiteSpline([t,end],[a,b],[left,right])
            spin+=speed.antiderivative()(np.clip(times,t,end))*life
        spin+=np.maximum(0,times-keys[-1][0])*keys[-1][1]*life
    return spin.round(6).tolist()


def sword_motion():
    def data(path,key):
        # Several of the skill and attack prefabs share a material or mesh.
        name='kaizer/'+path
        if name in sources:
            assert sources[name]['key']==key
        return source(name,key)
    def read(path,key,kind):
        return next(o for o in UnityPy.load(data(path,key)).objects if o.type.name==kind)
    meshes={name:read(name+'/Mesh',key,'Mesh') for name,key in [
        ('cut','cd7463b2bf98c29e'),('armored','ef2485255d39eb86'),
        ('arc','200f1210b2799001'),('finisher','916c740523efbd9b')]}
    materials={}
    for name,role,mat,tex in [
        ('cut','cut','ae7d3f627c2fd9a5','aa300547b8076aec'),
        ('return','cut','e8ab9116ba8a1496','22c01e0070344a0e'),
        ('armored','armored','670e2d04d5967780','2392b03d914689a1'),
        ('outer','arc','4be9bd6df91b777b','fe7bf6c32c3af78e'),
        ('inner','arc','e1820ba593dcbc7a','ebd63471d9d6d2dc'),
        ('finisher','finisher','e608cf06b4984801','ff3ed5ac4df5c68f')]:
        material=read(name+'/Material',mat,'Material')
        texture=read(name+'/Texture2D',tex,'Texture2D')
        assert pack('<q',texture.path_id) in material.get_raw_data()
        props=material.read(check_read=False).m_SavedProperties
        tint=dict(props.m_Colors)['_TintColor']
        gain=dict(props.m_Floats)['_TintColorMultiplier']
        materials[material.path_id]=(role,meshes[role].path_id,[v*gain for v in (tint.r,tint.g,tint.b,tint.a)])
    attacks=[]
    for index,key in enumerate(['0da5cf1e7f4762ec','4d312152bf4616d7','cefb0f231cca73db','679b676ad5a751d7',
                                'c043ac7a92354719','f7e1537445c5efe6','dd0c85f46f38ff9c','08de26fd1adcba7e'],1):
        label={1:'cut/prefab',5:'armored/prefab'}.get(index,'swing/'+str(index))
        prefab=data(label,key)
        nodes,_=rig(prefab)
        assert any(n['name']==f'Mokai_attack_{index:02}_LOD3' for n in nodes.values())
        objects=list(UnityPy.load(prefab).objects)
        def parts(kind):
            return {unpack_from('<q',o.get_raw_data(),4)[0]:o for o in objects if o.type.name==kind}
        transforms=parts('Transform')
        renderers=parts('ParticleSystemRenderer')
        layers=[]
        for owner,obj in sorted(parts('ParticleSystem').items()):
            # The last attack has two different objects named Particle System.
            renderer=renderers[owner].get_raw_data()
            (role,mesh,tint),=[info for mid,info in materials.items() if pack('<q',mid) in renderer]
            assert pack('<q',mesh) in renderer
            p=obj.read()
            a=p.InitialModule
            burst,=p.EmissionModule.m_Bursts
            assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.looping,p.scalingMode)==(0,1,1,False,2)
            assert not any(c.minMaxState for c in [a.startRotation,a.startLifetime,a.startSize,a.startSpeed,p.startDelay])
            assert not (a.size3D or a.rotation3D or p.ShapeModule.enabled or p.VelocityModule.enabled)
            assert p.RotationModule.enabled and not p.RotationModule.separateAxes and not p.SizeModule.separateAxes
            life=round(a.startLifetime.scalar,5)
            width=size_keys(p.SizeModule.curve,a.startSize.scalar) if p.SizeModule.enabled else [[0,a.startSize.scalar]]
            node=nodes[str(transforms[owner].path_id)]
            xyz=np.zeros(3)
            rot=Rotation.identity()
            while True:
                r=Rotation.from_quat(node['rotation'])
                xyz=r.apply(xyz*node['scale'])+node['position']
                rot=r*rot
                if node['parent']=='0':break
                node=nodes[node['parent']]
            layers.append(dict(role=role,position=xyz.round(6).tolist(),rotation=rot.as_quat().round(6).tolist(),
                delay=round(p.startDelay.scalar,5),speed=round(a.startSpeed.scalar,5),life=life,
                width=width,spin=sweep_spin(p,life),tint=tint,**gradient_keys(p)))
        assert len(layers)==(2 if index==1 else 3)
        attacks.append(sorted(layers,key=lambda v:(v['delay'],v['role'])))
    return attacks,effect_geometry(meshes['finisher'].read(),vertex_alpha=True)[0]


def export_armor():
    shader,program=hero_program('193-suit/shader','118a5c20e3e1630c')
    props,links=hero_material(193,'193-suit/material','ebb436aed90e7460',shader)
    assert links==1
    for fragment in (b'_Time.xx * vec2(_Scroll2X, _Scroll2Y)',b'texture(_DissolveTex,',
                     b'.y * 0.899999976 + 0.0500000007',b'_HeroDissolve * 1.33000004',
                     b'(-_EdgeWidth)',b'(-u_xlat16_4.z) + 1.0',b'* _EdgeColor.xyz',b'{discard;}'):
        assert fragment in program
    tex,=UnityPy.load(source('193-suit/_DissolveTex','5c739f6f0e967700')).objects
    binding=dict(props.m_TexEnvs)['_DissolveTex']
    assert binding.m_Texture.m_PathID==tex.path_id
    info=tex.read()
    assert info.m_Name=='Hero_Dissolve_Mask'
    assert (info.m_Width,info.m_Height,info.m_TextureFormat,info.m_MipCount)==(128,128,47,1)
    sampling=info.m_TextureSettings
    assert (sampling.m_FilterMode,sampling.m_WrapU,sampling.m_WrapV,info.m_ColorSpace)==(1,0,0,1)
    # Detached resS. Use a provisional tiling noise stream with full green range.
    file='193-mask.png'
    data=source(file,'48bda6b01ad6184c')
    assert len(data)==info.m_StreamData.size==16384
    pixels=texture2ddecoder.decode_etc2a8(data,128,128)
    image=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    assert image.getchannel('G').getextrema()==(0,255)
    image.convert('RGB').save(out/file)
    sources[file].update(texture=info.m_Name,match='provisional noise substitute')
    floats=dict(props.m_Floats)
    c=dict(props.m_Colors)['_EdgeColor']
    settings=dict(edge=[c.r,c.g,c.b],width=floats['_EdgeWidth'],
                  scroll=[floats['_Scroll2X'],floats['_Scroll2Y']])
    (out/'193-suit.js').write_text('export const suit='+json.dumps(settings,separators=(',',':'))+'\n')

def warrior_motion():
    """Read the two non-looping Animator clips, including mesh activation and UV tracks."""
    from zlib import crc32
    from export import decode
    def load(role,key):
        data=source('kaizer/warrior/'+role,key)
        obj,=UnityPy.load(data).objects
        return obj,data
    def linked(data,obj):
        assert pack('<q',obj.path_id) in data
    def clip(label,prefab,controller,key,count):
        data=source('kaizer/warrior/'+label+'/prefab',prefab)
        anim,raw=load(label+'/controller',controller)
        motion,track=load(label+'/motion',key)
        linked(data,anim)
        linked(raw,motion)
        state,=anim.read().m_Controller.m_StateMachineArray[0].data.m_StateConstantArray
        assert not state.data.m_Loop and state.data.m_Speed==1
        result=decode(track,{},ui=True)
        assert result['rate']==30 and len(result['rows'])==count
        columns={}
        offset=0
        for (path,attr),kind in result['tracks']:
            assert kind in ('scale','scalar')
            columns[path,attr]=offset
            offset+=3 if kind=='scale' else 1
        nodes,_=rig(data)
        objects=list(UnityPy.load(data).objects)
        def components(kind):
            return {unpack_from('<q',o.get_raw_data(),4)[0]:o for o in objects if o.type.name==kind}
        transforms=components('Transform')
        def layer(name,role,mesh,mat,textures,activation):
            path=crc32(name.encode())
            owner,=[i for i,obj in transforms.items() if nodes[str(obj.path_id)]['name']==name]
            node=nodes[str(transforms[owner].path_id)]
            parent=nodes[node['parent']]
            assert parent['name']=='aim' and not any(parent['position'])
            obj,_=load(role+'/mesh',mesh)
            linked(components('MeshFilter')[owner].get_raw_data(),obj)
            material,_=load(role+'/material',mat)
            linked(components('MeshRenderer')[owner].get_raw_data(),material)
            props=material.read(check_read=False).m_SavedProperties
            params=dict(props.m_Floats)
            tex=dict(props.m_TexEnvs)
            def texture(index,key):
                prop='_MainTex'+index
                base=tex[prop]
                record,_=load(role+'/'+prop,key)
                assert record.path_id==base.m_Texture.path_id
                prefix='_Scroll'+('2' if index=='2' else '')
                return [base.m_Scale.x,base.m_Scale.y,base.m_Offset.x,base.m_Offset.y,
                        params[prefix+'X'],params[prefix+'Y']]
            uv,mask=[texture(str(i),k) for i,k in enumerate(textures,1)]
            switch=columns[path,crc32(activation)]
            def vector(key,start):
                return [columns.get((path,(crc32(key)&0xfffffff)|(n<<28))) for n in range(start,start+4)]
            color=vector(b'_Color',4)
            coords=vector(b'_MainTex1_ST',0)+vector(b'_MainTex2_ST',0)
            scale=columns.get((path,3))
            frames=[]
            for row in result['rows']:
                if not row[switch]:
                    frames.append(None)
                    continue
                size=row[scale:scale+3] if scale is not None else node['scale']
                values=[*size,*[row[i] for i in color]]
                values.extend(row[i] if i is not None else v for i,v in zip(coords,uv[:4]+mask[:4]))
                frames.append([round(n,6) for n in values])
            root=Rotation.from_quat(parent['rotation'])
            rotation=root*Rotation.from_quat(node['rotation'])
            return dict(frames=frames,position=root.apply(node['position']).round(6).tolist(),
                        rotation=rotation.as_quat().round(6).tolist(),
                        gain=params['_MMultiplier'],scroll=uv[4:]+mask[4:])
        return layer,components
    cast,components=clip('cast','69c97f681b541bd0','ebf48114d9219a1b','673dbc0bd55919da',46)
    suit,_=clip('suit','ffef4bed4d822e9f','0a0d5b02184f5387','1ce54101ce841644',16)
    coil=cast('01','coil','ee3e99033cb27ea1','33f183db01847dab',
              ('c29653a0908f3570','cde1c6513f8c027c'),b'm_Enabled')
    rise=cast('kuosanbo','rise','39f1bd804b2fedc1','d858523a4aaeffb5',
              ('50f406cdc28b9885','6ae4524b78067221'),b'm_Enabled')
    aura=suit('02','aura','0924c840fbb6f0ef','9c97ed6ece9241a3',
              ('f3b6f4f6c1f3308f','a671a69234ef2673'),b'm_IsActive')
    mesh,_=load('wind/mesh','aea431397c1c7f6e')
    owner,=[i for i,o in components('ParticleSystemRenderer').items() if pack('<q',mesh.path_id) in o.get_raw_data()]
    emitter=components('ParticleSystem')[owner].read()
    init=emitter.InitialModule
    assert not emitter.looping and emitter.simulationSpeed==1 and init.maxNumParticles==1
    assert emitter.startDelay.scalar==1 and init.startLifetime.scalar==.5 and not init.startSpeed.scalar
    assert not emitter.EmissionModule.rateOverTime.scalar and emitter.EmissionModule.m_Bursts[0].time==0
    assert emitter.RotationModule.enabled and emitter.SizeModule.enabled
    nodes,_=rig(source('kaizer/warrior/cast/prefab','69c97f681b541bd0'))
    node=nodes[str(components('Transform')[owner].path_id)]
    parent=nodes[node['parent']]
    assert node['name']=='xuanzhuan' and parent['name']=='beijing'
    root=Rotation.from_quat(parent['rotation'])
    origin=root.apply(node['position'])+parent['position']
    rotation=root*Rotation.from_quat(node['rotation'])
    velocity=emitter.VelocityModule
    assert velocity.enabled and not velocity.inWorldSpace
    assert not any(v.minMaxState for v in (velocity.x,velocity.y,velocity.z))
    speed=rotation.apply([velocity.x.scalar,velocity.y.scalar,velocity.z.scalar])
    # Use a fixed start within the emitter's random range so rewinding is deterministic.
    assert init.startRotation.minMaxState==3 and init.startRotation.minScalar==0
    wind=dict(delay=emitter.startDelay.scalar,life=init.startLifetime.scalar,angle=0,
              position=origin.round(6).tolist(),rotation=rotation.as_quat().round(6).tolist(),
              velocity=speed.round(6).tolist(),
              spin=size_keys(emitter.RotationModule.curve,1),width=size_keys(emitter.SizeModule.curve,init.startSize.scalar),
              **gradient_keys(emitter))
    return dict(rate=30,coil=coil,rise=rise,aura=aura,wind=wind)



def warrior_low():
    """The Low prefabs drive all three rings with single-particle bursts."""
    from math import isfinite
    records={}
    def get(key):
        if key not in records:
            obj,=UnityPy.load((root/key).read_bytes()).objects
            records[key]=obj
        return records[key]
    for role,prefab,mesh,mat in [
        ('coil','5b0883bb293c115a','ee3e99033cb27ea1','efdf57655da4698f'),
        ('rise','5b0883bb293c115a','39f1bd804b2fedc1','d858523a4aaeffb5'),
        ('aura','49396fd5bb61e117','0924c840fbb6f0ef','9c97ed6ece9241a3')]:
        prefix='kaizer/warrior/low/'+role
        data=source(prefix+'/prefab',prefab)
        source(prefix+'/material',mat)
        source(prefix+'/mesh',mesh)
        objects=list(UnityPy.load(data).objects)
        def owner(obj):return unpack_from('<q',obj.get_raw_data(),4)[0]
        renderer,=[o for o in objects if o.type.name=='ParticleSystemRenderer'
                   and pack('<q',get(mesh).path_id) in o.get_raw_data()]
        assert pack('<q',get(mat).path_id) in renderer.get_raw_data()
        p,=[o.read() for o in objects if o.type.name=='ParticleSystem' and owner(o)==owner(renderer)]
        nodes,_=rig(data)
        node,=[nodes[str(o.path_id)] for o in objects if o.type.name=='Transform' and owner(o)==owner(renderer)]
        parent=nodes[node['parent']]
        root_rotation=Rotation.from_quat(parent['rotation'])
        position=root_rotation.apply(node['position'])+parent['position']
        rotation=root_rotation*Rotation.from_quat(node['rotation'])
        init=p.InitialModule
        assert init.maxNumParticles==1 and not p.looping and not init.startSpeed.scalar
        assert not init.startRotation.scalar and not init.startLifetime.minMaxState and not init.startSize.minMaxState
        assert p.EmissionModule.m_Bursts[0].time==0 and not p.EmissionModule.rateOverTime.scalar
        if role=='aura':
            # Select the bright endpoint of the random start gradient on every replay.
            assert init.startColor.minMaxState==2
            init.startColor.minMaxState=0
        props=get(mat).read(check_read=False).m_SavedProperties
        tint=dict(props.m_Colors)['_Color']
        params=dict(props.m_Floats)
        coords=[]
        for i,(name,ref) in enumerate(props.m_TexEnvs,1):
            assert name=='_MainTex'+str(i)
            path=sources['kaizer/warrior/'+role+'/'+name]['key']
            assert ref.m_Texture.path_id==get(path).path_id
            coords.extend([ref.m_Scale.x,ref.m_Scale.y,ref.m_Offset.x,ref.m_Offset.y])
        width=size_keys(p.SizeModule.curve,init.startSize.scalar) if p.SizeModule.enabled else [[0,init.startSize.scalar]]
        layer=dict(delay=round(p.startDelay.scalar,5),life=round(init.startLifetime.scalar,5),width=width,
                   position=position.round(6).tolist(),rotation=rotation.as_quat().round(6).tolist(),
                   uv=coords,scroll=[params['_Scroll'+s] for s in ('X','Y','2X','2Y')],
                   tint=[tint.r,tint.g,tint.b],gain=params['_MMultiplier'],**gradient_keys(p))
        if p.RotationModule.enabled:
            keys=size_keys(p.RotationModule.curve,1)
            layer.update(angle=0,spin=[[v if isfinite(v) else None for v in k] for k in keys])
        yield role,layer



def export_kaizer():
    export_armor()
    parts={}
    for name,prefab,mesh,material,tex in [
        ('cut','0da5cf1e7f4762ec','cd7463b2bf98c29e','ae7d3f627c2fd9a5','aa300547b8076aec'),
        ('armored','c043ac7a92354719','ef2485255d39eb86','670e2d04d5967780','2392b03d914689a1'),
        ('slash','fbd0a55ec97bcd41','6bb0233759a0f5fd','7482683226e9ae14','326f7ae26040f7ba'),
        ('arc','5127ba2aa3e5f652','200f1210b2799001','9148246fe354418c','053d82a9f7db956f'),
        ('coil','69c97f681b541bd0','ee3e99033cb27ea1','33f183db01847dab','c29653a0908f3570'),
        ('wind','69c97f681b541bd0','aea431397c1c7f6e','3462fd76264b0124','3bad7e38897fc3bf'),
        ('rise','69c97f681b541bd0','39f1bd804b2fedc1','d858523a4aaeffb5','50f406cdc28b9885'),
        ('pulse','ffef4bed4d822e9f','0924c840fbb6f0ef','12cff1780091b036','b570644dc7d29b01')
    ]:
        parts[name]=effect_mesh('kaizer/'+name,prefab,mesh,material,tex,
                                vertex_alpha=name in ('coil','rise','wind','pulse'))
    parts['warrior']=warrior_motion()
    parts['warrior']['low']=dict(warrior_low())
    parts['swings'],parts['finisher']=sword_motion()
    (out/'kaizer.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    texture('kaizer-arc.png','80fb3a53522eaa03',128,128)
    texture('kaizer-trail.png','ef21178c5dcb40e4',128,128)
    texture('kaizer-burst.png','f698efb6a483f41b',128,128)
