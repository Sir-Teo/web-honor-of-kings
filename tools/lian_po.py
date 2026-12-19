"""Battle particles linked by LianPo's attack and skill prefabs in 12.1.1.10."""
from effect_mesh import effect_mesh
from export import out,json

def export_lian_po():
    parts={}
    parts['punch']=effect_mesh('lian-po/punch','5226af5680e1e6b8','6570708a97bccb76',
        '7431f38b66ce9a28','731293d341c380ad',vertex_alpha=True)
    for name,prefab,mesh,material,texture in [
        ('ram','0ad79e1d185f0108','04b7934e16ca9673','0dea87d27fe5ae11','a89603f6fa82ea4a'),
        ('trail','0ad79e1d185f0108','3d9b845d4f1b967b','b9246400cbf0c162','1ae332a508471414'),
        ('pull','4d162a46ffca0d0d','49ff60cb7b3d9943','b5aea7bd479fdabe','c8f70ee39a4b795a'),
        ('magma','ac87cf177e466fdb','df4705b52d9ca1be','10f3d9ec4278c911','15f81e72a7b0d6e8'),
        ('ground','66ae2aebf49ef076','5ca8101bcef4d690','cd735f737f2c702a','d9f5c0c46b3daacb'),
        ('ring','66ae2aebf49ef076','dce603fe4e0235b6','e3034d76d199c099','12c3c9e3c0157b22'),
        ('finish','082790e29ac1572b','3445666a26c257d1','d816a5634a6b7b59','c24cb58cd0451914')
    ]:
        parts[name]=effect_mesh('lian-po/'+name,prefab,mesh,material,texture)
    (out/'lian-po.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
