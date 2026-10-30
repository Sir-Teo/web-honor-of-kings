#!/usr/bin/env python3
"""Audit exact mage prefab child subtrees against native clip visibility paths."""
import hashlib,json
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees
from export_native_heroes import guid_key,browser_safe
root=Path(__file__).resolve().parents[2];v=Path('/Users/teodev/Developer/hok-reference/volume-0');enable_volume_variant();trees=load_packaged_type_trees(v/'7e9a5d098c1ae3fa.bin');cache={}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def load(k):
 if k not in cache:
  env=UnityPy.load(str(v/(k+'.bin')));attach_packaged_type_trees(env,trees);cache[k]=next(iter(env.files.values()))
 return cache[k]
def key(f):return next(k for k,g in cache.items()if g is f)
def resolve(f,r):
 tf=load(guid_key(f.externals[int(r['m_FileID'])-1].guid))if r['m_FileID']else f
 return tf,tf.objects[int(r['m_PathID'])]
idx=json.loads((root/'public/assets/native/entities/manifest.json').read_text());report={'schemaVersion':1,'templates':[],'limits':['Exact packaged prefab subtrees only; no dynamic runtime effect instantiation is inferred.','Clip property paths are relative to owning prefab root; absent targets remain unresolved and are never retargeted by leaf name.']}
for id,entry in idx['entities'].items():
 if 'wizard'not in id:continue
 folder=root/'public/assets/native/entities'/Path(entry['manifest']).parent;rigpath=root/'public/assets/native/entities'/entry['rig'];rig=json.loads(rigpath.read_text());rn=next(n for n in rig['nodes']if n['parent']==-1);f=load(rn['fileKey']);go=f.objects[int(rn['gameObjectId'])];gd=go.read_typetree();tr=[]
 for c in gd['m_Component']:
  cf,co=resolve(f,c['component'])
  if co.type.name=='Transform':tr.append((cf,co,''))
 assert len(tr)==1;nodes=[];seen=set()
 while tr:
  tf,to,path=tr.pop(0);identity=(key(tf),to.path_id);assert identity not in seen;seen.add(identity);td=to.read_typetree();gf,g=resolve(tf,td['m_GameObject']);gdata=g.read_typetree();components=[]
  for c in gdata['m_Component']:
   cf,co=resolve(gf,c['component']);components.append({'fileKey':key(cf),'pathId':str(co.path_id),'type':co.type.name,'data':co.read_typetree()if co.type.name in ['MeshFilter','MeshRenderer']else None})
  nodes.append({'path':path,'name':gdata['m_Name'],'gameObject':{'fileKey':key(gf),'pathId':str(g.path_id)},'transform':{'fileKey':key(tf),'pathId':str(to.path_id),'data':td},'active':gdata['m_IsActive'],'components':components})
  for child in td['m_Children']:
   cf,co=resolve(tf,child);cgf,cgo=resolve(cf,co.read_typetree()['m_GameObject']);name=cgo.read_typetree()['m_Name'];tr.append((cf,co,path+'/'+name if path else name))
 paths={n['path']:n for n in nodes};manifest=folder/'animations/manifest.json';clips=json.loads(manifest.read_text());properties=[]
 for clip in clips['clips']:
  if 'file'not in clip:continue
  cp=folder/'animations'/clip['file'];data=json.loads(cp.read_text())
  for track in data.get('property_tracks',[]):properties.append({'clip':clip['name'],'clipFile':str(cp.relative_to(root)),'clipSha256':sha(cp),'path':track['path'],'attribute':track['attribute'],'sampleCount':len(track['values']),'resolvedExactPath':track['path']in paths,'node':paths.get(track['path'],{}).get('gameObject')})
 row={'templateId':id,'root':{'fileKey':rn['fileKey'],'gameObjectPathId':rn['gameObjectId'],'transformPathId':rn['id']},'rigSha256':sha(rigpath),'sourceFiles':{k:sha(v/(k+'.bin'))for k in {n['gameObject']['fileKey']for n in nodes}},'nodes':nodes,'staticRenderers':[n['path']for n in nodes if any(c['type']=='MeshRenderer'for c in n['components'])],'skinnedRenderers':[n['path']for n in nodes if any(c['type']=='SkinnedMeshRenderer'for c in n['components'])],'propertyTracks':properties};report['templates'].append(row);print(id,'nodes',len(nodes),'static',row['staticRenderers'],'properties',len(properties),'resolved',sum(p['resolvedExactPath']for p in properties))
(root/'public/reference/native-entities/mage-accessory-audit.json').write_text(json.dumps(browser_safe(report),indent=2)+'\n')
