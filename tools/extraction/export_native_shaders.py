#!/usr/bin/env python3
"""Decode packaged shader GLSL from the observed flat platform-array variant."""
import argparse,hashlib,json,re
from pathlib import Path
import UnityPy,lz4.block
from UnityPy.helpers import TypeTreeHelper as H
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('map_manifest',type=Path);p.add_argument('output',type=Path);a=p.parse_args();a.output.mkdir(exist_ok=True,parents=True);enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');H.read_typetree_boost=None;cache={};report=[];errors=[]
def load(k):
 if k not in cache:
  e=UnityPy.load(str(a.volume/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
 return cache[k]
materials=json.loads(a.map_manifest.read_text())['materials'];refs={}
for name,m in materials.items():
 f=load(m['source']['file_key']);r=m['shader'];key=guid_key(f.externals[r['m_FileID']-1].guid)if r['m_FileID']else m['source']['file_key'];refs.setdefault((key,int(r['m_PathID'])),[]).append(name)
for (key,pid),names in refs.items():
 try:
  f=load(key);o=f.objects[pid];o.reset();config=H.TypeTreeConfig(True,f,False);base={}
  for node in o.serialized_type.node.m_Children[:2]:base[node.m_Name]=H.read_value(node,o.reader,config)
  reader=o.reader;platforms=reader.read_u_int_array();offsets=reader.read_u_int_array();compressed=reader.read_u_int_array();decompressed=reader.read_u_int_array();blob=reader.read_bytes(reader.read_int())
  if not len(platforms)==len(offsets)==len(compressed)==len(decompressed):raise ValueError('Unsupported platform-array shape')
  programs=[]
  for i,platform in enumerate(platforms):
   start=offsets[i];end=start+compressed[i]
   if end>len(blob):raise ValueError('Program exceeds compressed blob')
   raw=lz4.block.decompress(blob[start:end],uncompressed_size=decompressed[i]);filename=key+'-'+str(platform)+'.glsl.txt';strings=re.findall(rb'[\x09\x0a\x0d\x20-\x7e]{80,}',raw);text='\n\n'.join(s.decode()for s in strings);(a.output/filename).write_text(text)
   programs.append({'platform':platform,'file':filename,'decoded_bytes':len(raw),'decoded_sha256':hashlib.sha256(raw).hexdigest(),'text_sha256':hashlib.sha256(text.encode()).hexdigest()})
  report.append({'file_key':key,'path_id':pid,'source_sha256':hashlib.sha256((a.volume/(key+'.bin')).read_bytes()).hexdigest(),'shader_name':base['m_ParsedForm']['m_Name'],'materials':names,'properties':base['m_ParsedForm']['m_PropInfo'],'programs':programs});print(key,base['m_ParsedForm']['m_Name'],len(programs),flush=True)
 except Exception as e:errors.append({'file_key':key,'path_id':pid,'materials':names,'error':type(e).__name__+':'+str(e)[:200]})
(a.output/'manifest.json').write_text(json.dumps(browser_safe({'shaders':report,'errors':errors}),indent=2)+'\n');print('shaders',len(report),'errors',errors)
