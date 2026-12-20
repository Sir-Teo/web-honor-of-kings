"""Wang Zhaojun's flying attack and three ice spells from the APK LOD3 prefabs."""
from effect_mesh import effect_mesh
from export import out,json,texture,source,root,rig,UnityPy,decode,Image,sources,texture2ddecoder
from zlib import crc32
from struct import pack,unpack_from
from level_up import particle_layer,gradient_keys
from winter_tracks import winter_tracks

def export_winter():
    models={}
    ice_prefab='31190e4e43250fc7'
    for kind,prefab_key,mesh,material,tex in [
        ('bolt','152cb845e758d3fe','c1637f3ff376981d','a1834af153b080a7','6ba696fc591f36f9'),
        ('ice',ice_prefab,'cc6dcbcb9eb97d96','e06e870f722a2893','97cebd772513dacd')
    ]:
        models[kind]=effect_mesh('winter/'+kind,prefab_key,mesh,material,tex)
    storm='446f5b5156983792'
    for kind,prefab_key,mesh,material,tex in [
        ('burst','5db0cc9bafd30399','c06c28e392331ebb','fd2c42820f88d742','ab2c593f995d8804'),
        ('spiral','d6227b438489874c','8a215edc58c9c8a3','11fcab5b63daad40','21cce8305386d0bd'),
        ('cage','6f4a8618ddf99310','82a79ec2d048e587','34216bb6e61b1180','1ea74c910c894b02'),
        ('storm',storm,'758092a407bcf1ca','52fdd64c40da1004','ab2c593f995d8804'),
        ('wind',storm,'1fbeb9efadba8e3e','ff3653df4d239ea2','6f554135dd204996')
    ]:
        models[kind]=effect_mesh('winter/'+kind,prefab_key,mesh,material,tex,
            vertex_alpha=kind in ('spiral','cage','storm'))
    prefab=(root/ice_prefab).read_bytes()
    data=source('winter/ice/AnimationClip','0947bf76bbeca277')
    clip=next(o for o in UnityPy.load(data).objects if o.type.name=='AnimationClip')
    nodes,_=rig(prefab)
    key=next(k for k,n in nodes.items() if n['name']=='luoxia')
    assert pack('<q',clip.path_id) in prefab
    shard=next(n for n in nodes.values() if n['name']=='bingzhui')
    assert shard['parent']==key
    flight=decode(data,{key:dict(nodes[key],parent='0')})
    assert flight['tracks']==[[key,'position']]
    models['fall']=dict(rate=flight['rate'],rows=flight['rows'],rotation=shard['rotation'])
    models['shatter']=export_shatter()
    models['warning']=export_warning()
    models['tracks']=winter_tracks()
    (out/'winter-shard.json').write_text(json.dumps(models.pop('ice'),separators=(',',':'))+'\n')
    (out/'winter.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    # Visual matches for the separate ETC2 streams. The long axis of Ice_xjj_04
    # points along negative X on the two longitudinal faces of fangpian_van_03.
    texture('winter-bolt.png','e8782d91fac63e02',64,64)
    texture('winter-ice.png','5bff7218297a18cc',128,128)


def export_warning():
    prefix='winter/warning/'
    def read(label,key):
        obj,=UnityPy.load(source(prefix+label,key)).objects
        return obj
    def uses(data,ref):
        assert pack('<q',ref.path_id) in data
    prefab=(root/'d6227b438489874c').read_bytes()
    animator=next(o for o in UnityPy.load(prefab).objects if o.type.name=='Animator')
    controller=read('controller','c1ea65de33bd2a5f')
    clip=read('clip','e8a3abcaba10ddc1')
    uses(animator.get_raw_data(),controller)
    uses(controller.get_raw_data(),clip)
    # LOD3 retains the root MeshRenderer. Ignore the animation channels
    # belonging to the higher-detail prefab's absent skinned children.
    anim=decode(bytes(144)+clip.get_raw_data(),{},ui=True)
    offsets={}
    col=0
    for (path,attr),kind in anim['tracks']:
        if path==0:
            assert kind=='scalar'
            offsets[attr]=col
        col+=dict(scalar=1,position=3,euler=3)[kind]
    def vector(name,start):
        return [offsets[(crc32(name)&0xfffffff)|(i<<28)] for i in range(start,start+4)]
    uv=vector(b'_MainTex_ST',0)
    rgba=vector(b'_TintColor',4)
    assert len(offsets)==8 and anim['rate']==30 and len(anim['rows'])==47
    gain=dict(next(iter(UnityPy.load((root/'11fcab5b63daad40').read_bytes()).objects)).read(
        check_read=False).m_SavedProperties.m_Floats)['_TintColorMul']
    spiral=dict(rate=anim['rate'],gain=gain,frames=[[row[i] for i in uv+rgba] for row in anim['rows']])
    mesh,tex='df4705b52d9ca1be','1b7bf9ffa97904e4'
    mat='cbfb24b8b93d337b'
    layers={}
    for key,entries in [
        ('e5ab0b40975f008f',[('contract','Particle System_01',mat),('danger','Particle System','b63f5a6e24916e19')]),
        ('446f5b5156983792',[('ally','quan',mat)]),
        ('4584c3faf7cd5741',[('enemy','Particle System',mat)])
    ]:
        objects=list(UnityPy.load((root/key).read_bytes()).objects)
        names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
        def parts(kind):
            return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o
                    for o in objects if o.type.name==kind}
        for name,node,material in entries:
            model=effect_mesh(prefix+name,key,mesh,material,tex)
            renderer=parts('ParticleSystemRenderer')[node].get_raw_data()
            uses(renderer,next(iter(UnityPy.load((root/material).read_bytes()).objects)))
            p=parts('ParticleSystem')[node].read()
            init=p.InitialModule
            assert not p.looping and not p.startDelay.scalar and p.simulationSpeed==1
            assert not init.startSize.minMaxState and not init.startLifetime.minMaxState
            if p.SizeModule.enabled:
                layers[name]=particle_layer(p)
            else:
                layers[name]=dict(life=init.startLifetime.scalar,width=[[0,init.startSize.scalar]],**gradient_keys(p))
    t=next(iter(UnityPy.load((root/tex).read_bytes()).objects)).read()
    assert (t.m_Width,t.m_Height,t.m_TextureFormat,t.m_CompleteImageSize)==(32,32,50,576)
    file='winter-rim.png'
    stream=source(file,'7a99c5c028b7ee98')
    assert len(stream)==t.m_CompleteImageSize
    raw=texture2ddecoder.decode_astc(stream,32,32,6,6)
    Image.frombytes('RGBA',(32,32),raw,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file)
    sources[file]['match']='visual'
    return dict(model=model,spiral=spiral,**layers)


def export_shatter():
    key='f0abdbab2242cf98'
    objects=list(UnityPy.load((root/key).read_bytes()).objects)
    names={o.path_id:o.read().m_Name for o in objects if o.type.name=='GameObject'}
    assert 'wangzhaojun_hurt_buff02_LOD3' in names.values()
    def parts(kind):
        return {names[unpack_from('<q',o.get_raw_data(),4)[0]]:o
                for o in objects if o.type.name==kind}
    systems=parts('ParticleSystem')
    renderers=parts('ParticleSystemRenderer')
    layers={}
    for name,node,mesh,material,tex in [
        ('ring','circle001','46dd083854cc92e8','a4f9b229b601b2ee','e035834e32f1371e'),
        ('flash','pingmian_ring','3d9b845d4f1b967b','40bb5a4fd284d256','4e796140dc29be19')
    ]:
        p=systems[node].read()
        assert not p.looping and not p.startDelay.scalar and p.simulationSpeed==1
        assert not p.InitialModule.startSize.minMaxState and not p.SizeModule.separateAxes
        model=effect_mesh('winter/'+name,key,mesh,material,tex)
        renderer=renderers[node].get_raw_data()
        for obj_key,kind in [(mesh,'Mesh'),(material,'Material')]:
            ref=next(o for o in UnityPy.load((root/obj_key).read_bytes()).objects if o.type.name==kind)
            assert pack('<q',ref.path_id) in renderer
        layers[name]=dict(model=model,**particle_layer(p))
    return layers
