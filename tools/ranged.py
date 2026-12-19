"""Attack meshes linked by the 12.1.1.10 battle prefabs."""
from effect_mesh import effect_mesh
from export import out,json

def export_ranged():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('heart','fa4dad23a80d61e2','297821ba5b64f6c1','620bd8b9b050a3f2','f2634be060bacc27'),
        ('time','6b656e9d59635830','4c4dce421e6a49cc','5235327f8036dcea','edc2986d9f60bf01'),
        ('note','0ff548b07db7ce20','7f47f162cd8624f0','be7ddea9ece216c9','9140ae34e3b92a62'),
        ('bullet','854bfb6877550c97','6fd243d7dd85fb52','55502ac0e7a93446','1fcbccd2ad93b703')
    ]:
        parts[name]=effect_mesh('ranged/'+name,prefab,mesh,material,tex)
    (out/'ranged.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
