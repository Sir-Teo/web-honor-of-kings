"""Daji skill meshes, emitter curves and animation bindings in both battle tiers."""
from struct import pack
from zlib import crc32
from effect_mesh import effect_mesh
from export import Image,UnityPy,decode,json,out,source,texture2ddecoder
from level_up import particle_layer


def emitters(name,key):
    blob=source('daji/'+name+'/prefab',key)
    objects={o.path_id:o for o in UnityPy.load(blob).objects}
    result={}
    for o in objects.values():
        if o.type.name!='ParticleSystem':continue
        p=o.read()
        owner=objects[p.m_GameObject.path_id].read()
        result[owner.m_Name]=p
    return result,blob


def motion(name,prefabs,controller,clip):
    ctrl=source('daji/'+name+'/controller',controller)
    raw=source('daji/'+name+'/motion',clip)
    def ref(data,kind):
        obj,=[o for o in UnityPy.load(data).objects if o.type.name==kind]
        return pack('<q',obj.path_id)
    assert all(ref(ctrl,'AnimatorController') in p for p in prefabs)
    assert ref(raw,'AnimationClip') in ctrl
    return decode(raw,{},ui=True)


def layer(p):
    bursts=p.EmissionModule.m_Bursts
    assert len(bursts)==1 and bursts[0].time==0 and p.InitialModule.startSpeed.scalar==0
    return dict(**particle_layer(p),count=int(bursts[0].countCurve.scalar),
                delay=round(p.startDelay.scalar,4))


def spinning(p):
    r=p.RotationModule
    assert r.enabled and not r.separateAxes and not r.curve.minMaxState
    return dict(speed=r.curve.scalar,size=p.InitialModule.startSize.scalar)


def export_daji_motion():
    wave,high=emitters('wave','d51a789767e9eab4')
    low,low_blob=emitters('wave-low','758b060607dd2741')
    travel=motion('wave',[high,low_blob],'5b1055f169b6d9b9','7b62567a4937cf5d')
    assert travel['tracks']==[[(crc32(b'point'),1),'position']]
    assert all((x,y)==(0,1) for x,y,z in travel['rows'])
    assert set(low)=={'bo_01','bo_02'}
    assert all(layer(low[k])==layer(wave[k]) for k in low)
    points=[z for x,y,z in travel['rows']]
    assert points[0]==0 and points[-1]==points[-2] and all(b>a for a,b in zip(points,points[1:-1]))
    distance=dict(rate=travel['rate'],points=points)
    impact,_=emitters('pulse','f567c49607a938a8')
    cage,blob=emitters('cage','13aeb902a1463f4a')
    ring,_=emitters('cage-low','cde802cfbf7a9636')
    assert set(ring)=={'quan'} and layer(ring['quan'])==layer(cage['quan'])
    scroll=motion('cage',[blob],'5d8a2dadef395d65','76a8d85b64f886cb')
    # The high nibble of the property ID stores the vector component.
    prop=crc32(b'_MainTex_ST')&0xfffffff
    keys=[[(crc32(b'xiantiao'),prop+(i<<28)),'scalar'] for i in range(4)]
    order=[scroll['tracks'].index(k) for k in keys]
    uv=dict(rate=scroll['rate'],frames=[[row[i] for i in order] for row in scroll['rows']])
    loop,_=emitters('loop','e45514ecb652cb26')
    small,_=emitters('loop-low','f8a867d5ea2c02fa')
    assert set(small)=={'circle002'} and layer(small['circle002'])==layer(loop['circle002'])
    assert all(p.looping for p in loop.values())
    charm,_=emitters('charm','816d7e5eb39afd39')
    heart,_=emitters('heart','96dee88a448508a6')
    data=dict(wave=layer(wave['bo_01']),crest=layer(wave['bo_02']),wake=layer(wave['tuowei_01']),
              pulse=layer(impact['quan']),burst=layer(impact['taoxin']),ring=layer(cage['quan']),
              cage=layer(cage['xiantiao']),uv=uv,loop=layer(loop['circle002']),
              glow=layer(loop['glow001 (1)']),charm=spinning(charm['taoxin_01']),heart=spinning(heart['taoxin']))
    for path,name,obj in [('soul-travel.js','soulTravel',distance),('daji-motion.js','dajiMotion',data)]:
        (out/path).write_text('export const '+name+'='+json.dumps(obj,separators=(',',':'),allow_nan=False)+'\n')

def export_daji():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('wave','d51a789767e9eab4','8c0251851e1f5c10','a09201c2f2a4718c','c66b3ce194f5095e'),
        ('wake','d51a789767e9eab4','7a518ffe28d2dffe','6f38645bdd1d13a5','eff14f6a5d031c0d'),
        ('pulse','f567c49607a938a8','a11cc02c53b97848','6709219cd53d3f23','295d83985b3d81bb'),
        ('charm','816d7e5eb39afd39','297821ba5b64f6c1','620bd8b9b050a3f2','f2634be060bacc27'),
        ('cage','13aeb902a1463f4a','708105afa27396df','ecaacf5abefbfa7a','b6cc0d7b240c2c1f'),
        ('heart','96dee88a448508a6','297821ba5b64f6c1','620bd8b9b050a3f2','f2634be060bacc27'),
        ('swirl','4ef552171c2272a5','07bcbb76758ce19a','7578d84c87d68d57','478be980f5f64416'),
        ('halo','4ef552171c2272a5','742adc1766a084f9','e4156de3f62f3949','14dd3cd64604e6d2')
    ]:
        parts[name]=effect_mesh('daji/'+name,prefab,mesh,material,tex,vertex_alpha=name in ('wave','wake','cage'))
    parts['crest']=effect_mesh('daji/crest','d51a789767e9eab4','200f1210b2799001','8dc5055e7f52c848','d31170cce14193bf')
    parts['burst']=effect_mesh('daji/burst','f567c49607a938a8','45be48017733586a','620bd8b9b050a3f2','f2634be060bacc27',vertex_alpha=True)
    export_daji_motion()
    # Visually paired APK effect streams. Texture2D metadata omits stream keys.
    for name,key in [('daji-wake.png','71a46129031c7bd3'),('daji-arc.png','9529fdda2703cbb2')]:
        raw=source(name,key)
        assert len(raw)==128**2
        pixels=texture2ddecoder.decode_etc2a8(raw,128,128)
        Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/name)
    (out/'daji.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
