#!/usr/bin/env python3
"""Package every renderer of exact jungleLOD4 roots; isolated manifest, no shared edits."""
from pathlib import Path
import argparse,json,hashlib,sys,shutil,struct
import lz4.block
from UnityPy.helpers import TypeTreeHelper as H
from UnityPy.streams import EndianBinaryReader
from UnityPy.export.ShaderConverter import ShaderSubProgram
import UnityPy
from UnityPy.helpers.MeshHelper import MeshHandler
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
from prepare_browser_rigs import prepare
sha=lambda b:hashlib.sha256(b).hexdigest()
def package(volume,inventoryPath,work,destination):
 if(destination/'manifest.json').exists():assert json.loads((destination/'manifest.json').read_bytes())['authority']=='Exact original jungle cfg+difficulty→ActorInfo→selectedLOD4; complete renderer pieces, isolated subtree.','Refuse replacing unrelated manifest'
 work.mkdir(parents=True,exist_ok=True);destination.mkdir(parents=True,exist_ok=True);inv=json.loads(inventoryPath.read_bytes());enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={};rigRows=[];manifests={}
 def load(k):
  if k not in cache:
   env=UnityPy.load(str(volume/(k+'.bin')));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
  return cache[k]
 def resolve(f,r):
  if not int(r['m_PathID']):return None,None
  ff=load(guid_key(f.externals[int(r['m_FileID'])-1].guid))if r['m_FileID']else f
  return ff,ff.objects[int(r['m_PathID'])]
 def key(f):return next(k for k,v in cache.items()if v is f)
 shaderCache={}
 def shader(f,ref):
  sf,so=resolve(f,ref);identity=(key(sf),so.path_id)
  if identity not in shaderCache:
   so.reset();H.read_typetree_boost=None;config=H.TypeTreeConfig(True,sf,False);prefix={n.m_Name:H.read_value(n,so.reader,config)for n in so.serialized_type.node.m_Children[:2]};form=prefix['m_ParsedForm']
   result=dict(source=dict(fileKey=key(sf),pathId=str(so.path_id),sha256=sha((volume/(key(sf)+'.bin')).read_bytes())),name=form['m_Name'],passes=[dict(subshaderIndex=si,passIndex=pi,subshaderTags=sub['m_Tags'],name=pas['m_Name'],state=pas['m_State'],tags=pas['m_Tags'])for si,sub in enumerate(form['m_SubShaders'])for pi,pas in enumerate(sub['m_Passes'])],keywordNames=form['m_KeywordNames'])
   if identity==('90c06b5002568f3e',6525344282585980407):
    r=so.reader;platforms=r.read_u_int_array();offsets=r.read_u_int_array();cs=r.read_u_int_array();ds=r.read_u_int_array();blob=r.read_bytes(r.read_int());r.align_stream();assert platforms==(9,)
    dictionary=lz4.block.decompress(blob[offsets[0]:offsets[0]+cs[0]],uncompressed_size=ds[0]);arrays=[]
    for _ in range(3):assert r.read_int()==1;arrays.append(r.read_u_int_array())
    blob=r.read_bytes(r.read_int());segments=[lz4.block.decompress(blob[x:x+y],uncompressed_size=z,dict=dictionary)for x,y,z in zip(*arrays)];table=segments[0];programs=[]
    for i in range(struct.unpack_from('<I',table)[0]):
     offset,length,segment=struct.unpack_from('<3I',table,4+i*12);raw=segments[segment][offset:offset+length];assert len(raw)==length
     if struct.unpack_from('<II',raw)[1]==4:
      sub=ShaderSubProgram(EndianBinaryReader(raw,endian='<'));programs.append(dict(blobIndex=i,code=bytes(sub.m_ProgramCode).decode(),sha256=sha(bytes(sub.m_ProgramCode))))
    assert len(programs)==1;result['programs']=programs
   shaderCache[identity]=result
  return shaderCache[identity]
 def describe(f,o):return dict(file_key=key(f),file_sha256=sha((volume/(key(f)+'.bin')).read_bytes()),path_id=o.path_id,type=o.type.name,data=o.read_typetree())
 for model in inv['models']:
  folder=destination/'models'/model['id'];folder.mkdir(parents=True,exist_ok=True);materials={};objects=[]
  for r in model['renderers']:
   f=load(r['fileKey']);ro=f.objects[int(r['pathId'])];rd=ro.read_typetree();assert browser_safe(rd)==r['renderer'];mf=load(r['meshFileKey']);mo=mf.objects[int(r['meshPathId'])];mesh=mo.parse_as_object();handler=MeshHandler(mesh);handler.process();obj=mesh.export();objFile=r['id']+'.obj';(folder/objFile).write_text(obj);(work/objFile).write_text(obj);names=[];materialRecords=[]
   for slot,ref in enumerate(rd['m_Materials']):
    ma,ao=resolve(f,ref);assert ao is not None,'Null material must not be silently substituted';m=describe(ma,ao);d=m['data'];mid=m['file_key']+'-'+str(m['path_id']);names.append(mid);textures=[]
    for name,env in d['m_SavedProperties']['m_TexEnvs']:
     if not int(env['m_Texture']['m_PathID']):continue
     tf,to=resolve(ma,env['m_Texture']);td=to.read_typetree();stream=td.get('m_StreamData');sourceBytes=None;streamKey=None
     if stream and stream['path']:
      streamKey=guid_key(('/'+stream['path'].replace('\\','/').lower()).encode());sourceBytes=(volume/(streamKey+'.bin')).read_bytes();start=stream['offset'];end=start+stream['size'];assert 0<=start<end<=len(sourceBytes);data=sourceBytes[start:end]
     else:
      data=td.get('image data',td.get('m_ImageData'));assert data is not None and len(data)>0,('Unresolved image bytes',key(tf),to.path_id)
     from UnityPy.export.Texture2DConverter import parse_image_data
     image=parse_image_data(bytes(data),td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True)
     filename=key(tf)+'-'+str(to.path_id)+'.png';image.save(folder/filename)
     textures.append(dict(slot=name,scale=env['m_Scale'],offset=env['m_Offset'],file=filename,sha256=sha((folder/filename).read_bytes()),width=td['m_Width'],height=td['m_Height'],source=dict(fileKey=key(tf),pathId=str(to.path_id),fileSha256=sha((volume/(key(tf)+'.bin')).read_bytes()),streamKey=streamKey,streamSha256=sha(sourceBytes)if sourceBytes is not None else None)))
    material=dict(name=d['m_Name'],source=dict(fileKey=m['file_key'],pathId=str(m['path_id']),sha256=m['file_sha256']),shader=d['m_Shader'],shaderSource=shader(ma,d['m_Shader']),renderQueue=d['m_CustomRenderQueue'],disabledShaderPasses=d['disabledShaderPasses'],validKeywords=d.get('m_ValidKeywords',[]),invalidKeywords=d.get('m_InvalidKeywords',[]),doubleSidedGI=d.get('m_DoubleSidedGI'),floats=dict(d['m_SavedProperties']['m_Floats']),colors=dict(d['m_SavedProperties']['m_Colors']),textures=textures)
    if mid in materials:assert materials[mid]==material
    else:materials[mid]=material
    materialRecords.append(m)
   hierarchy={n['fileKey']+':'+n['pathId']:dict(file_key=n['fileKey'],path_id=n['pathId'],name=n['name'],transform=n['transform'])for n in model['nodes']}
   # Complete model hierarchy is shared by pieces, but each renderer retains its own mesh/bone arrays.
   rig=None
   if r['type']=='SkinnedMeshRenderer':
    rig=r['id']+'.rig.json';rigRows.append(dict(hero=r['id'],mesh=describe(mf,mo),renderer=dict(key=r['fileKey'],path_id=r['pathId'],renderer=rd),materials=materialRecords,hierarchy=hierarchy,hierarchy_scope='Complete Transform subtree of the exact LOD4 prefab',hierarchy_source_files=sorted({n['fileKey']for n in model['nodes']}),obj_sha256=sha(obj.encode()),vertex_count=handler.m_VertexCount,triangle_count=sum(len(t)for t in handler.get_triangles()),decoded_bone_indices=handler.m_BoneIndices,decoded_bone_weights=handler.m_BoneWeights))
   transform=next(n for n in model['nodes']if n['fileKey']==r['transformFileKey']and n['pathId']==r['transformPathId']);chain=[];current=transform;byid={n['pathId']:n for n in model['nodes']}
   while True:
    d=current['transform'];chain.append(dict(name=current['name'],position=d['m_LocalPosition'],rotation=d['m_LocalRotation'],scale=d['m_LocalScale'],source=dict(fileKey=current['fileKey'],pathId=current['pathId']),activeSelf=current['activeSelf']))
    if not int(d['m_Father']['m_PathID']):break
    current=byid[str(d['m_Father']['m_PathID'])]
   submeshes=[len(t)for t in handler.get_triangles()];assert len(submeshes)<=len(names),(r['id'],'fewer materials than source submeshes')
   objects.append(dict(id=r['id'],name=mo.read_typetree()['m_Name'],instance_name=transform['name'],rendererType=r['type'],file=objFile,sha256=sha(obj.encode()),rig=rig,source=dict(meshFileKey=r['meshFileKey'],meshPathId=r['meshPathId'],meshFileSha256=sha((volume/(r['meshFileKey']+'.bin')).read_bytes()),rendererFileKey=r['fileKey'],rendererPathId=r['pathId']),vertex_count=handler.m_VertexCount,submesh_triangle_counts=submeshes,materials=names,enabled=rd['m_Enabled'],activeInSerializedHierarchy=all(x['activeSelf']for x in chain),transform_chain=chain))
  manifest=dict(schema=2,modelId=model['id'],sourceLod4=model['lod4'],rootName=model['rootName'],objects=objects,materials=materials,animations='animations/manifest.json',limits=['Every inventoried renderer is retained, including static shadow and skinned effect pieces.','Each skinned object has its own rig sharing complete source hierarchy; do not discard later renderers.','TexturePNG is source decode with existing reflected-X mesh/rig convention. Native shader/controller/culling/VFX behavior is not recreated here.'])
  (folder/'manifest.json').write_text(json.dumps(browser_safe(manifest),separators=(',',':'))+'\n');manifests[model['id']]=dict(manifest='models/'+model['id']+'/manifest.json',rendererCount=len(objects),skinnedRendererCount=sum(o['rig']is not None for o in objects),staticRendererCount=sum(o['rig']is None for o in objects))
  print(model['rootName'],'renderers',len(objects),'materials',len(materials),flush=True)
 src=work/'native-materials.json';src.write_text(json.dumps(browser_safe(dict(heroes=rigRows)),separators=(',',':'),default=str)+'\n');prepare(src,work)
 for model in inv['models']:
  for r in model['renderers']:
   if r['type']=='SkinnedMeshRenderer':
    source=work/(r['id']+'.rig.json');rig=json.loads(source.read_bytes());nodeFlags={(n['fileKey'],n['pathId']):n['activeSelf']for n in model['nodes']}
    for node in rig['nodes']:node['activeSelf']=nodeFlags[node['fileKey'],node['id']]
    (destination/'models'/model['id']/(r['id']+'.rig.json')).write_text(json.dumps(rig,separators=(',',':'))+'\n')
 index=dict(schemaVersion=1,authority='Exact original jungle cfg+difficulty→ActorInfo→selectedLOD4; complete renderer pieces, isolated subtree.',inventorySha256=sha(inventoryPath.read_bytes()),cfgDifficulty=inv['cfgDifficulty'],models=manifests,unresolved=inv['unresolved'],limits=['Animations filled by exact component/controller clip exporter; no gameplay state arbitration inferred.','No shared entity manifest/Game/view edits.'])
 (destination/'manifest.json').write_text(json.dumps(browser_safe(index),indent=2)+'\n');return index
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--volume',type=Path,default=Path('/Users/teodev/Developer/hok-reference/volume-0'));p.add_argument('--inventory',type=Path,required=True);p.add_argument('--work',type=Path,required=True);p.add_argument('--destination',type=Path,default=Path('public/assets/native/jungle'));a=p.parse_args();package(a.volume,a.inventory,a.work,a.destination)
