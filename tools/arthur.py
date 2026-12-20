"""The XiangYu spell prefabs reference YaSe shield and seal materials."""
from effect_mesh import effect_mesh
from export import out,json,texture,hip_travel,source,UnityPy,decode
from level_up import gradient_keys
from math import atan2,pi
from struct import pack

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

def export_arthur():
    charge_motion()
    parts={}
    for name,prefab,mesh,material,tex in [
        ('floor','4bbb726079a7079d','3d9b845d4f1b967b','f01ddf6c62f5cf1d','6041db10727511a8'),
        ('charge','4bbb726079a7079d','9d41f77a6f2c2e22','a36fbb4c119da987','22a3a8e4b0a5a192'),
        ('shield','7c2a86ccee3ad152','69304de31b7d75b5','d49e8ea346d70d54','a5964fb0d7cd3466'),
        ('trail','731953d741ae9eb8','3c14c7722e2b22d7','746bdb5026a539dd','85fb398df7defbeb'),
        ('seal','7489884c66fae857','0552d149b787f658','f7d73a774537d29a','7b2d419149d1fe94'),
        ('halo','2ada741fb848436a','db62907b2913bcc8','952dea5627f01637','f3e934aac1c631eb'),
        ('mark','288c9597baad5ed0','f6d6ffe724ec3f1e','210fc036d3500825','152660dde7ec690d'),
        ('ray','2ada741fb848436a','2dc23a315f6ef3bb','dd726f96ef3736c1','cabf8204d8bedc26')
    ]:
        parts[name]=effect_mesh('arthur/'+name,prefab,mesh,material,tex)
    parts['lowOrbit']=export_whirl()
    (out/'arthur.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    # The shield is a mirrored half texture matched to both YaSe Dun UV sets.
    texture('arthur-shield.png','5e65d39dcc559070',128,128)
    texture('arthur-seal.png','66c8356bb443dcfb',128,128)
    texture('arthur-trail.png','375af7e10575112b',128,128)
    texture('arthur-charge.png','d65c3f5344dac0ef',128,128)
