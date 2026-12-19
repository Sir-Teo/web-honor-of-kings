"""Check the APK prefab references before exporting an effect mesh."""
from struct import pack
from export import source,UnityPy,MeshHandler,rig,decode

def effect_mesh(prefix,prefab,mesh,material,tex,*,animation_root=None):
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
    part=dict(name=model.m_Name,position=flatten(h.m_Vertices),uv=flatten(h.m_UV0),
        index=[i for group in h.get_triangles() for tri in group for i in tri])

    if animation_root is None:return part
    nodes,skins=rig(effect)
    root=next(n for n in nodes.values() if n['name']==animation_root)
    # The Animation component resolves paths from this child of the prefab.
    root['parent']='0'
    part.update(bones=skins[obj.path_id],weights=flatten(h.m_BoneWeights),joints=flatten(h.m_BoneIndices),
        bind=[[getattr(b,f'e{i}{j}') for i in range(4) for j in range(4)] for b in model.m_BindPose])
    clip=next(o for o in UnityPy.load(files['Mesh']).objects if o.type.name=='AnimationClip')
    assert pack('<q',clip.path_id) in effect
    # decode expects the single-object header before the AnimationClip payload.
    flight=decode(bytes(144)+clip.get_raw_data(),nodes)
    return dict(nodes=nodes,parts=[part]),flight
