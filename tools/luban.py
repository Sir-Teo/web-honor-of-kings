"""Luban No.7's Suppressive Fire warning, grenade, Shark Cannon effects and Air Support shell from the LOD3 spell prefabs."""
from effect_mesh import effect_mesh
from export import source,out,json,Image,texture2ddecoder,texture

def export_luban():
    models={}
    for kind,prefab,mesh,material,tex in [
        ('rails','2fde60f69d3a4b11','4425b1b71661a832','8dcc5fe7ffd6bd7d','6c98d4bbbef05d20'),
        ('muzzle','2fde60f69d3a4b11','d05af5b1427a0e6b','b1cb3d96c301f370','3dddef7fcf5e49fa'),
        ('grenade','9fa26c9fed1b9ba2','d79c943ba50f55b2','55b38f9027374a46','3a4ee2ff28918c00'),
        ('jet','4a187f2a984759b5','43cb2d893198a27d','11c018b8e3c86911','96e7518a845a68c7'),
        ('ray','4a187f2a984759b5','19658010aba59617','94e394c486309099','2bc74fc419352501'),
        ('streak','d6726578446c0445','b940c49acbecb159','3f37bf6f8dff550b','c7e51d81b5a19542'),
        ('impact','f15213f683d606e1','b8811d24eaef24bc','d8c629d8cadc3a69','aa2b10c938779987'),
        ('air','002759e292f5a8e1','34e6bcf826cab1b8','90fb2b08c26dc5b3','0a8f22ee98d561a3')
    ]:
        models[kind]=effect_mesh('luban/'+kind,prefab,mesh,material,tex)
    (out/'luban-projectiles.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    # Raw streams matched visually against the UV islands, including the green nose and fins.
    data=source('luban-grenade.png','7d7d75218fa66bb3')
    image=Image.frombytes('RGBA',(64,64),texture2ddecoder.decode_etc2a8(data,64,64),'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'luban-grenade.png')
    texture('luban-air.png','b330023f01b06cd6',64,64)
    # Both LOD3 effects use glow layers. This warm ETC2 particle is a visual match.
    texture('luban-glow.png','7fcc94f4cd959d24',64,64)
