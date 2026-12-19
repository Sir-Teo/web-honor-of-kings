"""Check the APK prefab references before exporting an effect mesh."""
from struct import pack
from export import source,UnityPy,MeshHandler

def effect_mesh(prefix,prefab,mesh,material,tex):
    files={}
    def read(key,role):
        files[role]=source(prefix+'/'+role,key)
        return next(o for o in UnityPy.load(files[role]).objects if o.type.name==role)
    obj=read(mesh,'Mesh')
    mat=read(material,'Material')
    image=read(tex,'Texture2D')
    effect=source(prefix+'/prefab',prefab)
    assert pack('<q',obj.path_id) in effect and pack('<q',mat.path_id) in effect
    assert pack('<q',image.path_id) in files['Material']
    model=obj.read()
    h=MeshHandler(model,version=(2022,3,5,1))
    h.process()
    def flatten(rows):return [round(x,6) for row in rows for x in row]
    return dict(name=model.m_Name,position=flatten(h.m_Vertices),uv=flatten(h.m_UV0),
        index=[i for group in h.get_triangles() for tri in group for i in tri])
