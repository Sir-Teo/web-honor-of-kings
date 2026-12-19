"""5V5 ChuanSong portal meshes and the Guanshu beam scale track."""
from zlib import crc32
from area_spells import animation
from effect_mesh import effect_mesh
from export import json,out

def export_portal():
    models={}
    for name,prefab,mesh,material,texture in [
        ('beam','30eb57f6221ac314','6a150debb8ad60b2','1ea14960cc78bc30','72e8c77520f64324'),
        ('circle','abede1e9194aeedf','2ee5037fbccd1bf0','a93d4fccdb5066ed','3f8593858d8993e2'),
        ('exit','f77f898645851a8a','e39ae5a7d16e223c','145bfb3b068366a8','89d353ce7b51ae1c')
    ]:
        models[name]=effect_mesh('portal/'+name,prefab,mesh,material,texture)
    scale=animation('beam','abe4b9259968a37a',[
        (crc32(models['beam']['name'].encode()),3,axis) for axis in range(3)
    ],'portal')
    (out/'portal.json').write_text(json.dumps(dict(models=models,scale=scale),separators=(',',':'),allow_nan=False)+'\n')
