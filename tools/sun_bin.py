"""SunBing LOD3 effect mesh and material references from the APK."""
from effect_mesh import effect_mesh
from export import out,json

def export_sun_bin():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('bomb','07388fc2b5ff5fbb','e5a7a0399787b0cd','270133b3950a01cb','d8ceb4c94a7028f6'),
        ('timer','b3f296c681e96eca','15901013e7dec8bc','476e4bb7b5b6d811','d1a87588e3e38eff'),
        ('pop','8877ac605a63b6e3','26b5a4e474517776','9b3060a86994b155','851e670cf7e49102'),
        ('flux','3b8420d60958c6ff','c8cda7109a2608e2','b1444a7f43065a24','fc550fd42e29998a'),
        ('helix','71ac08010301f0d3','9b4ea6efe980b738','39f55d35cb9a0f58','422c888dd0e2d684'),
        ('orb','ca0b4b8e98a03633','37bc938e057b8356','86557371d4ac25c8','608bea82f22091eb'),
        ('dial','8eeccc08dc801191','e4823e9f36ee602b','4c8d93109eaac9c5','d1a87588e3e38eff'),
        ('minute','8eeccc08dc801191','c506208d37eafb7f','4c8d93109eaac9c5','d1a87588e3e38eff'),
        ('hour','8eeccc08dc801191','2785f37f150557e3','4c8d93109eaac9c5','d1a87588e3e38eff'),
        ('rim','8eeccc08dc801191','2f322e949d13ed0a','4e25f8119c32644a','d1a87588e3e38eff'),
        ('wave','77fc2e2cc5c6a694','aea431397c1c7f6e','3462fd76264b0124','3bad7e38897fc3bf')
    ]:
        parts[name]=effect_mesh('sun-bin/'+name,prefab,mesh,material,tex)
    (out/'sun-bin.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
