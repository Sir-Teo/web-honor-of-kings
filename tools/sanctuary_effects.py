"""Extract FuHuoJia's two revival phases from the LOD3 prefab."""
from zlib import crc32
from area_spells import animation
from effect_mesh import effect_mesh
from export import json,out,rig,source

def export_sanctuary():
    prefab='f1c71ad183256690'
    nodes,_=rig(source('sanctuary/prefab',prefab))
    by_name={node['name']:node for node in nodes.values()}
    def transform(name):
        return {k:by_name[name][k] for k in ('position','rotation','scale')}
    models={}
    for part,node,mesh,material,tex in [
        ('fire','ms_CPgt_zy_019','4cdea60e1ea9a765','34df076ae619898f','3e6ab0dc2c060c92'),
        ('floor','wenli_01','66e33f2f346fb899','b976fdd54b8f38a1','80ce12229242d8f4'),
        ('ray','wenli_02','0a42316e98574e8d','1fc72d8ceda096db','a6b427a9f4a5b4e1')
    ]:
        model=effect_mesh('sanctuary/'+part,prefab,mesh,material,tex)
        models[part]=dict(mesh=model,transform=transform(node))
    # The ray is under the second phase's identity transform.
    assert transform('2')==dict(position=[0,0,0],rotation=[0,0,0,1],scale=[1,1,1])
    channels=[]
    for path,props in [
        ('2',[2086281974]),
        ('ms_CPgt_zy_019',[646366601,704834301,1090582214,1359017670,1627453126,1895888582]),
        ('2/wenli_02',[2108656497,662972594]),
        ('2/Particle System',[1895888582])
    ]:
        channels.extend((crc32(path.encode()),prop,0) for prop in props)
    clip=animation('revive','0512e684b756f636',channels,'sanctuary')
    split=next(i for i,frame in enumerate(clip['frames']) if frame[0])
    data=dict(root=transform('FuHuoJia_hurt '),models=models,clip=clip,split=split)
    (out/'sanctuary.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
