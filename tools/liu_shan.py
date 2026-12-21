"""Liu Shan skill meshes and material references from the LOD3 prefabs."""
from mech_spin import export_spin
from effect_mesh import effect_mesh
from export import out,json

def export_liu_shan():
    parts={'rotor':export_spin()}
    for name,prefab,mesh,material,tex in [
        ('charge','9193c1f3a31dddd3','af7349d11d216dca','a0f6c5e77223ee48','da61056e481abee8'),
        ('warning','73b442d9415f250f','292c30badbc9ed48','31325bc1c39783e5','1541860f27ce9bdb'),
        ('ground','4321f36871fce0e3','d36b3e81a1fd6ad3','d5e3ad37671ff3d4','d9f5c0c46b3daacb'),
        ('claw','bfe35ce80d211563','1ff2f5106dbb50b9','6d57efe99f4e71d1','cee2bc695c514148'),
    ]:
        parts[name]=effect_mesh('liu-shan/'+name,prefab,mesh,material,tex)
    (out/'liu-shan.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
