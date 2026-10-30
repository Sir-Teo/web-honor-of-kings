#!/usr/bin/env python3
"""Recover serialized camera settings and ancestor transforms without runtime claims."""
import argparse,hashlib,json,sqlite3
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);a=p.parse_args();enable_volume_variant();trees=load_packaged_type_trees(a.volume/'7e9a5d098c1ae3fa.bin');cache={};c=sqlite3.connect(a.volume/'catalog.sqlite')
def load(k):
 if k not in cache:
  e=UnityPy.load(str(a.volume/(k+'.bin')));attach_packaged_type_trees(e,trees);cache[k]=next(iter(e.files.values()))
 return cache[k]
def res(f,r):
 if not r['m_PathID']:return None,None
 ff=load(guid_key(f.externals[r['m_FileID']-1].guid))if r['m_FileID']else f
 return ff,ff.objects[r['m_PathID']]
rows=[];errors=[]
for key,pid in c.execute("select file_key,path_id from objects where type='Camera'"):
 try:
  f=load(key);o=f.objects[pid];d=o.read_typetree();gf,go=res(f,d['m_GameObject']);gd=go.read_typetree();chain=[];components=[]
  for co in gd['m_Component']:
   cf,obj=res(gf,co['component'])
   if obj.type.name=='Transform':
    td=obj.read_typetree()
    while True:
     nf,no=res(cf,td['m_GameObject']);chain.append({'name':no.read_typetree()['m_Name'],'transform':td})
     if not td['m_Father']['m_PathID']:break
     cf,obj=res(cf,td['m_Father']);td=obj.read_typetree()
   elif obj.type.name=='MonoBehaviour':
    try:
     md=obj.read_typetree();sf,so=res(cf,md['m_Script']);components.append({'script':so.read_typetree()['m_ClassName'],'data':md})
    except Exception as err:components.append({'path_id':obj.path_id,'error':type(err).__name__+':'+str(err)[:200]})
  rows.append({'source':{'file_key':key,'path_id':pid,'sha256':hashlib.sha256((a.volume/(key+'.bin')).read_bytes()).hexdigest()},'name':gd['m_Name'],'camera':d,'transform_chain':chain,'components':components})
 except Exception as e:errors.append({'file_key':key,'path_id':pid,'error':type(e).__name__+':'+str(e)[:200]})
a.output.write_text(json.dumps(browser_safe({'cameras':rows,'errors':errors,'limits':['Serialized prefab/scene defaults only. Runtime camera controller overrides remain unmeasured.']}),indent=2,default=str)+'\n');print('cameras',len(rows),'errors',len(errors));print([(r['name'],r['camera'].get('field of view'),r['source']['file_key'])for r in rows])
