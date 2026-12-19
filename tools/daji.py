"""Daji skill meshes and material references from the LOD3 prefabs."""
from effect_mesh import effect_mesh
from export import out,json

def export_daji():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('wave','d51a789767e9eab4','8c0251851e1f5c10','a09201c2f2a4718c','c66b3ce194f5095e'),
        ('wake','d51a789767e9eab4','7a518ffe28d2dffe','6f38645bdd1d13a5','eff14f6a5d031c0d'),
        ('pulse','f567c49607a938a8','a11cc02c53b97848','6709219cd53d3f23','295d83985b3d81bb'),
        ('charm','816d7e5eb39afd39','297821ba5b64f6c1','620bd8b9b050a3f2','f2634be060bacc27'),
        ('cage','13aeb902a1463f4a','708105afa27396df','ecaacf5abefbfa7a','b6cc0d7b240c2c1f'),
        ('heart','96dee88a448508a6','297821ba5b64f6c1','620bd8b9b050a3f2','f2634be060bacc27'),
        ('swirl','4ef552171c2272a5','07bcbb76758ce19a','7578d84c87d68d57','478be980f5f64416'),
        ('halo','4ef552171c2272a5','742adc1766a084f9','e4156de3f62f3949','14dd3cd64604e6d2')
    ]:
        parts[name]=effect_mesh('daji/'+name,prefab,mesh,material,tex)
    (out/'daji.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
