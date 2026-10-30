#!/usr/bin/env python3
"""Join exact registry (prefab file, root GameObject) to exported browser assets.
No filename similarity, camp/role heuristic, or runtime quality selection.
"""
import argparse,hashlib,json,re
from pathlib import Path
import UnityPy
from inventory_unity_volume import enable_volume_variant,load_packaged_type_trees,attach_packaged_type_trees


def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def join(volume,resources,manifest,output):
 enable_volume_variant();trees=load_packaged_type_trees(volume/'7e9a5d098c1ae3fa.bin');assets=json.loads(manifest.read_text())['entities'];lookup={};sources={}
 for id,asset in assets.items():
  root_refs=[]
  if asset.get('rig'):
   rp=manifest.parent/asset['rig'];rig=json.loads(rp.read_text());sources[str(rp)]=sha(rp)
   root_refs=[(n['fileKey'],n['gameObjectId'])for n in rig['nodes']if n['parent']<0]
  else:
   mp=manifest.parent/asset['manifest'];record=json.loads(mp.read_text());sources[str(mp)]=sha(mp)
   match=re.fullmatch(r'packaged static scene ([a-f0-9]{16})',record['variant']);assert match,record['variant'];key=match[1]
   env=UnityPy.load(str(volume/(key+'.bin')));attach_packaged_type_trees(env,trees);f=next(iter(env.files.values()))
   objects=[o for o in f.objects.values()if o.type.name=='GameObject'and o.read_typetree()['m_Name']==asset['source_prefab']];assert len(objects)==1,(id,len(objects));root_refs=[(key,str(objects[0].path_id))]
  assert len(root_refs)==1,(id,root_refs)
  identity=root_refs[0];assert identity not in lookup,('Duplicate exported root identity',identity)
  lookup[identity]={'templateId':id,'kind':asset['kind'],'sourcePrefab':asset['source_prefab'],'manifest':str(manifest.parent/asset['manifest']),'fileKey':identity[0],'rootGameObjectPathId':identity[1]}
 # Hero objects use the same exact root-identity join, with a separate namespace.
 for hero in ['arthur','angela','hou-yi']:
  rp=Path('public/assets/native/heroes')/(hero+'.rig.json');rig=json.loads(rp.read_text());sources[str(rp)]=sha(rp);roots=[n for n in rig['nodes']if n['parent']<0];assert len(roots)==1;n=roots[0];identity=(n['fileKey'],n['gameObjectId']);lookup[identity]={'templateId':hero,'kind':'hero','rig':str(rp),'fileKey':identity[0],'rootGameObjectPathId':identity[1]}
 data=json.loads(resources.read_text());rows=[]
 for actor in data['actorInfos']:
  if not actor['resolved']:continue
  slots=[]
  for slot in actor['lodSlots']:
   target=lookup.get((slot.get('fileKey'),slot.get('pathId')))
   slots.append({**slot,'exactRenderTemplate':target,'status':'exact registry root identity matches exported asset'if target else 'registry object not exported as a browser template'})
  rows.append({'logicalActorInfoPath':actor['logicalActorInfoPath'],'actorInfoKey':actor['computedFullKey'],'sourceSha256':actor['sourceSha256'],'actorName':actor['actorName'],'soundBanks':actor['soundBanks'],'lodSlots':slots,'selectedRuntimeLodSlot':None})
 out={'schemaVersion':1,'resourceLookupSha256':sha(resources),'entityManifestSha256':sha(manifest),'templateSources':sources,'actorInfos':rows,'limits':['Each exactRenderTemplate matches full registry file key AND root GameObject ID.','No runtime mode, LOD, skin, account camp flipping, or active quality setting is selected.','Registered higher-detail objects absent from package remain identified but unavailable; no fuzzy fallback.']}
 output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print('actorInfos',len(rows),'matchedLODslots',sum(s['exactRenderTemplate']is not None for r in rows for s in r['lodSlots']))

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('resources',type=Path);p.add_argument('manifest',type=Path);p.add_argument('output',type=Path);a=p.parse_args();join(a.volume,a.resources,a.manifest,a.output)
