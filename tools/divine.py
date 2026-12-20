"""Meshes referenced by the DaSiKong and JiaLouLuo attack prefabs."""
from effect_mesh import effect_mesh
from judgment import export_judgment
from export import out,json,texture

def export_divine():
    export_dash()
    export_lightning()
    parts={}
    for name,prefab,mesh,material,tex in [
        ('fist','6391514f519d9204','b25175f820a10ef1','28eeba06fafe4ff4','2a29ac27f8e7d27f'),
        ('ring','b04fe881e23355ff','06d83138148a99af','1b98bc4be99bc550','006b599992b28bc9')
    ]:
        parts[name]=effect_mesh('divine/'+name,prefab,mesh,material,tex)
    (out/'divine.json').write_text(json.dumps(parts,separators=(',',':'),allow_nan=False)+'\n')

    landing='240e5345f61327fc'
    echo={'judgment':export_judgment()}
    for name,prefab,mesh,material,tex in [
        ('weapon','b5b0d01fc7a0d952','b89ca528eaacaaca','cac544dad8aca694','8ab01125d8729158'),
        ('rise','7097e5c22269d496','d72916dd25dc8804','912545a163dd5938','4ad5c741d81f0d65'),
        ('rim','d99fe5fb6bbc7da0','2674e9e87438babc','3e4c7d876c035d51','e9201bd31b3a78d0'),
        ('aura','3ef85c9a6c5166f4','71ac529383557c6d','0e8b3b1e1c81f735','1399a7f9210bf35a'),
        ('cracks',landing,'9e9e9b32cc1158a9','9e21d79accaaf8ad','5fc21d1fed990adb'),
        ('lightning',landing,'fb6849d0c9efb59d','2e13310dbc7a053f','a209e978f07ac5ff'),
        ('spread',landing,'ef2eaae45d6f38e2','c223528f5070c31c','c81539c7dafde00d')
    ]:
        echo[name]=effect_mesh('echo/'+name,prefab,mesh,material,tex,vertex_alpha=name=='lightning')
    export_bolt(echo['lightning'])
    (out/'echo.json').write_text(json.dumps(echo,separators=(',',':'),allow_nan=False)+'\n')
    # Gold and blue weapon stream identified by detail inside the UV islands.
    texture('echo-weapon.png','39007ed74b463f23',256,256)


def export_bolt(part):
    """Bake lighting_1 into the landing pivot. Its UVs address two atlas halves."""
    from struct import pack,unpack_from
    from export import Image,UnityPy,sources,source,texture2ddecoder
    def read(role):
        key=sources['echo/lightning/'+role]['key']
        return list(UnityPy.load(source('echo/lightning/'+role,key)).objects)
    objects=read('prefab')
    mesh,=read('Mesh')
    mat,=read('Material')
    tex,=read('Texture2D')
    node,=[o.path_id for o in objects if o.type.name=='GameObject'
           and o.read(check_read=False).m_Name=='lighting_1']
    attached={o.type.name:o for o in objects if o.type.name in ('MeshFilter','MeshRenderer','Transform')
              and unpack_from('<q',o.get_raw_data(),4)[0]==node}
    assert pack('<q',mesh.path_id) in attached['MeshFilter'].get_raw_data()
    assert pack('<q',mat.path_id) in attached['MeshRenderer'].get_raw_data()
    transform=attached['Transform'].read(check_read=False)
    assert transform.m_LocalRotation.w==1
    for i,v in enumerate(part['position']):
        axis='xyz'[i%3]
        part['position'][i]=round(v*getattr(transform.m_LocalScale,axis)+getattr(transform.m_LocalPosition,axis),6)
    slot=dict(mat.read().m_SavedProperties.m_TexEnvs)['_MainTex2']
    assert slot.m_Texture.path_id==tex.path_id and slot.m_Scale.x==slot.m_Scale.y==1
    info=tex.read()
    assert (info.m_Width,info.m_Height,info.m_TextureFormat)==(256,256,47)
    name='echo-bolt.png'
    data=source(name,'60b91b6a726c98e2')
    assert len(data)==info.m_StreamData.size
    pixels=texture2ddecoder.decode_etc2a8(data,256,256)
    atlas=Image.frombytes('RGBA',(256,256),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    # The glow rectangle uses the right half. Keep all four borders clear.
    glow=atlas.getchannel('A').crop((128,0,256,256))
    l,t,r,b=glow.getbbox()
    assert 0<l<r<128 and 0<t<b<256
    atlas.save(out/name)
    sources[name].update(texture=info.m_Name,match='visual',slot='_MainTex2')


def export_dash():
    """Bake the two canying (afterimage) prefab poses into local dash space."""
    import numpy as np
    from scipy.spatial.transform import Rotation
    from functools import lru_cache
    from struct import pack
    from export import source,UnityPy,MeshHandler,rig

    def read(role,key):
        return next(o for o in UnityPy.load(source('dash/'+key,key)).objects if o.type.name==role)
    material=read('Material','f8cc9574eaaa08e6')
    tint=dict(material.read().m_SavedProperties.m_Colors)['_Color']
    data={'color':[tint.r,tint.g,tint.b]}
    for name,prefab,key,unused in [
        ('trace','44ce37c7561418e5','02648560105065ec',39),
        ('legacyTrace','7c55d3e5ae071164','02c11b8ed07c3506',8)
    ]:
        raw=source('dash/'+name,prefab)
        nodes,skins=rig(raw)
        obj=read('Mesh',key)
        assert pack('<q',obj.path_id) in raw and pack('<q',material.path_id) in raw
        m=obj.read()
        h=MeshHandler(m,version=(2022,3,5,1))
        h.process()
        bones=skins[obj.path_id]
        assert [i for i,b in enumerate(bones) if b=='0']==[unused]

        @lru_cache(None)
        def world(b):
            if b=='0':return np.eye(4)
            n=nodes[b]
            mat=np.eye(4)
            mat[:3,:3]=Rotation.from_quat(n['rotation']).as_matrix()*n['scale']
            mat[:3,3]=n['position']
            return world(n['parent'])@mat

        bind=np.array([[[getattr(b,f'e{i}{j}') for j in range(4)] for i in range(4)] for b in m.m_BindPose])
        skin=np.array([world(b) for b in bones])@bind
        weights=np.array(h.m_BoneWeights)
        joints=np.array(h.m_BoneIndices)
        xyz=np.c_[h.m_Vertices,np.ones(len(weights))]
        posed=np.einsum('ij,ijkl,il->ik',weights,skin[joints],xyz)[:,:3]
        # The renderer does not bind the detached weapon island in either form.
        keep=~np.any((joints==unused)&(weights>0),axis=1)
        triangles=np.array([tri for group in h.get_triangles() for tri in group])
        assert np.all(keep[triangles].all(1)==keep[triangles].any(1))
        index=(keep.cumsum()-1)[triangles[keep[triangles[:,0]]]]
        posed=posed[keep]
        posed[:,0]*=-1
        print(name,len(index),posed.min(0),posed.max(0))
        data[name]=dict(name=m.m_Name+'_canying',position=posed.round(5).flatten().tolist(),index=index.flatten().tolist())
    (out/'thunderblaze.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')


def export_lightning():
    """Four lightning ribbons referenced by DaSiKong_attack02A_01a_LOD3."""
    from struct import pack
    from export import source,UnityPy,MeshHandler
    prefab=source('lightning/prefab','16a2f5c404ae7731')
    material=source('lightning/Material','27dcd788157fd153')
    mat=next(o for o in UnityPy.load(material).objects if o.type.name=='Material')
    assert pack('<q',mat.path_id) in prefab
    data=[]
    for obj in UnityPy.load(source('lightning/Mesh','1a11c231c8d24b7b')).objects:
        if obj.type.name!='Mesh':continue
        assert pack('<q',obj.path_id) in prefab
        model=obj.read()
        h=MeshHandler(model,version=(2022,3,5,1))
        h.process()
        assert len(h.m_UV0)==len(h.m_Vertices)
        # Align each mesh's tapered ends to (0,0,0) and (0,0,1). Preserve
        # authored lateral displacement and depth relative to that axis.
        start=min(h.m_Vertices,key=lambda p:p[2])
        end=max(h.m_Vertices,key=lambda p:p[2])
        position=[]
        for x,y,z in h.m_Vertices:
            a=(z-start[2])/(end[2]-start[2])
            position.extend([round(x-start[0]-a*(end[0]-start[0]),6),
                             round(y-start[1]-a*(end[1]-start[1]),6),round(a,6)])
        data.append(dict(name=model.m_Name,position=position,
            uv=[round(c,6) for pair in h.m_UV0 for c in pair],
            index=[i for group in h.get_triangles() for tri in group for i in tri]))
    assert len(data)==4
    data.sort(key=lambda part:part['name'])
    (out/'lightning.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
