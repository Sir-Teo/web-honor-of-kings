"""CaiWenJi LOD3 meshes and their material references."""
from effect_mesh import effect_mesh
from export import out,json

def export_cai_yan():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('hymn','e2c9b792b00e13ff','46dd083854cc92e8','3ebf50efec3f5a63','502ccfd642ad4df5'),
        ('pulse','e2c9b792b00e13ff','7f197b5bcdeab872','9508f1faa753d821','7efb63606c0f7d14'),
        ('edge','e2c9b792b00e13ff','df4705b52d9ca1be','b9229c9a4bc4e3c8','ba7cd78b288547c3'),
        ('impact','92f2c7a78074661c','d93aedef6b406eec','9bbae5ebe9e964f9','bf7e06e58d1700ba'),
        ('tune','98ba167b0a92bfab','df4705b52d9ca1be','cbfb24b8b93d337b','1b7bf9ffa97904e4'),
        ('ward','98ba167b0a92bfab','13f557cd21767c9a','2a31fee7b83378c2','3fb7dad08d25b152'),
        ('sound','0ff548b07db7ce20','7f47f162cd8624f0','be7ddea9ece216c9','9140ae34e3b92a62')
    ]:
        parts[name]=effect_mesh('cai-yan/'+name,prefab,mesh,material,tex)
    (out/'cai-yan.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
