#!/usr/bin/env python3
"""Decode packaged scene MonoBehaviours and transforms with exact type trees.
MonoScript identity uses the existing catalog's parsed leading name, avoiding
UnityPy fallback on absent MonoScript type trees. No native runtime is executed.
"""
import argparse,collections,hashlib,json,re,sqlite3
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);p.add_argument('--scene',action='append',default=[]);a=p.parse_args();enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');c=sqlite3.connect(a.volume/'catalog.sqlite');cache={};keys={}
def load(k):
 if k not in cache:
  env=UnityPy.load(str(a.volume/(k+'.bin')));attach_packaged_type_trees(env,trees);f=next(iter(env.files.values()));cache[k]=f;keys[id(f)]=k
 return cache[k]
def res(f,r):
 if not r['m_PathID']:return None,None
 ff=load(guid_key(f.externals[r['m_FileID']-1].guid))if r['m_FileID']else f
 return ff,ff.objects[r['m_PathID']]
def scriptname(f,r):
 if not r['m_PathID']:return None
 rows=c.execute("select file_key,name from objects where type='MonoScript' and path_id=?",(r['m_PathID'],)).fetchall()
 if len(rows)==1:return rows[0][1]
 return None
sources=a.scene or ['a52159d957e9f607','1cd66375ce632345'];reports=[]
for source in sources:
 root=load(source);sceneFiles={source}
 for ex in root.externals:
  key=guid_key(ex.guid)
  if key=='852a4b0a375f5cbc':continue
  if(a.volume/(key+'.bin')).exists():load(key);sceneFiles.add(key)
 report={'rootSourceKey':source,'sourceFiles':{},'monoBehaviours':[],'gameObjects':[],'transforms':[],'colliders':[],'errors':[]};counts=collections.Counter()
 for key in sorted(sceneFiles):
  f=load(key);report['sourceFiles'][key]={'sha256':hashlib.sha256((a.volume/(key+'.bin')).read_bytes()).hexdigest(),'objects':len(f.objects)}
  for obj in f.objects.values():
   if obj.type.name not in ['MonoBehaviour','GameObject','Transform'] and not obj.type.name.endswith('Collider'):continue
   try:
    data=obj.read_typetree();identity={'file_key':key,'path_id':obj.path_id}
    if obj.type.name=='MonoBehaviour':
     name=scriptname(f,data['m_Script']);counts[name]+=1;report['monoBehaviours'].append({**identity,'scriptName':name,'data':data})
    elif obj.type.name=='GameObject':report['gameObjects'].append({**identity,'data':data})
    elif obj.type.name=='Transform':report['transforms'].append({**identity,'data':data})
    else:report['colliders'].append({**identity,'type':obj.type.name,'data':data})
   except Exception as e:report['errors'].append({'file_key':key,'path_id':obj.path_id,'type':obj.type.name,'error':type(e).__name__+':'+str(e)[:200]})
 report['scriptCounts']=dict(counts);reports.append(report);print(source,'files',len(sceneFiles),'GO',len(report['gameObjects']),'transforms',len(report['transforms']),'mono',len(report['monoBehaviours']),'errors',len(report['errors']),flush=True);print(dict(counts),flush=True)
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(browser_safe({'authority':'shipped scene serialization defaults','scenes':reports,'limits':['No runtime camera overrides or gameplay mode selection measured.','Transforms are native Unity local coordinates and quaternions; world transforms need exact ancestry composition.']}),indent=2)+'\n')
