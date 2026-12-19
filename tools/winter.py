"""Wang Zhaojun's flying attack and three ice spells from the APK LOD3 prefabs."""
from effect_mesh import effect_mesh
from export import out,json,texture,source,root,rig,UnityPy,decode
from struct import pack,unpack_from
from level_up import particle_layer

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
    (out/'winter.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    # Visual matches for the separate ETC2 streams. The long axis of Ice_xjj_04
    # points along negative X on the two longitudinal faces of fangpian_van_03.
    texture('winter-bolt.png','e8782d91fac63e02',64,64)
    texture('winter-ice.png','5bff7218297a18cc',128,128)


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
