"""Xiao Qiao's thrown fan, breeze and whirlwind from the APK."""
from struct import pack,unpack_from
from effect_mesh import effect_mesh
from meteor_storm import export_storm
from level_up import particle_layer
from export import out,json,texture,source,sources,UnityPy,Image,texture2ddecoder


def export_fan_motion():
    def components(label,key):
        blob=source('xiao-qiao/'+label+'/prefab',key)
        objs=list(UnityPy.load(blob).objects)
        names={o.path_id:o.read().m_Name for o in objs if o.type.name=='GameObject'}
        renderers={unpack_from('<q',o.get_raw_data(),4)[0]:o.get_raw_data()
                   for o in objs if o.type.name=='ParticleSystemRenderer'}
        return {names[p.m_GameObject.path_id]:(p,renderers[p.m_GameObject.path_id])
                for p in (o.read() for o in objs if o.type.name=='ParticleSystem')}

    def spin(p):
        rot=p.RotationModule
        assert rot.enabled and not rot.separateAxes and not rot.curve.minMaxState
        assert not p.InitialModule.startSpeed.scalar and p.simulationSpeed==1
        return rot.curve.scalar

    def fan(layer):
        p,renderer=layer['sanzi_mesh']
        assert pack('<q',7048420335066333850) in renderer
        assert p.InitialModule.maxNumParticles==1 and not p.SizeModule.enabled
        assert not p.InitialModule.startRotation.scalar and not p.moveWithTransform
        return dict(size=p.InitialModule.startSize.scalar,spin=spin(p))

    high=components('fan','6ee6fa9cbc9effe7')
    low=components('fan-low','a1cd4709d375f2ee')
    data=fan(high)
    assert data==fan(low) and set(low)=={'sanzi_mesh'}
    p,renderer=high['zhongxin01']
    assert p.moveWithTransform==1 and p.InitialModule.startRotation.minMaxState==3
    assert not p.EmissionModule.rateOverTime.minMaxState
    data['trail']=dict(**particle_layer(p),spin=spin(p),count=p.InitialModule.maxNumParticles,
                       rate=p.EmissionModule.rateOverTime.scalar,turn=p.InitialModule.startRotation.scalar)
    mat=source('xiao-qiao/trail/Material','98fb0e870a81ae23')
    tex=source('xiao-qiao/trail/Texture2D','ed0c02841f28eac6')
    assert pack('<q',next(iter(UnityPy.load(mat).objects)).path_id) in renderer
    record=next(iter(UnityPy.load(tex).objects))
    assert pack('<q',record.path_id) in mat
    t=record.read()
    assert (t.m_Name,t.m_Width,t.m_Height,t.m_TextureFormat)==('other_bo_28',128,128,50)
    file='fan-trail.png'
    raw=source(file,'50f5167c0284217d')
    assert len(raw)==t.m_CompleteImageSize
    pixels=texture2ddecoder.decode_astc(raw,128,128,6,6)
    image=Image.frombytes('RGBA',(128,128),pixels,'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file]['match']='visual'
    (out/'fan-motion.js').write_text('export const fanMotion='+json.dumps(data,separators=(',',':'))+'\n')

def export_xiao_qiao():
    export_fan_motion()
    parts={}
    for name,prefab,mesh,material,tex in [
        ('fan','6ee6fa9cbc9effe7','80597ec4124c6435','0722f9dff53fbb06','de4c23deccfd8f46'),
        ('edge','523a397d40956439','c1d8c5ccf3c294ce','f4fad83426bab7e5','fba031d9c9e360f0'),
        ('spiral','f6225ba8e4945857','6bda3d5959463d70','e655b47ef4b6466d','151be43c67cd15fe'),
        ('wind','3dc9d602cf6a7db0','f44bcf4226bd3628','6a8ca35eb847e6d6','c44819a5163a3923'),
        ('warning','87a85901f58f2149','b48ce41c26528333','713e61290360c1e0','c31dddd071616686')
    ]:
        parts[name]=effect_mesh('xiao-qiao/'+name,prefab,mesh,material,tex)
    (out/'xiao-qiao.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    texture('blossoming-fan.png','72a9da36a082837c',128,128)
    # Spell03 uses particle materials without a mesh. Check the flower reference.
    prefab=source('storm-flower/prefab','632b076851eca419')
    material=source('storm-flower/Material','1fc3e240eda8481b')
    image=source('storm-flower/Texture2D','f95d73008bb9f3b8')
    for data,role,parent in [(material,'Material',prefab),(image,'Texture2D',material)]:
        obj=next(o for o in UnityPy.load(data).objects if o.type.name==role)
        assert pack('<q',obj.path_id) in parent
    texture('storm-flower.png','42e0cf0bd0561ed7',128,128)
    export_storm()
