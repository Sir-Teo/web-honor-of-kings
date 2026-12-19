"""Extract generic, Redemption and tower shields from the supplied APK."""
from zlib import crc32
from area_spells import animation
from effect_mesh import effect_mesh
from export import json,out,rig,source

def export_shields():
    models={}
    for key,prefab,mesh,mat,tex,path in [
        ('hero','3ccf35daee9dd593','db6dd72b69c18841','1d71a13caf66123c','ef823e785d120746',['tongyong','boli (1)']),
        ('rescue','24294686f660e829','915bf37a23c38bdb','f452464726539acb','7c968631ae4cc0c1',['JiuShuZhiYi_buff','wenli_01 (1)']),
        ('guard','f0eb505362781328','b4b398186685e9e8','0f2a5d893da17885','c09566bcd24042d9',['lizi_baohu01']),
        ('wall','f0eb505362781328','14757d5186bfe830','9b724b0ae9572749','34b7970e66eeab29',['lizi_zhezhao'])
    ]:
        model=effect_mesh('shield/'+key,prefab,mesh,mat,tex)
        nodes,_=rig(source('shield/'+key+'/prefab',prefab))
        named={node['name']:node for node in nodes.values()}
        node=named[path[-1]]
        position=[sum(named[name]['position'][axis] for name in path) for axis in range(3)]
        models[key]=dict(mesh=model,position=position,rotation=node['rotation'],scale=node['scale'])
    tower=animation('tower','05e8b64db796b724',[
        (crc32(name.encode()),914802057,0) for name in ['lizi_baohu01','lizi_zhezhao']
    ],'shield')
    # The generic shield clip has different node names from the LOD3 prefab.
    hero=animation('hero','cfe6ab897d92176e',[
        (3857376233,2108656497,0),(3857376233,931408050,0)
    ],'shield')
    (out/'shields.json').write_text(json.dumps(dict(models=models,hero=hero,tower=tower),separators=(',',':'),allow_nan=False)+'\n')
