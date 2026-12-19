"""Luban No.7's Suppressive Fire warning, grenade, Shark Cannon effects and Air Support shell from the LOD3 spell prefabs."""
from effect_mesh import effect_mesh
from export import source,out,json,Image,texture2ddecoder,texture

def export_luban():
    models={}
    for kind,prefab,mesh,material,tex in [
        ('scan','eb2f396ed9cb407c','b74efc95053680c7','8dcc5fe7ffd6bd7d','6c98d4bbbef05d20'),
        ('beacon','eb2f396ed9cb407c','7f47f162cd8624f0','726341e2e03f38ca','9fa3ef7b2d74fe42'),
        ('blast','daac241008be0879','436d175e71ba16a9','2501e396576da54f','7f5f8aaecd9aa495'),
        ('plume','daac241008be0879','b350ce56810c3537','31f4ccadc3dfcb72','c207cae5d0e3ce58'),
        ('warning','cc6f6f435e694373','1ae0c4a2487c75e6','d7e0bf6ee5125c31','e9700ecd9bdd73fa'),
        ('fragments','cc6f6f435e694373','ccc227af5e882bca','44274d6c16d937d2','fcafb369eecaa863'),
        ('rim','cc6f6f435e694373','4e2000e91c5db243','992d433aabde4183','8b986f5079e9d9fc'),
        ('rails','2fde60f69d3a4b11','4425b1b71661a832','8dcc5fe7ffd6bd7d','6c98d4bbbef05d20'),
        ('muzzle','2fde60f69d3a4b11','d05af5b1427a0e6b','b1cb3d96c301f370','3dddef7fcf5e49fa'),
        ('grenade','9fa26c9fed1b9ba2','d79c943ba50f55b2','55b38f9027374a46','3a4ee2ff28918c00'),
        ('jet','4a187f2a984759b5','43cb2d893198a27d','11c018b8e3c86911','96e7518a845a68c7'),
        ('ray','4a187f2a984759b5','19658010aba59617','94e394c486309099','2bc74fc419352501'),
        ('streak','d6726578446c0445','b940c49acbecb159','3f37bf6f8dff550b','c7e51d81b5a19542'),
        ('impact','f15213f683d606e1','b8811d24eaef24bc','d8c629d8cadc3a69','aa2b10c938779987'),
        ('air','002759e292f5a8e1','34e6bcf826cab1b8','90fb2b08c26dc5b3','0a8f22ee98d561a3')
    ]:
        models[kind]=effect_mesh('luban/'+kind,prefab,mesh,material,tex,vertex_alpha=kind=='plume')
    (out/'luban-projectiles.json').write_text(json.dumps(models,separators=(',',':'))+'\n')
    # Raw streams matched visually against the UV islands, including the green nose and fins.
    data=source('luban-grenade.png','7d7d75218fa66bb3')
    image=Image.frombytes('RGBA',(64,64),texture2ddecoder.decode_etc2a8(data,64,64),'raw','BGRA')
    image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'luban-grenade.png')
    texture('luban-air.png','b330023f01b06cd6',64,64)
    # Both LOD3 effects use glow layers. This warm ETC2 particle is a visual match.
    texture('luban-glow.png','7fcc94f4cd959d24',64,64)
