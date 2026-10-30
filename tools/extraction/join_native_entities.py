#!/usr/bin/env python3
"""Join packaged scene camps/waves to candidate metadata-derived entity tables.
No assumed current mode, difficulty fallback, or ActorInfo-to-model substitution.
"""
import argparse,hashlib,json
from pathlib import Path


def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def join(scene_path,spatial_path,entity_path,wave_path,output,localized_path=None,render_bindings_path=None):
 scenes=json.loads(scene_path.read_text())['scenes'];spatial=json.loads(spatial_path.read_text())['scenes'];tables=json.loads(entity_path.read_text());wave_table=json.loads(wave_path.read_text())['ResSoldierWaveInfo']
 waves={x['dwSoldierWaveID']:x for x in wave_table['rows']};monster=tables['ResMonsterCfgInfo'];organ=tables['ResOrganCfgInfo']
 labels={};label_source=None
 render_lookup={}
 if render_bindings_path:
  for actor in json.loads(render_bindings_path.read_text())['actorInfos']:
   render_lookup[actor['logicalActorInfoPath']]={'actorInfoPath':actor['logicalActorInfoPath'],'actorInfoKey':actor['actorInfoKey'],'lodSlots':[{'index':s['index'],'registryResolved':s['resolved'],'fileKey':s.get('fileKey'),'rootGameObjectPathId':s.get('pathId'),'packageObjectAvailable':s.get('packageObjectAvailable',False),'template':s['exactRenderTemplate']}for s in actor['lodSlots']],'selectedRuntimeLodSlot':None}
 if localized_path:
  localized=json.loads(localized_path.read_text());assert localized['rawTableSha256']==sha(entity_path)
  label_source={'path':str(localized_path),'sha256':sha(localized_path),'languageSource':localized['languageSource']}
  for table in localized['tables'].values():
   for row in table['rows']:
    label=row['strIdName']
    if label.get('text'):
     if label['idHex'] in labels:assert labels[label['idHex']]==label
     labels[label['idHex']]=label
 def entity_rows(table,id):
  return [{'cfgId':r['iCfgID'],'difficulty':r['iDifficultyLevel'],'nameId':r['strIdName'],'localizedName':labels.get(r['strIdName']['idHex']),'actorInfo':r['strIdCharacterInfo'],'soldierType':r.get('bSoldierType'),'organType':r.get('bOrganType'),'exactRenderTemplate':render_lookup.get(r['strIdCharacterInfo'].get('text'))}for r in table['rows']if r['iCfgID']==id]
 results=[]
 for scene,points in zip(scenes,spatial):
  assert scene['rootSourceKey']==points['rootSourceKey'];regions=[];reachable={};todo=[]
  for item in scene['monoBehaviours']:
   if item['scriptName']!='SoldierRegion':continue
   d=item['data'];regions.append({'componentPathId':item['path_id'],'camp':d['CampType'],'waveId':d['WaveID'],'routeId':d['RouteID'],'uid':d['uid'],'difficultyWaveIds':d['DifficultyWaveIDs'],'specialDifficultyWaveIds':d['SpecialDifficultyWaveIDs']});todo.append(d['WaveID'])
  while todo:
   id=todo.pop()
   if not id or id in reachable:continue
   assert id in waves,('Unresolved wave',id);r=waves[id];elements=r['astNormalSoldierInfo_bytes']['elements'];soldiers=[]
   for element in elements:
    if not element['dwSoldierNum']:continue
    matches=entity_rows(monster,element['dwSoldierID']);assert matches,('Unresolved soldier config',element['dwSoldierID'])
    soldiers.append({**element,'monsterRows':matches})
   branches=r['astBranchWaves_bytes']['elements'];nextid=r['dwNextSoldierWaveID'];todo.extend([nextid,*[b['dwBranchWaveID']for b in branches]])
   reachable[id]={'waveId':id,'camp':r['bCamp'],'routeType':r['bRouteType'],'nextWaveId':nextid,'repeatNum':r['dwRepeatNum'],'repeatTimeTick':r['dwRepeatTimeTick'],'startWaitTick':r['dwStartWatiTick'],'intervalTick':r['dwIntervalTick'],'spawnInterval':r['iSpawnInterval'],'branches':branches,'soldiers':soldiers}
  for r in regions:assert reachable[r['waveId']]['camp']==r['camp'],('Scene/table camp mismatch',r)
  actors=[]
  for actor in points['actorConfigs']:
   d=actor['data'];matches=entity_rows(organ,d['ConfigID'])if d['ActorType']==2 else []
   assert matches or d['ActorType']!=2,('Unresolved structure config',d['ConfigID'])
   actor_paths={r['actorInfo'].get('text')for r in matches}
   binding=render_lookup.get(next(iter(actor_paths)))if len(actor_paths)==1 else None
   actors.append({'componentPathId':actor['path_id'],'actorType':d['ActorType'],'cfgId':d['ConfigID'],'camp':d['CmpType'],'name':actor['spatial']['name'],'position':actor['spatial']['worldPosition'],'organPosition':d['theOrganPos'],'organBranch':d['theOrganBranch'],'battleOrder':d['BattleOrder'],'dependsOn':d['BattleOrderDepend'],'activeSelf':actor['spatial']['activeSelf'],'organRows':matches,'exactRenderTemplate':binding})
  results.append({'sourceKey':scene['rootSourceKey'],'sourceFiles':scene['sourceFiles'],'soldierRegions':regions,'reachableWaves':[reachable[k]for k in sorted(reachable)],'actors':actors})
 def src(table):return {k:table[k]for k in ['sourceKey','sourceSha256','recordCount','recordSize','schemaIdentity']}
 out={'schemaVersion':1,'authority':'shipped scene field IDs joined to metadata-derived candidate native table layouts','sourceFiles':{str(p):sha(p)for p in [scene_path,spatial_path,entity_path,wave_path]},'tables':{'monster':src(monster),'organ':src(organ),'wave':src(wave_table)},'scenes':results,'limits':['Named native loader association of candidate TDR tables remains unverified; exact layout, IDs and static-string bounds are validated.','Serialized primary/alternative scene selection is not live active-mode observation.','Difficulty rows remain explicit; none is silently selected.','ActorInfo path to exact packaged prefab/LOD/material variant is unresolved; no renderTemplate is selected by filename similarity.','Blue/Red family names are literal source path labels; account-side camp flipping is unobserved.','Tick units and wave transition runtime semantics are not inferred from numeric values.']}
 out['localizationSource']=label_source
 if render_bindings_path:
  out['renderBindingSource']={'path':str(render_bindings_path),'sha256':sha(render_bindings_path)}
  out['limits']=[s for s in out['limits']if not s.startswith('ActorInfo path to exact')]
  out['limits'].append('ActorInfo and prefab root identities are joined to exported templates; runtime LOD/skin selection remains explicit and unselected.')
 output.parent.mkdir(parents=True,exist_ok=True);output.write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n');print([(r['sourceKey'],len(r['soldierRegions']),len(r['reachableWaves']),len(r['actors']))for r in results])

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('recovered',type=Path);p.add_argument('output',type=Path);p.add_argument('--localized',type=Path);p.add_argument('--render-bindings',type=Path);a=p.parse_args();r=a.recovered;join(r/'native-scene-config.json',r/'native-scene-spatial-summary.json',r/'entity-tdr-rows.json',r/'wave-tdr-rows.json',a.output,a.localized,a.render_bindings)
