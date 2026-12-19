"""Meshes referenced by the DaSiKong and JiaLouLuo attack prefabs."""
from effect_mesh import effect_mesh
from export import out,json

def export_divine():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('fist','6391514f519d9204','b25175f820a10ef1','28eeba06fafe4ff4','2a29ac27f8e7d27f'),
        ('ring','b04fe881e23355ff','06d83138148a99af','1b98bc4be99bc550','006b599992b28bc9')
    ]:
        parts[name]=effect_mesh('divine/'+name,prefab,mesh,material,tex)
    (out/'divine.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
