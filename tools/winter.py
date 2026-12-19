"""Wang Zhaojun's flying attack and Winter Is Here hit from the APK LOD3 prefabs."""
from effect_mesh import effect_mesh
from export import out,json,texture

def export_winter():
    models={}
    for kind,prefab,mesh,material,tex in [
        ('bolt','152cb845e758d3fe','c1637f3ff376981d','a1834af153b080a7','6ba696fc591f36f9'),
        ('ice','31190e4e43250fc7','cc6dcbcb9eb97d96','e06e870f722a2893','97cebd772513dacd')
    ]:
        models[kind]=effect_mesh('winter/'+kind,prefab,mesh,material,tex)
    (out/'winter.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    # Visual matches for the separate ETC2 streams. The long axis of Ice_xjj_04
    # points along negative X on the two longitudinal faces of fangpian_van_03.
    texture('winter-bolt.png','e8782d91fac63e02',64,64)
    texture('winter-ice.png','5bff7218297a18cc',128,128)
