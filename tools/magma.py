"""Lian Po Spell02, APK 12.1.1.10. Keep only curves bound by each LOD."""
from struct import pack, unpack_from
from zlib import crc32
from math import sin, cos, pi, radians, sqrt, ceil
from random import Random
from scipy.spatial.transform import Rotation
from export import source, sources, out, UnityPy, decode, rig, Image
from effect_mesh import effect_geometry
from level_up import particle_layer, gradient_keys, size_keys

def stone_burst(p,node):
    """Sample the cone once so the four particles survive a seek or a camera cut."""
    init,shape,limit=p.InitialModule,p.ShapeModule,p.ClampVelocityModule
    assert p.UVModule.tilesX==p.UVModule.tilesY==2 and p.UVModule.frameOverTime.minMaxState==3
    assert shape.type==4 and limit.enabled and not limit.separateAxis and not limit.drag.scalar
    burst,=p.EmissionModule.m_Bursts
    count=min(int(burst.countCurve.scalar),init.maxNumParticles)
    assert burst.time==0 and count==4 and not p.looping
    rot=Rotation.from_quat(node['rotation'])
    rng=Random(10502)
    def pick(curve):
        assert curve.minMaxState==3
        return rng.uniform(curve.minScalar,curve.scalar)
    stones=[]
    for i in range(count):
        theta=(i+rng.random())*2*pi/count
        radius=sqrt(rng.random())
        angle=radians(shape.angle)*radius
        x,y=cos(theta),sin(theta)
        pos=rot.apply([x,y,0])*radius*shape.radius.value
        vel=rot.apply([x*sin(angle),y*sin(angle),cos(angle)])*pick(init.startSpeed)
        life=pick(init.startLifetime)
        start,spin=pick(init.startRotation),pick(p.RotationModule.curve)
        frames=[]
        rate=30
        for j in range(ceil(life*rate)+1):
            frames.append([round(float(v),5) for v in [*pos,start+spin*j/rate]])
            pos+=vel/rate
            vel[1]-=9.81*init.gravityModifier.scalar/rate
            speed=sqrt(vel@vel)
            if speed>limit.magnitude.scalar:
                vel*=1-limit.dampen*(1-limit.magnitude.scalar/speed)
        stones.append(dict(rate=rate,frames=frames,life=round(life,5),width=size_keys(p.SizeModule.curve,
            pick(init.startSize)),**gradient_keys(p)))
    return dict(delay=round(p.startDelay.scalar,5),stones=stones)

def magma_layers(parts):
    def load(label,key):
        return list(UnityPy.load(source('lian-po/'+label,key)).objects)
    def linked(label,key,kind,parent):
        obj,=[o for o in load(label,key) if o.type.name==kind]
        assert pack('<q',obj.path_id) in parent.get_raw_data()
        return obj

    result={}
    for stage,prefab,controller,clip,layers in [
        ('charge','ac87cf177e466fdb','9421716c86ebcf2f','bad2d96de851425d',[
            ('rim','dianzan_quan_02','df4705b52d9ca1be','2051a0ebf2d8dcea','79c2a9f08b5fc621','15e89a34a711e381'),
            ('magma','dianzan_quan_03','4412b6bbd6593b35','10f3d9ec4278c911','a7ab1eb2952db0da','15f81e72a7b0d6e8'),
            ('ground','dilie03','5ca8101bcef4d690','37c4181d05e62b2b','240cff98f63ed2d7','d7d815dce56bcd18'),
            ('orbit','Particle System','3a6d0629a8348834','66c9cb9ef4abd545','e90f80ea1be569be',None),
            ('light','glow1',None,'ad00e56b5f7c3d2e','f2de855b20898ade',None),
            ('halo','glow1_1',None,'ad00e56b5f7c3d2e','f2de855b20898ade',None)]),
        ('low','8d9a81ca7f5b1399','9421716c86ebcf2f','bad2d96de851425d',[
            ('magma','dianzan_quan_03','4412b6bbd6593b35','10f3d9ec4278c911','a7ab1eb2952db0da','15f81e72a7b0d6e8'),
            ('light','glow1',None,'ad00e56b5f7c3d2e','f2de855b20898ade',None)]),
        ('impact','4d162a46ffca0d0d','cf4ac9257d63a0a0','94f564868665f7af',[
            ('pull','dianzan_quan_01','49ff60cb7b3d9943','b5aea7bd479fdabe','c8f70ee39a4b795a',None),
            ('flash','baodian',None,'8986f3323b75731c','e637abaa747179e5',None)]),
        ('burst','370020348516c2f5',None,None,[
            ('burst','Particle System','49ff60cb7b3d9943','64afb54376ec0aa8','c8f70ee39a4b795a',None),
            ('flash','baodian',None,'8986f3323b75731c','e637abaa747179e5',None)])]:
        prefix='magma/'+stage+'/'
        raw=source('lian-po/'+prefix+'prefab',prefab)
        nodes={n['name']:n for n in rig(raw)[0].values()}
        objects=list(UnityPy.load(raw).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        def component(kind,name):
            obj,=[o for o in objects if o.type.name==kind and names[unpack_from('<q',o.get_raw_data(),4)[0]]==name]
            return obj
        if stage=='charge':
            renderer=component('ParticleSystemRenderer','shitou')
            mat=linked(prefix+'stones/material','83479644f150dbcb','Material',renderer)
            linked(prefix+'stones/texture','df234c5b2d930ca9','Texture2D',mat)
            result['debris']=stone_burst(component('ParticleSystem','shitou').read(),nodes['shitou'])
        if controller:
            ctrl=linked(prefix+'controller',controller,'AnimatorController',component('Animator','zeze_van_01'))
            motion=linked(prefix+'clip',clip,'AnimationClip',ctrl)
            anim=decode(bytes(144)+motion.get_raw_data(),{},ui=True)
            assert anim['rate']==60 and len(anim['rows'])==92
            channels={}
            col=0
            for (path,prop),kind in anim['tracks']:
                channels[path,prop]=col
                col+={'scalar':1,'euler':3}[kind]
            anchor=nodes['zeze_van_01']
            scale=anchor['scale'][0]
            lift=anchor['position'][1]
        for key,name,mesh,material,tex,mask in layers:
            animated=name.startswith('dianzan')
            renderer=component('MeshRenderer' if animated else 'ParticleSystemRenderer',name)
            label={'pull':'pull','magma':'magma'}.get(key,'magma/'+key)
            mat=linked(label+'/Material',material,'Material',renderer)
            props=mat.read().m_SavedProperties
            textures=dict(props.m_TexEnvs)
            for prop,stream in [('_MainTex',tex),('_ColorMaskTex',mask)]:
                if not stream:continue
                meta=linked(label+'/'+prop,stream,'Texture2D',mat)
                assert textures[prop].m_Texture.path_id==meta.path_id
            if mesh:
                model=linked(label+'/Mesh',mesh,'Mesh',component('MeshFilter',name) if animated else renderer)
                geo,_=effect_geometry(model.read(),vertex_alpha=key in ('magma','pull','burst'))
                part='pull' if key=='burst' else key
                assert parts.setdefault(part,geo)==geo
            node=nodes[name]
            floats=dict(props.m_Floats)
            layer=dict(gain=floats.get('_TintColorMultiplier',floats.get('_Level',1)))
            if mask:
                uv=textures['_ColorMaskTex']
                layer['mask']=[uv.m_Scale.x,uv.m_Scale.y,uv.m_Offset.x,uv.m_Offset.y]
            if animated:
                path=crc32(name.encode())
                indices=[channels[path,crc32(b'm_Enabled')]]
                for field,base in [(b'_MainTex_ST',0),(b'_TintColor',4)]:
                    indices.extend(channels[path,(crc32(field)&0xfffffff)|(i<<28)] for i in range(base,base+4))
                layer.update(rate=anim['rate'],frames=[[row[i] for i in indices] for row in anim['rows']],
                    size=scale*node['scale'][0],lift=lift+scale*node['position'][1])
            else:
                p=component('ParticleSystem',name).read()
                assert not p.looping and p.simulationSpeed==1 and not p.InitialModule.startSpeed.scalar
                tint=dict(props.m_Colors)['_TintColor']
                layer.update(particle_layer(p),delay=round(p.startDelay.scalar,5),lift=node['position'][1],
                    size=node['scale'][0] if p.scalingMode==1 else 1,tint=[tint.r,tint.g,tint.b,tint.a])
                if key=='orbit':
                    pivot=nodes['GameObject']
                    angle=channels[crc32(b'GameObject'),4]
                    assert all(abs(row[angle]+90)<.001 and row[angle+1]==0 for row in anim['rows'])
                    layer.update(rate=anim['rate'],frames=[[row[angle+2]] for row in anim['rows']],
                        radius=scale*pivot['scale'][0],offset=node['position'][:2],
                        lift=lift+scale*(pivot['position'][1]+pivot['scale'][0]*node['position'][2]),
                        duration=p.lengthInSec,frequency=p.EmissionModule.rateOverTime.scalar)
                else:
                    assert p.InitialModule.maxNumParticles==1
                if key=='burst':layer['offset']=textures['_MainTex'].m_Offset.y
            if key=='light' and stage=='low':result[key]['lowLift']=layer.pop('lift')
            if key in result:assert all(result[key][k]==v for k,v in layer.items())
            else:result[key]=layer
    # The detached RGBA stream is a visual match for the repeating cloud mask.
    raw=source('magma-tide.png','40add0d212c1c10d')
    sources['magma-tide.png']['match']='visual'
    Image.frombytes('RGBA',(128,128),raw).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'magma-tide.png')
    return result
