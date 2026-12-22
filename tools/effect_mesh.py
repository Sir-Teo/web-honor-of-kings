"""Check the APK prefab references before exporting an effect mesh."""
from struct import pack
import numpy as np
from scipy.spatial.transform import Rotation
from export import source,UnityPy,MeshHandler,rig,decode

def flatten(rows):return [round(x,6) for row in rows for x in row]

def effect_pose(nodes,node):
    """Compose the emitter transform through the prefab root."""
    xyz=np.zeros(3)
    rot=Rotation.identity()
    while True:
        r=Rotation.from_quat(node['rotation'])
        xyz=r.apply(xyz*node['scale'])+node['position']
        rot=r*rot
        if node['parent']=='0':return xyz,rot
        node=nodes[node['parent']]

def effect_geometry(model,*,vertex_alpha=False):
    h=MeshHandler(model,version=(2022,3,5,1))
    h.process()
    part=dict(name=model.m_Name,position=flatten(h.m_Vertices),uv=flatten(h.m_UV0),
        index=[i for group in h.get_triangles() for tri in group for i in tri])
    if vertex_alpha:
        assert len(h.m_Colors)==len(h.m_Vertices)
        part['rgba']=flatten(h.m_Colors)
    return part,h

def effect_mesh(prefix,prefab,mesh,material,tex,*,vertex_alpha=False,animation_root=None,clip_key=None,renderer=None):
    files={}
    def read(key,role):
        files[role]=source(prefix+'/'+role,key)
        return next(o for o in UnityPy.load(files[role]).objects if o.type.name==role)
    obj=read(mesh,'Mesh')
    mat=read(material,'Material')
    image=read(tex,'Texture2D')
    effect=source(prefix+'/prefab',prefab)
    if renderer is not None:assert renderer in effect
    binding=effect if renderer is None else renderer
    assert pack('<q',obj.path_id) in binding and pack('<q',mat.path_id) in binding
    assert pack('<q',image.path_id) in files['Material']
    model=obj.read()
    part,h=effect_geometry(model,vertex_alpha=vertex_alpha)
    if animation_root is None:return part
    nodes,skins=rig(effect)
    root=next(n for n in nodes.values() if n['name']==animation_root)
    # The Animation component resolves paths from this child of the prefab.
    root['parent']='0'
    part.update(bones=skins[obj.path_id],weights=flatten(h.m_BoneWeights),joints=flatten(h.m_BoneIndices),
        bind=[[getattr(b,f'e{i}{j}') for i in range(4) for j in range(4)] for b in model.m_BindPose])
    clip_data=source(prefix+'/AnimationClip',clip_key) if clip_key else files['Mesh']
    clip=next(o for o in UnityPy.load(clip_data).objects if o.type.name=='AnimationClip')
    assert pack('<q',clip.path_id) in effect
    # decode expects the single-object header before the AnimationClip payload.
    flight=decode(bytes(144)+clip.get_raw_data(),nodes)
    return dict(nodes=nodes,parts=[part]),flight
