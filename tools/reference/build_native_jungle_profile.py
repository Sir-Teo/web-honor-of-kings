#!/usr/bin/env python3
"""Exact selected-scene neutral spawn records; no runtime scheduler admission."""
import hashlib,json,struct,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(ROOT/'tools/extraction'))
from resolve_actorinfo_resources import resolve
from build_native_structure_profile import compose,mul

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def build():
 folder=ROOT/'public/reference/native-entities';scene_path=REF/'recovered/native-scene-config.json';spatial_path=REF/'recovered/native-scene-spatial-summary.json';rows_path=REF/'localization/localized-entity-tables.json'
 scene_key=json.loads((ROOT/'public/reference/native-scene/config.json').read_text())['source']['sceneFileKey']
 scene=next(s for s in json.loads(scene_path.read_text())['scenes']if s['rootSourceKey']==scene_key);spatial=next(s for s in json.loads(spatial_path.read_text())['scenes']if s['rootSourceKey']==scene_key)
 components={m['path_id']:m for m in scene['monoBehaviours']};gos={g['path_id']:g for g in scene['gameObjects']};trs={t['path_id']:t for t in scene['transforms']};bygo={t['data']['m_GameObject']['m_PathID']:t for t in scene['transforms']}
 table=json.loads(rows_path.read_text())['tables']['ResMonsterCfgInfo'];rows=table['rows'];spawn=spatial['spawnConfigs'];paths=set()
 for p in spawn:
  d=p['data'];ss=d.get('SpawnerList',[d['Spawner']]if'Spawner'in d else[])
  for s in ss:
   meta=s['TheActorMeta']
   if meta['ActorType']==1:
    matches=[r for r in rows if r['iCfgID']==meta['ConfigId']];assert matches
    paths.update(r['strIdCharacterInfo']['text']for r in matches)
 resources=folder/'jungle-resource-bindings.json'
 resolve(REF/'volume-0',folder/'entity-bindings.json','/RawAssets/Shared/','Shared/',ROOT/'public/reference/native-actorinfo/resource-path-proof.json',resources,paths)
 resource={a['logicalActorInfoPath']:a for a in json.loads(resources.read_text())['actorInfos']}
 cache={}
 def world(pid):
  if pid not in cache:
   t=trs[pid]['data'];m=compose(t);parent=t['m_Father']['m_PathID'];cache[pid]=mul(world(parent),m)if parent!='0'else m
  return cache[pid]
 out=[];details=[];excluded=[]
 for p in spawn:
  d=p['data'];ss=d.get('SpawnerList',[d['Spawner']]if'Spawner'in d else[])
  if not any(s['TheActorMeta']['ActorType']==1 for s in ss):excluded.append({'componentPathId':p['path_id'],'uid':d['uid'],'actorTypes':[s['TheActorMeta']['ActorType']for s in ss]});continue
  goid=d['m_GameObject']['m_PathID'];t=bygo[goid];matrix=world(t['path_id']);chain=[];pid=t['path_id']
  while pid!='0':
   tr=trs[pid];go=gos[tr['data']['m_GameObject']['m_PathID']];chain.append({'transformPathId':pid,'gameObjectPathId':go['path_id'],'name':go['data']['m_Name'],'activeSelf':go['data']['m_IsActive'],'localPosition':tr['data']['m_LocalPosition'],'localRotation':tr['data']['m_LocalRotation'],'localScale':tr['data']['m_LocalScale']});pid=tr['data']['m_Father']['m_PathID']
  units=[]
  for index,s in enumerate(ss):
   meta=s['TheActorMeta'];assert meta['ActorType']==1;matches=[r for r in rows if r['iCfgID']==meta['ConfigId']];candidates=[]
   for r in matches:
    path=r['strIdCharacterInfo']['text'];a=resource[path];lod=next((l for l in a.get('lodSlots',[])if l['index']==4),None)
    candidates.append({'difficulty':r['iDifficultyLevel'],'localizedName':r['strIdName'].get('text'),'baseHpRaw':r['iBaseHP'],'baseAttackRaw':r['iBaseATT'],'baseMagicRaw':r['iBaseINT'],'baseArmorRaw':r['iBaseDEF'],'baseResistanceRaw':r['iBaseRES'],'baseSpeedRaw':r['iBaseSpeed'],'dynamicPropertyCfgId':r['dwDynamicPropertyCfg'],'skillIds':list(struct.unpack('<10i',bytes.fromhex(r['SkillIDs_bytes']['hex']))),'passiveSkillIds':list(struct.unpack('<10i',bytes.fromhex(r['PassiveSkillID_bytes']['hex']))),'bossRaw':r['bIsBoss'],'monsterTypeRaw':r['bMonsterType'],'soldierTypeRaw':r['bSoldierType'],'actorInfoPath':path,'actorInfoKey':a['computedFullKey'],'actorInfoResolved':a['resolved'],'actorInfoSha256':a.get('sourceSha256'),'lod4':lod,'templateId':None})
   units.append({'spawnerIndex':index,'cfgId':meta['ConfigId'],'serializedDifficulty':meta['Difficuty'],'resolvedRuntimeDifficulty':None,'actorCampRaw':meta['ActorCamp'],'availableConfigRows':candidates,'pursuit':s['Pursuit'],'rangePolygon':s['RangePolygon'],'rangeDeadPoint':s['RangeDeadPoint']})
  timerkeys=['StartUpDelay','StartUpDelayRandomRange','SpawnInternval','SpawnInternvalRandomRange','SpawnTimes','SpawnTimesRandomRange','InvalidTime','IsInvalidByGameTime','IntervalRule','EnableProb','bTriggerSpawn','triggerSpawn','resetTriggerAftSpawn','manualDestroy','evolutionTimeMs','DisplayDelayTime','MinDifficulty','MaxDifficulty','RandomCount','SpawnStyle','bSequentialMeta','NextGroups','KillCurrentWhenSwitch']
  row={'id':scene_key+':'+p['path_id'],'componentPathId':p['path_id'],'sourceScript':p['script'],'uid':d['uid'],'pointOrderRaw':d['PointOrder'],'position':{k:matrix[i][3]for i,k in enumerate('xyz')},'activeSelf':bool(chain[0]['activeSelf']),'activeInSerializedHierarchy':all(bool(n['activeSelf'])for n in chain),'componentEnabled':bool(d['m_Enabled']),'nextPoint':d.get('NextPoint'),'regionIdRaw':d['RegionID'],'rawSchedulerFields':{k:d[k]for k in timerkeys if k in d},'units':units,'runtimeSpawnAdmitted':False}
  out.append(row);details.append({'id':row['id'],'sourceData':d,'worldMatrixColumnVector':matrix,'transformAncestry':chain})
 lookup={p['componentPathId']:p for p in out}
 for p in out:
  chain=[];current=p
  while current:
   assert current['componentPathId']not in chain;chain.append(current['componentPathId']);ptr=current['nextPoint'];nextid=ptr['m_PathID']if ptr else'0'
   current=lookup[nextid]if nextid!='0'else None
  p['orderedLinkedPointIds']=chain
 assert len(out)==33 and len(excluded)==6
 provenance={'sceneFileKey':scene_key,'sceneFileSha256':scene['sourceFiles'][scene_key]['sha256'],'inputs':{str(p):sha(p)for p in[scene_path,spatial_path,rows_path,resources,ROOT/'public/reference/native-entities/minion-stat-profile.json']},'monsterTable':{'nativeTableId':74,'recordSize':624,'sourceKey':table['sourceKey'],'sourceSha256':table['sourceSha256']},'coordinateConvention':'Native Unity Y-up world TRS ancestry. No browser reflection/projection.','limits':['Serialized monster difficulty0 is not silently mapped to available config difficulty1; runtime difficulty remains null.','All scheduler fields retain raw integers. Millisecond units, startup clock origin, death-to-respawn versus periodic interval, invalid/evolution/switch conditions and trigger activation are not admitted.','Overlapping objective records are not simultaneous spawn instructions. Linked NextPoint lists are authored identity/order, not proven emission order.','Difficulty1 table stats are raw base candidates; dynamic growth, runtime overrides and current HP are separate.','LOD4 is an explicit inspection slot, not active quality. No jungle browser model is assigned.','RangePolygon/RangeDeadPoint and Pursuit are source data, not proven route traversal.']}
 report={'schemaVersion':1,'profiles':out,'excludedNonMonsterSpawners':excluded,'sourceDetails':details,'provenance':provenance};path=folder/'jungle-profile.json';path.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
 compact=[{k:v for k,v in p.items()if k!='nextPoint'}for p in out]
 module='// Generated by tools/reference/build_native_jungle_profile.py. Authored records only; runtimeSpawnAdmitted=false.\nexport const NATIVE_JUNGLE_SOURCE_PROFILE = '+json.dumps(compact,ensure_ascii=False,indent=2)+' as const;\nexport const NATIVE_JUNGLE_SOURCE_PROOF = '+json.dumps({'url':'/reference/native-entities/jungle-profile.json','sha256':sha(path),'runtimeSpawnAdmitted':False},indent=2)+' as const;\n'
 (ROOT/'src/native-jungle-profile.ts').write_text(module);print('jungle source records',len(out),'groups',sum(p['sourceScript']=='CommonSpawnGroup'for p in out),'unique cfgs',len({u['cfgId']for p in out for u in p['units']}))
if __name__=='__main__':build()
