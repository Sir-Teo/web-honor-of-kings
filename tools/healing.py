"""Shared hero healing spiral and the potion prefab's cross and ground ring."""
from effect_mesh import effect_mesh
from export import out,json,texture

def export_healing():
    potion='aa7b71c2b8abad90'
    parts={}
    for name,prefab,mesh,material,tex in [
        ('spiral','546f6426c632cce2','13ba196d21df00c0','453aacce777a3f4b','a4a03b39f690cc27'),
        ('cross',potion,'ec4d05e1fec981a3','f6d3c19964ba3ea2','7f8de725cdb28e32'),
        ('ring',potion,'df4705b52d9ca1be','7437cf95e66445f0','15bb7954e7a407f7')
    ]:
        parts[name]=effect_mesh('healing/'+name,prefab,mesh,material,tex)
    (out/'healing.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    # APK light masks chosen for the across-strip and along-strip gradients.
    texture('healing-band.png','63af211a51253d11',64,64)
    texture('healing-streak.png','cba5125eb9294729',64,64)
