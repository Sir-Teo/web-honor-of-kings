"""Angela's MeiLin ability prefabs from the EN battle package."""
from effect_mesh import effect_mesh
from export import out,json

def export_flames():
    parts={}
    for name,prefab,mesh,material,texture in [
        ('ball','04469114d6354981','df4062826df34f1a','48d99e1f9abbb203','e5de7fa797b48e5f'),
        ('vortex','512e1367a38ed2d8','c70f799af5f2a916','33a6f36481790f06','a84836b67a8c3fdd'),
        ('shield','e9b573079b37053f','73695a724180c906','14273829c6cfe82d','d4b9b7f446390d58'),
        ('core','b25347f4609940b1','31fff194436c009c','dbd6edf1a9cfb0be','5bf9b07e29214abe'),
        ('beam','b25347f4609940b1','19658010aba59617','2ef0697abcd17fc8','e1e49928930f55f1')
    ]:
        parts[name]=effect_mesh('angela/'+name,prefab,mesh,material,texture)
    (out/'flames.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
