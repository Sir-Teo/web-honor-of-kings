#!/usr/bin/env python3
"""Export the packaged LOW valley terrain chunks, atlas, and exact transforms."""
import argparse,hashlib,json,re
from pathlib import Path
import UnityPy
from UnityPy.export.MeshExporter import export_mesh_obj
from UnityPy.export.Texture2DConverter import parse_image_data
from UnityPy.helpers.MeshHelper import MeshHandler
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,hash_bytes,browser_safe

def export(volume,filters,output,all_objects=False,source_key='b4656865e637bd37'):
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');cache={};output.mkdir(parents=True,exist_ok=True);materials={};objects=[]
 def load(k):
  if k not in cache:
   e=UnityPy.load(str(volume/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
  return cache[k]
 def res(a,r):
  if not r['m_PathID']:return None,None
  f=load(guid_key(a.externals[r['m_FileID']-1].guid))if r['m_FileID']else a
  return f,f.objects[r['m_PathID']]
 def key(f):return next(k for k,v in cache.items()if v is f)
 def source(f,o):return {'file_key':key(f),'file_sha256':hashlib.sha256((volume/(key(f)+'.bin')).read_bytes()).hexdigest(),'path_id':o.path_id}
 rows=[r for r in json.loads(filters.read_text())if r['file_key']==source_key]
 if all_objects:
  main=load(source_key);rows=[{'file_key':source_key,'path_id':o.path_id,'filter':o.read_typetree()}for o in main.objects.values()if o.type.name=='MeshFilter']
 for row in rows:
  a=load(row['file_key']);mf,mo=res(a,row['filter']['m_Mesh']);mesh=mo.parse_as_object();stream=mesh.m_StreamData;meshstream=None
  if stream and stream.path:
   from UnityPy.streams import EndianBinaryReader
   streamkey=hash_bytes(('/'+stream.path.lower()).encode());raw=(volume/(streamkey+'.bin')).read_bytes()
   if stream.offset+stream.size>len(raw):raise ValueError('Mesh stream extent exceeds source')
   mf.environment.register_cab(Path(stream.path).name,EndianBinaryReader(raw,'<'));meshstream={'key':streamkey,'sha256':hashlib.sha256(raw).hexdigest(),'offset':stream.offset,'size':stream.size}
  gf,go=res(a,row['filter']['m_GameObject']);game=go.read_typetree();rd=None;trans=None
  for co in game['m_Component']:
   f,o=res(gf,co['component'])
   if o.type.name=='MeshRenderer':rf,rd=f,o.read_typetree()
   if o.type.name=='Transform':tf,trans=f,o.read_typetree()
  if rd is None:raise ValueError('Missing mesh renderer')
  names=[]
  for ref in rd['m_Materials']:
   f,o=res(rf,ref);d=o.read_typetree();name=d['m_Name']+('-'+key(f)if all_objects else '');names.append(name)
   if name in materials:continue
   item={'source':source(f,o),'data':d,'textures':[]}
   for slot,env in d['m_SavedProperties']['m_TexEnvs']:
    if not env['m_Texture']['m_PathID']:continue
    itf,ito=res(f,env['m_Texture']);td=ito.read_typetree();stream=td['m_StreamData'];streamkey=hash_bytes(('/'+stream['path'].replace('\\','/').lower()).encode())if stream['path']else None;raw=(volume/(streamkey+'.bin')).read_bytes()if streamkey else td['image data'];start=stream['offset']if streamkey else 0;end=start+stream['size']if streamkey else len(raw)
    if end>len(raw):raise ValueError('Texture source too short')
    image=parse_image_data(raw[start:end],td['m_Width'],td['m_Height'],td['m_TextureFormat'],(2022,3,0,0),13,None,True);filename=re.sub(r'[^A-Za-z0-9_.-]','_',td['m_Name'])+('-'+key(itf)if all_objects else '')+'.png';image.save(output/filename)
    item['textures'].append({'slot':slot,'scale':env['m_Scale'],'offset':env['m_Offset'],'source':source(itf,ito),'data':td,'file':filename,'sha256':hashlib.sha256((output/filename).read_bytes()).hexdigest(),'stream_key':streamkey,'stream_sha256':hashlib.sha256(raw).hexdigest()})
   materials[name]=item
  chain=[];current=trans;f=tf
  while current:
   ff,oo=res(f,current['m_GameObject']);chain.append({'name':oo.read_typetree()['m_Name'],'transform':current})
   if not current['m_Father']['m_PathID']:break
   f,o=res(f,current['m_Father']);current=o.read_typetree()
  text=export_mesh_obj(mesh);filename=re.sub(r'[^A-Za-z0-9_.-]','_',mesh.m_Name)+('-'+key(mf)if all_objects else '')+'.obj';(output/filename).write_text(text);handler=MeshHandler(mesh);handler.process()
  objects.append({'name':mesh.m_Name,'instance_name':game['m_Name'],'filter_path_id':row['path_id'],'file':filename,'sha256':hashlib.sha256(text.encode()).hexdigest(),'source':source(mf,mo),'mesh_stream':meshstream,'vertex_count':handler.m_VertexCount,'submesh_triangle_counts':[len(t)for t in handler.get_triangles()],'materials':names,'renderer':rd,'transform_chain':chain,'unity_bbox':[[min(v[i]for v in handler.m_Vertices),max(v[i]for v in handler.m_Vertices)]for i in range(3)]})
 report={'variant':'packaged static scene '+source_key,'objects':objects,'materials':materials,'limits':['Contains static scene meshes only; animated characters, collisions, navigation, and gameplay entity spawns require separate recovery.'if all_objects else 'Terrain chunks only; props, structures, collision, navmesh and placements require separate recovery.','OBJ mirrors X and face winding; transform_chain retains original Unity transforms.','Native water shader behavior is not implemented by OBJ/PNG export.']};(output/'native-map.json').write_text(json.dumps(browser_safe(report),indent=2,default=lambda b:{'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}if isinstance(b,bytes)else str(b))+'\n');print('chunks',len(objects),'materials',list(materials),'textures',[(t['file'],t['data']['m_Width'],t['data']['m_Height'])for m in materials.values()for t in m['textures']])
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('filters',type=Path);p.add_argument('output',type=Path);p.add_argument('--all-objects',action='store_true');p.add_argument('--source-file',default='b4656865e637bd37');a=p.parse_args();export(a.volume,a.filters,a.output,a.all_objects,a.source_file)
