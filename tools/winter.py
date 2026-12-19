"""Wang Zhaojun's flying attack and Winter Is Here hit from the APK LOD3 prefabs."""
from effect_mesh import effect_mesh
from export import out,json,texture,source,root,rig,UnityPy,decode
from struct import pack

def export_winter():
    models={}
    ice_prefab='31190e4e43250fc7'
    for kind,prefab_key,mesh,material,tex in [
        ('bolt','152cb845e758d3fe','c1637f3ff376981d','a1834af153b080a7','6ba696fc591f36f9'),
        ('ice',ice_prefab,'cc6dcbcb9eb97d96','e06e870f722a2893','97cebd772513dacd')
    ]:
        models[kind]=effect_mesh('winter/'+kind,prefab_key,mesh,material,tex)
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
    (out/'winter.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    # Visual matches for the separate ETC2 streams. The long axis of Ice_xjj_04
    # points along negative X on the two longitudinal faces of fangpian_van_03.
    texture('winter-bolt.png','e8782d91fac63e02',64,64)
    texture('winter-ice.png','5bff7218297a18cc',128,128)
