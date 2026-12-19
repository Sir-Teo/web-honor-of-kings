"""Bind detached APK diffuse streams to the river bosses' skinned parts."""
from struct import unpack_from
from UnityPy.export.Texture2DConverter import astc
from export import Image,UnityPy,json,out,source,sources
from rig import prefabs

# Mesh suffix, material, Texture2D, detached pixels. Stream assignments
# use the APK UV islands, while renderer and material links use path IDs.
tyrant_parts=[
    ('ZhouBu','5cc4acd04eb0bbfc','25c116ff57d6a64e','9c6e0d10cec731c1'),
    ('JiaoBu','6e34b394bcb6fbb6','1564c40d279db7fe','ffdbacd24d17e680'),
    ('TouBu','750c102b0707199c','28d4c15efa90f5bb','1ebe3a290c26a173'),
    ('JianBu','5061ec648262996c','c2b41fb39065afe6','4b788d13b968a462'),
]

def export_river_parts():
    boss='tyrant'
    scene=UnityPy.load(source(boss+'-rig',prefabs[boss]))
    renderers=[o.get_raw_data() for o in scene.objects if o.type.name=='SkinnedMeshRenderer']
    objects={o.read().m_Name:o.read() for o in scene.objects if o.type.name=='GameObject'}
    path=out/(boss+'.json')
    data=json.loads(path.read_text())
    meshes={o.read().m_Name:o.path_id for o in UnityPy.load(source(path.name,'25427ab1d70a2b13')).objects if o.type.name=='Mesh'}
    def linked(raw,ident):
        return any(unpack_from('<q',raw,i)[0]==ident for i in range(0,len(raw)-7,4))
    def asset(file,key,kind):
        return next(o for o in UnityPy.load(source(file,key)).objects if o.type.name==kind)
    for suffix,material,tex,stream in tyrant_parts:
        name='PVPMonster_Darkoppressor_New_'+suffix+'_Lowlow'
        part=next(p for p in data['parts'] if p['name']==name)
        assert not objects[name].m_IsActive
        file=boss+'-'+suffix.lower()+'.png'
        mat=asset(file+'/material',material,'Material')
        texture=asset(file+'/texture',tex,'Texture2D')
        assert any(linked(raw,meshes[name]) and linked(raw,mat.path_id) for raw in renderers)
        assert linked(mat.get_raw_data(),texture.path_id)
        desc=texture.read()
        raw=source(file,stream)
        assert desc.m_TextureFormat==51 and desc.m_StreamData.size==len(raw)
        image=astc(raw,desc.m_Width,desc.m_Height,(8,8))
        image.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB').save(out/file)
        sources[file]['match']='visual'
        part.update(diffuse=file,dark=True)
    path.write_text(json.dumps(data,separators=(',',':')))
