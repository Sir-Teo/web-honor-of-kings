"""Luban No.7's grenade and Air Support shell from the LOD3 spell prefabs."""
from effect_mesh import effect_mesh
from export import source,out,json,Image,texture2ddecoder,texture

def export_luban():
    models={}
    for kind,prefab,mesh,material,tex in [
        ('grenade','9fa26c9fed1b9ba2','d79c943ba50f55b2','55b38f9027374a46','3a4ee2ff28918c00'),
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
