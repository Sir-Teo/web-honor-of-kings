"""Read the 5v5 scene. Resolve streamed geometry by padded size and local bounds."""
from field import export_field,source, sources,root,out,UnityPy,MeshHandler,Image,json
from level_grid import export_brush, export_camera
from navmesh import export_walk
from grass_mask import export_grass_mask
from collections import defaultdict
from functools import lru_cache
from struct import unpack_from
from pathlib import Path
import lz4.block
import numpy as np
from scipy.ndimage import maximum_filter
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
ground_material='Center_texA_high'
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
    # The global box includes custom fields in this client. The individual
    # submesh bounds match the actual vertex streams, even for foliage.
    boxes=[part.localAABB for part in m.m_SubMeshes]
    centers=np.array([vector(b.m_Center) for b in boxes])
    extents=np.array([vector(b.m_Extent) for b in boxes])
    lower=(centers-extents).min(0)
    upper=(centers+extents).max(0)
    best=None
    for path in candidates:
        if path:m.m_VertexData.m_DataSize=path.read_bytes()[:size]
        try:
            h=MeshHandler(m,version=(2022,3,5,1))
            h.process()
            xyz=np.array(h.m_Vertices)[:,:3]
            delta=max(abs(xyz.min(0)-lower).max(),abs(xyz.max(0)-upper).max())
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

def canopy_light(xyz):
    # The prefab references no lightmap. Estimate exposure once, in Unity
    # coordinates, from the tree canopy above and toward the battle sun.
    x,y,z=xyz.T
    def exposure(dx,dz):
        uv=np.stack((x-y*dx,z-y*dz),axis=1)
        cell=np.rint((uv-uv.min(0))*3).astype(int)
        height=np.full(cell.max(0)+1,-np.inf)
        loc=tuple(cell.T)
        np.maximum.at(height,loc,y)
        cover=maximum_filter(height,size=5)[loc]-y
        return np.exp(-cover*.8)
    # The camera looks down -Z after converting Unity to browser space.
    light=.35*exposure(0,0)+.65*exposure(-24/60,-14/60)
    return np.rint(light*15).astype('u1')


def export_canopy(dest,sections):
    shader=source('terrain/foliage-shader','4aa0b50cd831e118')
    obj,=UnityPy.load(shader).objects
    # PBRFoliageLite's first compressed GLES program in this revision.
    length,_,size,_=unpack_from('<4I',shader,5208)
    program=lz4.block.decompress(shader[5224:5224+length],uncompressed_size=size)
    assert b'in_COLOR0.x * _WindPhase2' in program and b'0.375, 0.0500000007' in program
    assert b'u_xlat16_0.w + -0.230000004' in program
    profiles={}
    layout=[]
    masks=[]
    for key,colors,xyz,tr in sections:
        if key not in profiles:
            mat=asset(key).read()
            assert mat.m_Shader.path_id==obj.path_id
            settings=mat.m_SavedProperties
            values=dict(settings.m_Floats)
            wind=dict(settings.m_Colors)['_WindParam']
            assert wind.g==0 and values['_BranchBendingFactor']==0 and values['_AlphaTest']==1
            assert not dict(settings.m_TexEnvs)['_Lightmap'].m_Texture.path_id
            profiles[key]=dict(name=mat.m_Name,wind=[wind.r,wind.b,round(wind.a,5)],
                frequency=values['_WindFrequency'],phase=values['_WindPhase2'])
        # Preserve red as phase and alpha as the displacement weight. Most
        # sections have constant alpha or no colors at all (white).
        channels=0
        if colors is not None:
            c=np.asarray(colors,dtype='u1')
            assert c.shape==(len(xyz),4)
            masks.append(c[:,0].tobytes())
            channels=1
            if not (c[:,3]==255).all():
                masks.append(c[:,3].tobytes())
                channels=2
        x,z,strength=profiles[key]['wind']
        delta=tr[:3,:3]@[x,0,z]*strength/1.11
        delta[2]*=-1
        assert np.linalg.norm(delta)<.5
        layout.append([str(key),len(xyz),channels,round(float(tr[:3,3].sum()),6),
                       *[round(float(v),7) for v in delta]])
    light=canopy_light(np.concatenate([xyz for _,_,xyz,_ in sections]))
    assert len(light)%2==0
    masks.append((light[::2] | (light[1::2]<<4)).tobytes())
    data=dict(profiles=profiles,sections=layout)
    (dest/'canopy.json').write_text(json.dumps(data,indent=2)+'\n')
    (dest/'canopy.bin').write_bytes(b''.join(masks))

def groups():
    grass=[]
    canopy=[]
    grouped=defaultdict(list)
    for o in objects.values():
        if o.type.name!='MeshFilter':continue
        m=o.read()
        go=objects[m.m_GameObject.m_PathID].read()
        if not go.m_IsActive:continue
        raw=next(objects[c.component.m_PathID].get_raw_data() for c in go.m_Component if objects[c.component.m_PathID].type.name=='MeshRenderer')
        if not raw[12]:continue
        keys=[unpack_from('<q',raw,124+j*12)[0] for j in range(unpack_from('<I',raw,116)[0])]
        mat=[material(k) for k in keys]
        if not mat:continue
        h=geometry(m.m_Mesh.m_PathID)
        if not h or np.abs(h.m_UV0).max()>15:continue
        tr=transform(go.m_Component[0].component.m_PathID)
        xyz=np.asarray(h.m_Vertices)[:,:3] @ tr[:3,:3].T+tr[:3,3]
        if mat[0]==ground_material:
            # Both submeshes use the same ground texture. Share their vertices.
            assert all(name==ground_material for name in mat)
            # This atlas is projected across all 16 tiles. UV0 folds back at
            # duplicates along tile borders and stretches the ground artwork.
            uv=(xyz[:,[0,2]]-[.07,.34])/111.5+.5
            grouped[ground_material].append((xyz,uv,np.concatenate(h.get_triangles())))
            continue
        for key,name,indices in zip(keys,mat,h.get_triangles()):
            if not name or not indices:continue
            grouped[name].append((xyz,np.asarray(h.m_UV0)[:,:2],np.asarray(indices)))
            if 'MYHDTree_' in name:
                assert not h.m_Normals
                canopy.append((key,h.m_Colors,xyz,tr))
            if 'MYHDFoliage' in name:
                leaf=asset(key).read()
                assert leaf.m_Shader.path_id==-7202594480069842405
                assert dict(leaf.m_SavedProperties.m_Floats)['_AlphaTest']==1
            if 'InteractiveGrass' in name:
                colors=np.asarray(h.m_Colors)
                assert colors.shape==(len(xyz),4) and not colors[:,1:3].any()
                # Keep the two authored channels in the same order as scene.bin.
                grass.append(colors[:,[0,3]].astype('u1'))
    return grouped,np.concatenate(grass),canopy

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

def terrain_texture(file,name,key):
    raw=source('terrain/'+file,key)
    # A 256px ASTC 4x4 texture and a 512px ASTC 8x8 texture both use
    # 65536 bytes. Get the layout from Texture2D, including mipmapped assets.
    matches=[]
    for ident,(label,_,kind) in assets.items():
        if label==name and kind==28:
            tex=asset(ident).read()
            if tex.m_StreamData.size==len(raw):matches.append((ident,tex))
    assert len(matches)==1,(name,key,len(raw))
    ident,tex=matches[0]
    w,h,fmt=tex.m_Width,tex.m_Height,tex.m_TextureFormat
    sources['terrain/'+file].update(width=w,height=h,format=fmt,texture='object:'+str(ident))
    if fmt==34:
        pixels=texture2ddecoder.decode_etc1(raw,w,h)
        image=Image.frombytes('RGBA',(w,h),pixels,'raw','BGRA')
    else:
        block={48:4,50:6,51:8}[fmt]
        image=astc(raw,w,h,(block,block))
    return image.transpose(Image.Transpose.FLIP_TOP_BOTTOM)

def export_water():
    # BakedWaterNoise is the only 256² RGB24 mip chain in builtin/0.
    # The DB pads its last byte. Check the mip relationship before export.
    file='terrain/water-normal.webp'
    ident=6746563121646821993
    tex=asset(ident).read()
    assert (tex.m_Name,tex.m_TextureFormat,tex.m_MipCount)==('BakedWaterNoise',3,9)
    w,h=tex.m_Width,tex.m_Height
    raw=source(file,'5850214b0a391e38')
    assert len(raw)==tex.m_StreamData.size+1
    pixels=np.frombuffer(raw,np.uint8)
    base=pixels[:w*h*3].reshape(h,w,3)
    small=pixels[w*h*3:w*h*15//4].reshape(h//2,w//2,3)
    assert np.abs(base.reshape(h//2,2,w//2,2,3).mean((1,3))-small).mean()<0.5
    sources[file].update(width=w,height=h,format=tex.m_TextureFormat,texture='object:'+str(ident))
    # Normal components vary by only a few byte values around neutral.
    Image.fromarray(base).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/file,lossless=True)

def save_terrain():
    dest=out/'terrain'
    dest.mkdir(exist_ok=True)
    mapping=json.loads(Path('tools/terrain-textures.json').read_text())
    base=terrain_texture('ground.webp','Center_texA_low','46da8b4154ecf8ab')
    base.convert('RGB').save(dest/'ground.webp',quality=96)
    for file,name,key in [('ground-hd.webp',ground_material,'7b0e2759495cf83c'),
                          ('sky.webp','PGD_M_MYHDSky_03_D','953e11e9a734b8f6')]:
        # Alpha on the ground is shader data, not coverage.
        terrain_texture(file,name,key).convert('RGB').save(dest/file,quality=92)
    batches=[]
    terrain,grass,canopy=groups()
    export_canopy(dest,canopy)
    (dest/'grass.bin').write_bytes(grass.tobytes())
    assert len(terrain[ground_material])==16
    with (dest/'scene.bin').open('wb') as stream:
        for name,parts in batches_by_size(terrain):
            if name==ground_material:
                key='ground'
            else:
                if name not in mapping:continue
                key=mapping[name]
                img=terrain_texture(key+'.webp',name,key)
                if name.startswith('Side'):img=img.convert('RGB')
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
            # Preserve sub-texel offsets on the 4096px ground atlas.
            uv_scale=16384 if name==ground_material else 2048
            packed=np.rint(v*[256,256,256,uv_scale,uv_scale])
            assert abs(packed).max()<32768, (name,abs(packed).max())
            indices=np.concatenate(triangles)
            assert indices.max()<n
            batches.append(dict(name=name,key=key,count=n,indices=indices.size))
            low=name.replace('_size_512','_size_256')
            if low!=name and low in mapping:
                file=mapping[low]+'.webp'
                terrain_texture(file,low,mapping[low]).convert('RGB').save(dest/file,quality=92)
                batches[-1]['low']=mapping[low]
            stream.write(packed.astype('<i2').tobytes())
            stream.write(indices.astype('<u2').tobytes())
    (dest/'scene.json').write_text(json.dumps(batches,indent=2)+'\n')
    export_water()
    export_brush()
    export_camera()
    export_walk()
    export_grass_mask()
    (out/'sources.json').write_text(json.dumps(sources,indent=2)+'\n')

if __name__=='__main__':
    export_field()
    save_terrain()
