#!/usr/bin/env python3
"""Preserve native secondary UV, color/mask, and tangent channels beside scene OBJ."""
import argparse,hashlib,json
from pathlib import Path
import UnityPy
from UnityPy.helpers.MeshHelper import MeshHandler
from UnityPy.streams import EndianBinaryReader
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import hash_bytes
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('scene',type=Path);a=p.parse_args();enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');cache={};j=json.loads((a.scene/'manifest.json').read_text());seen={};counts={'meshes':0,'uv1':0,'colors':0,'tangents':0}
def load(key):
 if key not in cache:
  e=UnityPy.load(str(a.volume/(key+'.bin')));attach_packaged_type_trees(e,trees);cache[key]=next(iter(e.files.values()))
 return cache[key]
def flatten(values):return [v for row in values for v in row]if values else None
for obj in j['objects']:
 identity=obj['file']
 if identity not in seen:
  src=obj['source'];f=load(src['file_key']);o=f.objects[int(src['path_id'])];mesh=o.parse_as_object();stream=mesh.m_StreamData
  if stream and stream.path:
   key=hash_bytes(('/'+stream.path.lower()).encode());raw=(a.volume/(key+'.bin')).read_bytes()
   if stream.offset+stream.size>len(raw):raise ValueError('Mesh stream extent exceeds source')
   f.environment.register_cab(Path(stream.path).name,EndianBinaryReader(raw,'<'))
  h=MeshHandler(mesh);h.process();channels={'uv1':flatten(h.m_UV1),'colors':flatten(h.m_Colors),'tangents':flatten(h.m_Tangents)}
  for name,width in [('uv1',2),('colors',4),('tangents',4)]:
   if channels[name]is not None:
    if len(channels[name])!=h.m_VertexCount*width:raise ValueError('Attribute vertex count differs: '+name)
    counts[name]+=1
  filename=Path(identity).stem+'.attributes.json';data={'schema':1,'source':src,'vertex_count':h.m_VertexCount,'channels':channels,'coordinates':'Original Unity channels in the exact OBJ vertex order. UV1 and colors do not reflect; tangent XYZ/W conversion must follow the renderer coordinate reflection.','limits':['Vertex colors may encode wind/mask data rather than visible RGB; follow the native shader.']};target=a.scene/filename;target.write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n');seen[identity]={'file':filename,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()};counts['meshes']+=1
 obj['attributes']=seen[identity]
(a.scene/'manifest.json').write_text(json.dumps(j,separators=(',',':'))+'\n');full=a.scene/'native-map.json'
if full.exists():
 d=json.loads(full.read_text())
 for obj in d['objects']:obj['attributes']=seen[obj['file']]
 full.write_text(json.dumps(d,indent=2)+'\n')
print(counts)
