"""Resolve minimap ping emitters and the two witnessed hero defeat clips."""
from struct import pack,unpack_from
from zlib import crc32
from UnityPy.export.Texture2DConverter import astc
from effect_mesh import effect_geometry
from export import Image,UnityPy,json,out,source,sources,texture2ddecoder
from level_up import particle_layer
from motion import decode


def raw_component(objects,go,kind):
    children=(objects[c.component.path_id] for c in go.m_Component)
    obj,=[o for o in children if o.type.name==kind]
    return obj.get_raw_data()


def defeat(name,prefab,key):
    prefix='map-motion/'+name
    data=source(prefix+'/clip',key)
    clip,=UnityPy.load(data).objects
    objects={o.path_id:o for o in UnityPy.load(source(prefix+'/prefab',prefab)).objects}
    mark,=[o.read() for o in objects.values() if o.type.name=='GameObject' and o.read().m_Name=='siwang']
    assert pack('<q',clip.path_id) in raw_component(objects,mark,'Animation')
    assert ('img_map_'+name+'die').encode() in raw_component(objects,mark,'MonoBehaviour')
    take=decode(data,{},ui=True,ui_root=True)
    assert take['tracks'][:2]==[[('','material._Color.a'),'scalar'],['','scale']]
    assert take['rate']==60 and len(take['rows'])==62
    return [row[:3] for row in take['rows']]


def ping_map(name,prefab,controller,key,face,mask,pixels,plane):
    prefix='map-motion/'+name
    objects={o.path_id:o for o in UnityPy.load(source(prefix+'/prefab',prefab)).objects}
    go={o.path_id:o.read() for o in objects.values() if o.type.name=='GameObject'}
    def owner(kind):
        obj,=[o for o in objects.values() if o.type.name==kind]
        return go[unpack_from('<q',obj.get_raw_data(),4)[0]]
    animator=owner('Animator')
    ref=source(prefix+'/controller',controller)
    control,=UnityPy.load(ref).objects
    assert pack('<q',control.path_id) in raw_component(objects,animator,'Animator')
    data=source(prefix+'/clip',key)
    clip,=UnityPy.load(data).objects
    assert pack('<q',clip.path_id) in ref
    mesh=owner('MeshRenderer')
    assert pack('<q',plane) in raw_component(objects,mesh,'MeshFilter')
    width=round(objects[mesh.m_Component[0].component.path_id].read().m_LocalScale.x*.1,4)
    take=decode(data,{},ui=True)
    track=[(crc32(mesh.m_Name.encode()),1895888582),'scalar']
    # Tint alpha is a scalar in the initial group, before position tracks.
    column=take['tracks'].index(track)
    assert take['rate']==60 and all(k=='scalar' for _,k in take['tracks'][:column])
    alpha=[row[column] for row in take['rows']]
    assert alpha[-1]==0
    particle=owner('ParticleSystem')
    def linked(node,kind,keys):
        material=source(prefix+'/'+kind,keys[0])
        mat,=UnityPy.load(material).objects
        assert pack('<q',mat.path_id) in raw_component(objects,node,kind)
        texture,=UnityPy.load(source(prefix+'/'+kind+'/texture',keys[1])).objects
        assert pack('<q',texture.path_id) in material
        color=(material.index(b'_TintColor\0')+13)//4*4
        return texture.read(),unpack_from('<4f',material,color)
    icon,_=linked(mesh,'MeshRenderer',face)
    assert (icon.m_Width,icon.m_Height,icon.m_TextureFormat)==(32,32,47)
    tex,tint=linked(particle,'ParticleSystemRenderer',mask)
    assert tex.m_Width==tex.m_Height and tex.m_TextureFormat in (47,50)
    size=tex.m_Width
    shared={'retreat':'glow','gather':'glow','coming':'attack'}
    file='ping-wave-'+shared.get(name,name)+'.png'
    data=source(file,pixels)
    assert len(data)==tex.m_StreamData.size
    if tex.m_TextureFormat==50:
        image=astc(data,size,size,(6,6))
    else:
        raw=texture2ddecoder.decode_etc2a8(data,size,size)
        image=Image.frombytes('RGBA',(size,size),raw,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file].update(match='visual',texture=tex.m_Name)
    emitter,=[o.read() for o in objects.values() if o.type.name=='ParticleSystem']
    assert not emitter.looping and emitter.simulationSpeed==1 and not emitter.ShapeModule.enabled
    assert emitter.InitialModule.startSpeed.scalar==emitter.EmissionModule.rateOverTime.scalar==0
    bursts=emitter.EmissionModule.m_Bursts
    assert all(b.countCurve.scalar==1 for b in bursts)
    times=[round(emitter.startDelay.scalar+b.time,4) for b in bursts]
    return dict(image=file,width=width,alpha=alpha,bursts=times,tint=[round(v,5) for v in tint],
                wave=particle_layer(emitter))


def export_map_motion():
    red=defeat('red','00eb828f92142732','7e3dd63a6ca60ba7')
    blue=defeat('blue','aff2f8291d76429b','7ea02d446cef8759')
    assert red==blue
    plane,=UnityPy.load(source('map-motion/plane','5211cd1940249544')).objects
    _,geometry=effect_geometry(plane.read())
    assert all(abs(abs(p[0])-.05)<.0001 for p in geometry.m_Vertices)
    clips={}
    for row in [
        ('attack','7c9f545a2eb43142','3e1feba36cf37ee4','35fc2d19477f8b0d',
         ('5c3d2598ce328e6e','ce0ef36c5c86c72f'),('87d1812ab504e7d6','17f3c09de50fd5c5'),'99606de8ab72b91b'),
        ('retreat','5b9adf6d29ff66d9','0195a4f3f3ec91d6','8c1a4392decfdee9',
         ('9d5deeabafd85302','f7b432d345d6ca74'),('cc086aa31ec26b70','8a2f4d38d87a9995'),'5ab4e4ba48bb95f5'),
        ('gather','11cbaf64a3fc25e4','250bb1b65740db8b','af5981379db93963',
         ('fa3a10d2e8d932d1','4986122d3b78f591'),('848bc52316e96c28','8a2f4d38d87a9995'),'5ab4e4ba48bb95f5'),
        ('caution','355a2a5d478f9eb0','d050ba8142370e8b','62785b1e301165a5',
         ('10fceb5a82a1ec61','163b64b24465115b'),('16e80bfe04e52cf6','0ce358601ed0bcb7'),'56a41433c41951e4'),
        ('coming','da4e7d6d08c99842','d050ba8142370e8b','62785b1e301165a5',
         ('ab6fdc2a993fe88c','6f356538ddd87325'),('87d1812ab504e7d6','17f3c09de50fd5c5'),'99606de8ab72b91b'),
        ('missing','1759338125a0d99d','d050ba8142370e8b','62785b1e301165a5',
         ('0b80b49d3929bf6f','6fee1d68dd1ba214'),('9445a00cc69a6f11','f1166338831dbb06'),'72aed849a039ddc2')
    ]:
        clips[row[0]]=ping_map(*row,plane.path_id)
    motion=dict(rate=60,fallen=red,calls=clips)
    (out/'map-motion.js').write_text('export const mapMotion='+json.dumps(motion,separators=(',',':'),allow_nan=False)+'\n')
