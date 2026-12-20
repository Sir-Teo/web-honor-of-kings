"""Bake the 12.1.1.10 offscreen portrait's two additive materials for Canvas."""
from struct import pack, unpack_from
import numpy as np
from scipy.ndimage import map_coordinates
from export import UnityPy, Image, MeshHandler, texture2ddecoder, rig, decode, source, out


def surface(model, node, parent):
    # Sample the original triangles at 4x and antialias down to a 2x HUD atlas.
    h=MeshHandler(model,version=(2022,3,5,1))
    h.process()
    xy=np.array(h.m_Vertices)[:,:2]*np.array(node['scale'][:2])*np.array(parent['scale'][:2])
    x,y,z,w=node['rotation']
    assert x==y==0
    xy=xy@np.array([[1-2*z*z,2*z*w],[-2*z*w,1-2*z*z]])
    xy=xy*[20,-20]+128
    uv=np.array(h.m_UV0)
    coords=np.full((256,256,2),-1.)
    for group in h.get_triangles():
        for tri in group:
            a,b,c=xy[list(tri)]
            lo,top=np.floor(np.min([a,b,c],axis=0)).astype(int)
            hi,bottom=np.ceil(np.max([a,b,c],axis=0)).astype(int)
            assert 0<=lo<hi<=256 and 0<=top<bottom<=256
            yy,xx=np.mgrid[top:bottom,lo:hi]
            s=(np.stack([xx+.5,yy+.5],axis=-1)-a)@np.linalg.inv([b-a,c-a])
            keep=(s.min(axis=-1)>=0)&(s.sum(axis=-1)<=1)
            u,v,w=uv[list(tri)]
            coords[yy[keep],xx[keep]]=u+s[keep]@[v-u,w-u]
    return coords


def layer(name,keys,prefab,nodes,clip):
    def read(kind,key):
        raw=source('edge-alert/'+name+'/'+kind,key)
        obj,=[o for o in UnityPy.load(raw).objects if o.type.name==kind]
        return obj
    mesh,mat,tex,stream=keys
    model=read('Mesh',mesh)
    material=read('Material',mat)
    texture=read('Texture2D',tex)
    raw=material.get_raw_data()
    assert pack('<q',model.path_id) in prefab and pack('<q',material.path_id) in prefab
    assert pack('<q',texture.path_id) in raw
    multiplier,=unpack_from('<f',raw,raw.index(b'_TintColorMultiplier')+20)
    assert multiplier==2
    tex=texture.read()
    width,height=tex.m_Width,tex.m_Height
    data=source('edge-alert/'+name+'/stream',stream)
    assert len(data)==width*height==tex.m_StreamData.size and tex.m_TextureFormat==47
    rgba=np.frombuffer(texture2ddecoder.decode_etc2a8(data,width,height),dtype='u1')
    rgba=rgba.reshape(height,width,4).astype(float)/255
    pixels=rgba[:,:,[2,1,0]]*rgba[:,:,3:]
    node,=[v for v in nodes.values() if v['name']==name]
    coords=surface(model.read(),node,nodes[node['parent']])
    mask=coords[:,:,0]>=0
    def frame(row):
        values={prop:val for ((target,prop),kind),val in zip(clip['tracks'],row,strict=True) if target==name}
        color=np.array([values['material._TintColor.'+c] for c in 'rgba'])
        st=[values.get('material._MainTex_ST.'+c,d) for c,d in zip('xyzw',[1,1,0,0])]
        xy=(coords[mask]*st[:2]+st[2:])*[width,height]-.5
        mode='nearest' if tex.m_TextureSettings.m_WrapU else 'grid-wrap'
        rgb=np.stack([map_coordinates(channel,xy.T[::-1],order=1,mode=mode)
                      for channel in np.moveaxis(pixels,2,0)],axis=1)
        result=np.zeros((256,256,3))
        result[mask]=rgb*color[:3]*color[3]*multiplier
        return result
    return frame


def export_edge_alert():
    prefab=source('edge-alert/prefab','fe3953486cbd3247')
    nodes,_=rig(prefab)
    anim=source('edge-alert/animation','2e991379fc1fe030')
    obj,=[o for o in UnityPy.load(anim).objects if o.type.name=='AnimationClip']
    assert pack('<q',obj.path_id) in prefab
    clip=decode(anim,{},ui=True)
    assert clip['rate']==60 and len(clip['rows'])==22
    # The detached streams are visual matches. Both streaks start a quarter
    # of the way into the UV range and taper off to the right.
    ring=layer('liuguang',('a54e3191d76db221','41742978f3dcdcb7','87ef617135dc9adf','14270d1ac6a8bdfc'),prefab,nodes,clip)
    tips=layer('ci',('31edc36fc3c93e6c','c776809a75a1b848','7919a8260bb23d6c','aa32ea6c78d608d4'),prefab,nodes,clip)
    atlas=Image.new('RGBA',(128*6,128*4))
    for i,row in enumerate(clip['rows']):
        rgb=(ring(row)+tips(row)).reshape(128,2,128,2,3).mean(axis=(1,3)).clip(0,1)
        a=rgb.max(axis=2,keepdims=True)
        rgba=np.concatenate([rgb/np.maximum(a,1e-6),a],axis=2)
        atlas.paste(Image.fromarray(np.rint(rgba*255).astype('u1')),(i%6*128,i//6*128))
    atlas.save(out/'edge-alert.png',optimize=True)
