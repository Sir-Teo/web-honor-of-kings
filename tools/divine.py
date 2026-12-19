"""Meshes referenced by the DaSiKong and JiaLouLuo attack prefabs."""
from effect_mesh import effect_mesh
from export import out,json,texture

def export_divine():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('fist','6391514f519d9204','b25175f820a10ef1','28eeba06fafe4ff4','2a29ac27f8e7d27f'),
        ('ring','b04fe881e23355ff','06d83138148a99af','1b98bc4be99bc550','006b599992b28bc9')
    ]:
        parts[name]=effect_mesh('divine/'+name,prefab,mesh,material,tex)
    (out/'divine.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')

    landing='240e5345f61327fc'
    echo={}
    for name,prefab,mesh,material,tex in [
        ('weapon','b5b0d01fc7a0d952','b89ca528eaacaaca','cac544dad8aca694','8ab01125d8729158'),
        ('rise','7097e5c22269d496','d72916dd25dc8804','912545a163dd5938','4ad5c741d81f0d65'),
        ('rim','d99fe5fb6bbc7da0','2674e9e87438babc','3e4c7d876c035d51','e9201bd31b3a78d0'),
        ('aura','3ef85c9a6c5166f4','71ac529383557c6d','0e8b3b1e1c81f735','1399a7f9210bf35a'),
        ('cracks',landing,'9e9e9b32cc1158a9','9e21d79accaaf8ad','5fc21d1fed990adb'),
        ('lightning',landing,'fb6849d0c9efb59d','2e13310dbc7a053f','d624ae97c4ad508a'),
        ('spread',landing,'ef2eaae45d6f38e2','c223528f5070c31c','c81539c7dafde00d')
    ]:
        echo[name]=effect_mesh('echo/'+name,prefab,mesh,material,tex)
    (out/'echo.json').write_text(json.dumps(echo,separators=(',',':'),allow_nan=False)+'\n')
    # Gold and blue weapon stream identified by detail inside the UV islands.
    texture('echo-weapon.png','39007ed74b463f23',256,256)
