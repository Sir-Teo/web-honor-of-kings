"""Xiao Qiao's thrown fan, breeze and whirlwind from the APK."""
from struct import pack
from effect_mesh import effect_mesh
from meteor_storm import export_storm
from export import out,json,texture,source,UnityPy

def export_xiao_qiao():
    parts={}
    for name,prefab,mesh,material,tex in [
        ('fan','6ee6fa9cbc9effe7','80597ec4124c6435','0722f9dff53fbb06','de4c23deccfd8f46'),
        ('edge','523a397d40956439','c1d8c5ccf3c294ce','f4fad83426bab7e5','fba031d9c9e360f0'),
        ('spiral','f6225ba8e4945857','6bda3d5959463d70','e655b47ef4b6466d','151be43c67cd15fe'),
        ('wind','3dc9d602cf6a7db0','f44bcf4226bd3628','6a8ca35eb847e6d6','c44819a5163a3923'),
        ('warning','87a85901f58f2149','b48ce41c26528333','713e61290360c1e0','c31dddd071616686')
    ]:
        parts[name]=effect_mesh('xiao-qiao/'+name,prefab,mesh,material,tex)
    (out/'xiao-qiao.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')
    texture('blossoming-fan.png','72a9da36a082837c',128,128)
    # Spell03 uses particle materials without a mesh. Check the flower reference.
    prefab=source('storm-flower/prefab','632b076851eca419')
    material=source('storm-flower/Material','1fc3e240eda8481b')
    image=source('storm-flower/Texture2D','f95d73008bb9f3b8')
    for data,role,parent in [(material,'Material',prefab),(image,'Texture2D',material)]:
        obj=next(o for o in UnityPy.load(data).objects if o.type.name==role)
        assert pack('<q',obj.path_id) in parent
    texture('storm-flower.png','42e0cf0bd0561ed7',128,128)
    export_storm()
