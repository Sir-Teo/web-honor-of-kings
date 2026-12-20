"""Battle particles linked by LianPo's attack and skill prefabs in 12.1.1.10."""
from effect_mesh import effect_mesh
from struct import pack, unpack_from
from export import out,json,source,UnityPy,rig,decode
from level_up import gradient_keys,particle_layer,size_keys
from zlib import crc32
from scipy.spatial.transform import Rotation
from scipy.interpolate import CubicHermiteSpline
import numpy as np


def punch_motion():
    prefix='lian-po/punch/'
    def read(label,key):
        obj,=UnityPy.load(source(prefix+label,key)).objects
        return obj
    def uses(obj,ref):
        assert pack('<q',ref.path_id) in obj.get_raw_data()
    def load(key,label):
        data=source(prefix+label,key)
        objects=list(UnityPy.load(data).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        def parts(t):
            return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==t}
        return rig(data)[0],parts
    def rounded(v):
        return np.round(v,6).tolist()
    mesh=next(o for o in UnityPy.load(source(prefix+'Mesh','6570708a97bccb76')).objects if o.type.name=='Mesh')
    layers={}
    poses=[]
    for key,label in [('5226af5680e1e6b8','prefab'),('5570b985a7f7c6ea','uppercut')]:
        nodes,parts=load(key,label)
        pose={}
        for name,role,mat,tex in [
            ('daoguang03 (1)','punch','7431f38b66ce9a28','731293d341c380ad'),
            ('daoguang03','smoke','7a2321456860f517','5ab3d34788e66d04')
        ]:
            renderer=parts('ParticleSystemRenderer')[name]
            sub='' if role=='punch' else 'smoke/'
            material=read(sub+'Material',mat)
            uses(renderer,mesh)
            uses(renderer,material)
            uses(material,read(sub+'Texture2D',tex))
            props=material.read(check_read=False).m_SavedProperties
            tint=dict(props.m_Colors)['_TintColor']
            gain=dict(props.m_Floats)['_TintColorMultiplier']
            p=parts('ParticleSystem')[name].read()
            init=p.InitialModule
            burst,=p.EmissionModule.m_Bursts
            assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.looping,p.scalingMode)==(0,1,1,False,2)
            assert not init.startSize.minMaxState and not init.startRotation.minMaxState and not init.startSpeed.scalar
            assert p.RotationModule.enabled and not p.RotationModule.separateAxes
            layer=particle_layer(p)
            # The rotation curve is angular velocity. Integrate in seconds
            # and sample the angle for the two emitters with identical spin.
            keys=size_keys(p.RotationModule.curve,1)
            assert keys[0][0]==0 and keys[-1][0]==1
            times=np.linspace(0,1,31)
            angles=np.full_like(times,init.startRotation.scalar)
            for (t,a,_,left),(end,b,right,_) in zip(keys,keys[1:]):
                speed=CubicHermiteSpline([t,end],[a,b],[left,right])
                angles+=speed.antiderivative()(np.clip(times,t,end))*layer['life']
            layer.update(tint=[gain*v for v in (tint.r,tint.g,tint.b,tint.a)])
            assert layers.setdefault(role,layer)==layer
            assert layers.setdefault('spin',rounded(angles))==rounded(angles)
            # Shape-only scaling affects the transforms but not the emitted size.
            node=next(n for n in nodes.values() if n['name']==name)
            xyz=np.zeros(3)
            rot=Rotation.identity()
            while True:
                r=Rotation.from_quat(node['rotation'])
                xyz=r.apply(xyz*node['scale'])+node['position']
                rot=r*rot
                if node['parent']=='0':break
                node=nodes[node['parent']]
            pose[role]=rounded(rot.as_quat())
            assert pose.setdefault('position',rounded(xyz))==rounded(xyz)
            delay=round(p.startDelay.scalar,5)
            assert pose.setdefault('delay',delay)==delay
        poses.append(pose)
    layers['poses']=poses
    key='2cf4ab00bee7451b'
    nodes,parts=load(key,'heavy/prefab')
    controller=read('heavy/controller','446ab078160a123d')
    clip=read('heavy/clip','4722a8d4f5357c75')
    uses(parts('Animator')['box'],controller)
    uses(controller,clip)
    anim=decode(bytes(144)+clip.get_raw_data(),{},ui=True)
    name='LianPo_Dunpai_01_Mid'
    path=crc32(('1/'+name).encode())
    assert anim['tracks']==[
        [(path,crc32(b'm_Enabled')),'scalar'],[(crc32(b'1'),1),'position'],
        [(path,1),'position'],[(path,3),'scale'],
        *[[(path,(crc32(b'_TintColor')&0xfffffff)|(n<<28)),'scalar'] for n in range(4,8)]]
    node=next(n for n in nodes.values() if n['name']==name)
    parent=nodes[node['parent']]
    assert parent['name']=='1' and nodes[parent['parent']]['name']=='box'
    assert anim['rate']==60 and len(anim['rows'])==39
    model=effect_mesh(prefix+'heavy',key,'70754692a22f54a3','774dba73c5dbe0f4','5480e6b58605364a')
    material=read('heavy/Material','774dba73c5dbe0f4')
    uses(parts('MeshRenderer')[name],material)
    gain=dict(material.read(check_read=False).m_SavedProperties.m_Floats)['_TintColorMultiplier']
    layers['heavy']=dict(rate=anim['rate'],frames=anim['rows'],gain=gain,
                          rotation=node['rotation'],parent=parent['rotation'])
    return model,layers


def ram_motion():
    prefab=source('lian-po/ram/prefab','0ad79e1d185f0108')
    objects=list(UnityPy.load(prefab).objects)
    nodes={n['name']:n for n in rig(prefab)[0].values()}
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    def components(kind):
        return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o for o in objects if o.type.name==kind}
    renderers=components('ParticleSystemRenderer')
    emitters=components('ParticleSystem')
    layers={}
    for key,name,material in [('shield','bowen','0dea87d27fe5ae11'),('trail','xian','b9246400cbf0c162'),
                              ('glow','glow (1)','cec52efa1c0982e2')]:
        label={'shield':'lian-po/ram/Material','trail':'lian-po/trail/Material','glow':'level-glow_shan/material'}
        blob=source(label[key],material)
        mat,=[o for o in UnityPy.load(blob).objects if o.type.name=='Material']
        assert pack('<q',mat.path_id) in renderers[name].get_raw_data()
        props=mat.read().m_SavedProperties
        if key=='glow':
            # Same material and texture as level-glow_shan.png.
            assert dict(props.m_TexEnvs)['_MainTex'].m_Texture.path_id==-1707773539436980096
        p=emitters[name].read()
        init=p.InitialModule
        assert not p.looping and p.simulationSpeed==1
        if key=='trail':
            assert not p.SizeModule.enabled
            layer=dict(life=round(init.startLifetime.scalar,4),width=[[0,init.startSize.scalar,0,0]],
                       **gradient_keys(p))
        else:
            layer=particle_layer(p)
        tint=dict(props.m_Colors)['_TintColor']
        layer.update(delay=round(p.startDelay.scalar,4),gain=dict(props.m_Floats)['_TintColorMultiplier'],
                     tint=[tint.r,tint.g,tint.b,tint.a],scale=nodes[name]['scale'],offset=nodes[name]['position'])
        layers[key]=layer
    # Spell1 is an in-place sprint. Locate the last running footfall
    # and the subsequent braced pose using the vertical hip track.
    body=json.loads((out/'105.json').read_text())
    clip=json.loads((out/'105-spell1.json').read_text())
    assert clip['rate']==30 and len(clip['rows'])==52
    col=0
    for node,prop in clip['tracks']:
        if prop=='position' and body['nodes'][node]['name']=='Bip001':
            break
        col+=4 if prop=='quaternion' else 3
    heights=[row[col+1] for row in clip['rows']]
    dips=[i for i in range(1,len(heights)-1) if heights[i-1]>heights[i]<heights[i+1]]
    assert dips[:4]==[7,18,27,40]
    layers.update(plant=dips[2],brace=dips[3],tail=len(heights)-1-dips[3],rate=clip['rate'])
    (out/'ram-motion.js').write_text('export const ramMotion='+json.dumps(layers,separators=(',',':'))+'\n')

def export_lian_po():
    ram_motion()
    parts={}
    parts['punch']=effect_mesh('lian-po/punch','5226af5680e1e6b8','6570708a97bccb76',
        '7431f38b66ce9a28','731293d341c380ad',vertex_alpha=True)
    parts['gauntlet'],parts['punchMotion']=punch_motion()
    for name,prefab,mesh,material,texture in [
        ('ram','0ad79e1d185f0108','04b7934e16ca9673','0dea87d27fe5ae11','a89603f6fa82ea4a'),
        ('trail','0ad79e1d185f0108','3d9b845d4f1b967b','b9246400cbf0c162','1ae332a508471414'),
        ('pull','4d162a46ffca0d0d','49ff60cb7b3d9943','b5aea7bd479fdabe','c8f70ee39a4b795a'),
        ('magma','ac87cf177e466fdb','df4705b52d9ca1be','10f3d9ec4278c911','15f81e72a7b0d6e8'),
        ('ground','66ae2aebf49ef076','5ca8101bcef4d690','cd735f737f2c702a','d9f5c0c46b3daacb'),
        ('ring','66ae2aebf49ef076','dce603fe4e0235b6','e3034d76d199c099','12c3c9e3c0157b22'),
        ('finish','082790e29ac1572b','3445666a26c257d1','d816a5634a6b7b59','c24cb58cd0451914')
    ]:
        parts[name]=effect_mesh('lian-po/'+name,prefab,mesh,material,texture)
    (out/'lian-po.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
