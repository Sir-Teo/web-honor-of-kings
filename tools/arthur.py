"""The XiangYu spell prefabs reference YaSe shield and seal materials."""
from effect_mesh import effect_mesh,effect_geometry
from export import out,json,texture,hip_travel,source,sources,UnityPy,decode,rig
from level_up import gradient_keys,particle_layer
from bow_impacts import impact_material
from excalibur import export_excalibur
from math import atan2,pi
from struct import pack,unpack_from

def whirl_motion():
    """The three pivots share a single local animation. Store the uniform
    turn rate only after checking it against all five turns of the clip."""
    root='arthur/whirl/'
    controller=source(root+'controller','3700ad8905c4b241')
    clip=source(root+'motion','81922fabb36f9412')
    assert pack('<q',8925416296119498843) in controller
    motion=decode(clip,{},ui=True)
    assert motion['tracks']==[[(0,2),'quaternion'],[(0,3),'scale']]
    rate=motion['rate']
    assert rate==60 and len(motion['rows'])==302
    scales=[]
    for frame,(x,y,z,w,s,sy,sz) in enumerate(motion['rows']):
        assert x==w and y==-z and s==sy==sz
        # After the quarter turn about X the animated Y rotation is
        # reflected into the browser's coordinate system.
        error=2*atan2(z,w)-2*pi*min(frame,300)/rate
        assert abs((error+pi)%(2*pi)-pi)<.00003
        if s!=1 or frame in (10,295):scales.append([frame,s])
    return dict(rate=rate,turn=round(2*pi,7),scale=scales)

def whirl_tier(key,low):
    raw=source('arthur/whirl/'+('low' if low else 'standard'),key)
    objects={o.path_id:o for o in UnityPy.load(raw).objects}
    def name(t):return objects[t.m_GameObject.path_id].read().m_Name
    trs={i:o.read() for i,o in objects.items() if o.type.name=='Transform'}
    nodes={name(t):t for t in trs.values()}
    result={}
    pivots=[]
    for o in objects.values():
        if o.type.name!='ParticleSystem':continue
        p=o.read()
        init=p.InitialModule
        burst,=p.EmissionModule.m_Bursts
        assert (burst.time,burst.countCurve.scalar,p.startDelay.scalar,p.simulationSpeed)==(0,1,0,1)
        assert p.RotationModule.enabled and not p.RotationModule.curve.minMaxState
        assert not init.startSpeed.scalar and not init.startRotation.scalar
        key='trail' if name(p)=='HG' else 'shield'
        node=nodes[name(p)]
        layer=dict(life=round(init.startLifetime.scalar,5),width=[[0,round(init.startSize.scalar,5)]],
                   speed=round(p.RotationModule.curve.scalar,7))
        if p.ColorModule.enabled:layer.update(gradient_keys(p))
        else:layer.update(color=[[0,1,1,1]],opacity=[[0,1]])
        assert result.setdefault(key,layer)==layer
        if key=='trail':
            q=node.m_LocalRotation
            layer.update(height=round(node.m_LocalPosition.y,5),yaw=round(2*atan2(q.y,q.w),6))
        elif not low:
            parent=trs[node.m_Father.path_id]
            animator,=[a.read() for a in objects.values() if a.type.name=='Animator'
                       and a.read().m_GameObject.path_id==parent.m_GameObject.path_id]
            assert animator.m_Enabled and animator.m_Controller.path_id==-911273194096948948
            q=trs[parent.m_Father.path_id].m_LocalRotation
            pivots.append(round(-2*atan2(q.y,q.w),6))
            v=node.m_LocalPosition
            assert result.setdefault('radius',round(v.y,5))==round(v.y,5)
            assert result.setdefault('height',round(-v.z,5))==round(-v.z,5)
    if not low:
        assert len(set(pivots))==3
        result.update(pivots=sorted(pivots),**whirl_motion())
    return result

def export_whirl():
    key='731953d741ae9eb8'
    data=whirl_tier(key,False)
    data['mesh']=effect_mesh('arthur/whirl',key,'e5952284979a3957','d49e8ea346d70d54','a5964fb0d7cd3466')
    (out/'arthur-whirl.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
    low=whirl_tier('7c2a86ccee3ad152',True)
    low['height']=data['height']
    return low

def charge_motion():
    paths={action:hip_travel(166,action,last)
           for action,last in [('Spell1',6),('Atk1',10),('Atk2',10)]}
    (out/'arthur-motion.js').write_text('export const chargeMotion='+json.dumps(paths,separators=(',',':'))+'\n')

def charge_layers():
    """Resolve each material on its own renderer. Only daoguang01 uses mesh mode."""
    def mesh(name,key):
        obj=next(o for o in UnityPy.load(source('arthur/'+name+'/Mesh',key)).objects if o.type.name=='Mesh')
        return obj.path_id,effect_geometry(obj.read())[0]
    arc,blade=mesh('charge-blade','3d9b845d4f1b967b')
    wave,trail=mesh('charge','9d41f77a6f2c2e22')
    # Each pair of linked objects is followed by a visually matched stream.
    links={
        'blade':('a36fbb4c119da987','22a3a8e4b0a5a192','4c5e98f59ea8e39f'),
        'ring':('f01ddf6c62f5cf1d','6041db10727511a8','4eeba371dc452db9'),
        'glow':('80dbd861d2925b40','f9914d158bb26244','585ba7e40a9e3545')
    }
    materials={k:impact_material('valiant-'+k,'valiant-'+k,*v) for k,v in links.items()}
    parts={'mesh':blade}
    for lod,key in [(3,'4bbb726079a7079d'),(4,'2038c120b28850fc')]:
        label='arthur/charge/LOD'+str(lod)
        blob=source(label,key)
        nodes={n['name']:n for n in rig(blob)[0].values()}
        prefab='XiangYu_attack_spell01_LOD'+str(lod)
        assert prefab in nodes
        sources[label]['prefab']=prefab
        objs=list(UnityPy.load(blob).objects)
        names={o.path_id:o.read().m_Name for o in objs if o.type.name=='GameObject'}
        renderers={unpack_from('<q',o.get_raw_data(),4)[0]:o.get_raw_data()
                   for o in objs if o.type.name=='ParticleSystemRenderer'}
        for obj in objs:
            if obj.type.name!='ParticleSystem':continue
            p=obj.read()
            owner=p.m_GameObject.path_id
            raw=renderers[owner]
            name=names[owner]
            assert name in ('daoguang01','chongji')
            sword=name=='daoguang01'
            role='blade' if sword else 'ring' if lod==3 else 'glow'
            mid,props=materials[role]
            assert unpack_from('<q',raw,124)[0]==mid
            assert unpack_from('<i',raw,180)[0]==(4 if sword else 1)
            assert unpack_from('<q',raw,384)[0]==(arc if sword else wave)
            burst,=p.EmissionModule.m_Bursts
            assert (burst.time,burst.countCurve.scalar,p.simulationSpeed,p.scalingMode)==(0,1,1,2)
            assert not p.InitialModule.startSpeed.scalar and not p.EmissionModule.rateOverTime.scalar
            node=nodes[name]
            layer=dict(**props,**particle_layer(p),delay=round(p.startDelay.scalar,5),
                       angle=p.InitialModule.startRotation.scalar,height=round(node['position'][1],4))
            if sword:
                assert p.RotationModule.enabled and not p.RotationModule.curve.minMaxState
                layer.update(spin=p.RotationModule.curve.scalar,rotation=node['rotation'])
            else:
                v=p.VelocityModule
                assert v.enabled and not v.inWorldSpace and not v.z.minMaxState
                assert v.x.scalar==v.y.scalar==0
                length,speed=unpack_from('<ff',raw,200)
                layer.update(speed=v.z.scalar,lengthScale=length,velocityScale=speed)
            assert parts.setdefault(role,layer)==layer
    assert set(parts)=={'mesh','blade','ring','glow'}
    return trail,parts

def export_arthur():
    charge_motion()
    parts={}
    parts['charge'],parts['valiant']=charge_layers()
    for name,prefab,mesh,material,tex in [
        ('shield','7c2a86ccee3ad152','69304de31b7d75b5','d49e8ea346d70d54','a5964fb0d7cd3466'),
        ('trail','731953d741ae9eb8','3c14c7722e2b22d7','746bdb5026a539dd','85fb398df7defbeb'),
        ('halo','2ada741fb848436a','db62907b2913bcc8','428e6f12504d820d','6e2e06a7bce98e78'),
        ('mark','288c9597baad5ed0','f6d6ffe724ec3f1e','210fc036d3500825','152660dde7ec690d'),
    ]:
        parts[name]=effect_mesh('arthur/'+name,prefab,mesh,material,tex)
    parts['lowOrbit']=export_whirl()
    export_excalibur()
    (out/'arthur.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    # The shield is a mirrored half texture matched to both YaSe Dun UV sets.
    texture('arthur-shield.png','5e65d39dcc559070',128,128)
    texture('arthur-seal.png','66c8356bb443dcfb',128,128)
    texture('arthur-trail.png','375af7e10575112b',128,128)
    texture('arthur-charge.png','d65c3f5344dac0ef',128,128)
