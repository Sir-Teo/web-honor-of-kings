"""LanLingWang LOD3 meshes with prefab, material and texture references."""
from effect_mesh import effect_mesh
from gao_strike import strike_blades
from export import out,json,texture

def export_gao():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('dagger','6a01405a783915e4','64e5c108b60d84c9','507dce7c023bca38','c316fbdff113410f'),
        ('trail','6a01405a783915e4','e26c890470adc2c6','3a864c8c6872f892','3f5519798d4c0f9f'),
        ('mark','5c44e7f28e68ee40','0e5351161c85d89b','3355dc5081390233','eff9916c5d507ffd'),
        ('swipe','a060313932a7b777','03de7b2e714c79ff','844e6704d6922eff','ae24e83ebc1e769b'),
        ('split','4ae702e618b84e82','6b0962255917cbfa','f8846ebf2ac64af1','cd527bdeffc96248'),
        ('double','11351cc4a336c097','03de7b2e714c79ff','0990887ffb91e06c','c68d7c4bd4472837'),
        ('charge','01f37b6df3ef67cd','fd43ee610f724bd3','be95a945acbaa79b','d35d09ada1cb2d0f'),
        ('dash','155faa8ba7dc8e08','13778b4421457831','ddb64f45afd2f52b','0b7992e079fb19a5'),
        ('strike','b1dd1355c3c4f196','fed65e0ceca68305','844e6704d6922eff','ae24e83ebc1e769b')
    ]:
        parts[name]=effect_mesh('gao/'+name,prefab,mesh,material,tex)
    parts['blades']=strike_blades()
    (out/'gao.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    # The only smooth blue gradient among the 1024-byte ETC2 streams.
    texture('sling-blade.png','44a06e6c1676786f',16,128)
