"""Consort Yu skill meshes and material references from the LOD3 prefabs."""
from effect_mesh import effect_mesh
from export import out,json

def export_consort_yu():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('glow','271cbc011554f3fa','7f47f162cd8624f0','a8b186f4ba28dced','92755794c002ac91'),
        ('wake','b5803928c7f04127','263c7ada74e1ca99','ff39fd024d4d9d1d','b29a7f58a0b94d5d'),
        ('winds','f7a612864563ef6c','9ea111d28cb034c8','9bf9c627a9160de8','9b6402d229a96b02'),
        ('gust','f7a612864563ef6c','d9fa6c5b2b23980b','9bf9c627a9160de8','9b6402d229a96b02'),
        ('vault','18d9c998cac285d0','e5f90313170ff7bc','1c94fda64e016d01','bb58c8048987961b'),
        ('landing','4684b64454c48a46','8c8f4be25ef59a9d','ff39fd024d4d9d1d','b29a7f58a0b94d5d'),
        ('bolt','a0eb83d6f25c7f0a','292fa6165bb71ea6','13d873ffa1852d73','fed427e62c36db91'),
        ('hit','71f3542103a8a824','296e84c45b0491b4','670e2d04d5967780','2392b03d914689a1')
    ]:
        parts[name]=effect_mesh('consort-yu/'+name,prefab,mesh,material,tex)
    (out/'consort-yu.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
