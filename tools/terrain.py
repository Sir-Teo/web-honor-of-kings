"""Read the 5v5 scene. Resolve streamed geometry by padded size and local bounds."""
from field import export_field,source, sources,root,out,UnityPy,MeshHandler,Image,json
from collections import defaultdict
from functools import lru_cache
from struct import unpack_from
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
import texture2ddecoder
from UnityPy.export.Texture2DConverter import astc

files=defaultdict(list)
for f in root.iterdir():
    files[f.stat().st_size].append(f)
assets={}
for l in open('.work/index'):
    if not l.startswith(('[21,','[43,','[28,')):continue
    t,n,k,i,_,_=json.loads(l)
    if k.startswith('0/'):assets[int(i)]=(n,k[2:],t)
scene='180d2e4ecac9edbb'
objects={o.path_id:o for o in UnityPy.load(source('scene',scene)).objects}

def vector(v):
    return [v.x,v.y,v.z]

@lru_cache(None)
def transform(key):
    if key==0:return np.eye(4)
    tr=objects[key].read()
    q=tr.m_LocalRotation
    a=np.eye(4)
    a[:3,:3]=Rotation.from_quat([q.x,q.y,q.z,q.w]).as_matrix() @ np.diag(vector(tr.m_LocalScale))
    a[:3,3]=vector(tr.m_LocalPosition)
    return transform(tr.m_Father.m_PathID) @ a

@lru_cache(None)
def asset(key):
    n,k,t=assets[key]
    return next(o for o in UnityPy.load(source('object:'+str(key),k)).objects if o.path_id==key)

@lru_cache(None)
def geometry(key):
    m=asset(key).read()
    size=m.m_StreamData.size
    candidates=files[(size+15)&~15] if size else [None]
    m.m_StreamData.path=''
    box=m.m_LocalAABB
    center=np.array(vector(box.m_Center))
    extent=np.array(vector(box.m_Extent))
    best=None
    for path in candidates:
        if path:m.m_VertexData.m_DataSize=path.read_bytes()[:size]
        try:
            h=MeshHandler(m,version=(2022,3,5,1))
            h.process()
            xyz=np.array(h.m_Vertices)[:,:3]
            delta=max(abs(xyz.min(0)-(center-extent)).max(),abs(xyz.max(0)-(center+extent)).max())
            if np.isfinite(delta) and (best is None or delta<best[0]):
                best=delta,path,h
        except (ValueError,IndexError):continue
    if not best or (best[0]>.1 and len(candidates)>1):
        print('unresolved',m.m_Name,size,best and best[0])
        return
    if best[1]:source('vertices:'+str(key),best[1].name)
    return best[2]

@lru_cache(None)
def material(key):
    b=asset(key).get_raw_data()
    for i in range(0,len(b)-7,4):
        ptr=unpack_from('<q',b,i)[0]
        if ptr in assets and assets[ptr][2]==28:
            return assets[ptr][0]

def groups():
    grouped=defaultdict(list)
    for o in objects.values():
        if o.type.name!='MeshFilter':continue
        m=o.read()
        go=objects[m.m_GameObject.m_PathID].read()
        if not go.m_IsActive:continue
        raw=next(objects[c.component.m_PathID].get_raw_data() for c in go.m_Component if objects[c.component.m_PathID].type.name=='MeshRenderer')
        if not raw[12]:continue
        mat=[material(unpack_from('<q',raw,124+j*12)[0]) for j in range(unpack_from('<I',raw,116)[0])]
        if not mat or mat[0] in ('Center_texA_high','SideC_texA_high','SideA_Albedo_high','SideB_Albedo_high'):continue
        h=geometry(m.m_Mesh.m_PathID)
        if not h or np.abs(h.m_UV0).max()>15:continue
        tr=transform(go.m_Component[0].component.m_PathID)
        xyz=np.asarray(h.m_Vertices)[:,:3] @ tr[:3,:3].T+tr[:3,3]
        for name,indices in zip(mat,h.get_triangles()):
            if name and indices:grouped[name].append((xyz,np.asarray(h.m_UV0)[:,:2],np.asarray(indices)))
    return grouped

def batches_by_size(groups):
    for name,parts in sorted(groups.items()):
        batch=[]
        count=0
        for part in parts:
            if count+len(part[0])>65535:
                yield name,batch
                batch=[]
                count=0
            count+=len(part[0])
            batch.append(part)
        if batch:yield name,batch

def save_terrain():
    dest=out/'terrain'
    dest.mkdir(exist_ok=True)
    mapping=json.loads(Path('tools/terrain-textures.json').read_text())
    ground=source('terrain/ground.webp','46da8b4154ecf8ab')
    pixels=texture2ddecoder.decode_etc1(ground,2048,2048)
    base=Image.frombytes('RGBA',(2048,2048),pixels,'raw','BGRA').transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    base.convert('RGB').save(dest/'ground.webp',quality=96)
    batches=[]
    with (dest/'scene.bin').open('wb') as stream:
        for name,parts in batches_by_size(groups()):
            if name not in mapping:continue
            key=mapping[name]
            raw=source('terrain/'+key+'.webp',key)
            img=astc(raw,512,512,(8,8)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
            img.save(dest/(key+'.webp'),quality=92)
            positions=[]
            triangles=[]
            n=0
            for xyz,uv,idx in parts:
                positions.append(np.concatenate([xyz,uv],axis=1))
                triangles.append(idx+n)
                n+=len(xyz)
            v=np.concatenate(positions)
            assert n<65536 and np.isfinite(v).all()
            # 1/256 world units; 1/2048 UV precision. Index lists are uint16.
            packed=np.rint(v*[256,256,256,2048,2048])
            assert abs(packed).max()<32768, (name,abs(packed).max())
            indices=np.concatenate(triangles)
            assert indices.max()<n
            batches.append(dict(name=name,key=key,count=n,indices=indices.size))
            stream.write(packed.astype('<i2').tobytes())
            stream.write(indices.astype('<u2').tobytes())
    (dest/'scene.json').write_text(json.dumps(batches,indent=2)+'\n')
    (out/'sources.json').write_text(json.dumps(sources,indent=2)+'\n')

if __name__=='__main__':
    export_field()
    save_terrain()
