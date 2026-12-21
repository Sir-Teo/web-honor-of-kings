"""Liu Shan skill meshes and material references from the LOD3 prefabs."""
from mech_spin import export_spin
from mech_skills import export_claw,export_shield
from effect_mesh import effect_mesh
from export import out,json

def export_liu_shan():
    parts={'rotor':export_spin(),'claw':export_claw(),'charge':export_shield()}
    for name,prefab,mesh,material,tex in [
        ('warning','73b442d9415f250f','292c30badbc9ed48','31325bc1c39783e5','1541860f27ce9bdb'),
        ('ground','4321f36871fce0e3','d36b3e81a1fd6ad3','d5e3ad37671ff3d4','d9f5c0c46b3daacb'),
    ]:
        parts[name]=effect_mesh('liu-shan/'+name,prefab,mesh,material,tex)
    (out/'liu-shan.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
