#!/usr/bin/env python3
"""Exact alternate-scene configured joins; no current scene selection admission."""
from pathlib import Path
import json,hashlib,struct,xml.etree.ElementTree as ET,collections
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sha=lambda b:hashlib.sha256(b).hexdigest()
def key(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
def ast(e):return dict(tag=e.tag,attributes=dict(e.attrib),children=[ast(c)for c in e])
sp=REF/'recovered/native-scene-spatial-summary.json';tp=REF/'localization/localized-entity-tables.json';scene=next(s for s in json.loads(sp.read_bytes())['scenes']if s['rootSourceKey']=='1cd66375ce632345');table=json.loads(tp.read_bytes())['tables']['ResMonsterCfgInfo'];assert sha((REF/'volume-0'/(table['sourceKey']+'.bin')).read_bytes())==table['sourceSha256']
folder=ROOT/'public/reference/native-jungle-combat/alternate';folder.mkdir(parents=True,exist_ok=True)
spawns=[]
for p in scene['spawnConfigs']:
 d=p['data']
 for index,x in enumerate(d.get('SpawnerList',[d['Spawner']]if'Spawner'in d else[])):
  a=x['TheActorMeta']
  if a['ActorType']==1:spawns.append(dict(componentPathId=p['path_id'],uid=d['uid'],spawnerIndex=index,actorMeta=a))
ids={s['actorMeta']['ConfigId']for s in spawns};actors={};programs={}
for row in table['rows']:
 if row['iCfgID']not in ids:continue
 identity=f"{row['iCfgID']}:{row['iDifficultyLevel']}";logical=row['strIdCharacterInfo']['text'];canonical='/RawAssets/Shared/'+logical+'.actorinfo';k=key(canonical);p=REF/'volume-0'/(k+'.bin');a=dict(cfgId=row['iCfgID'],difficulty=row['iDifficultyLevel'],logicalActorInfoPath=logical,canonicalActorInfoPath=canonical,actorInfoKey=k,skillIds=list(struct.unpack('<10i',bytes.fromhex(row['SkillIDs_bytes']['hex']))),passiveSkillIds=list(struct.unpack('<10i',bytes.fromhex(row['PassiveSkillID_bytes']['hex']))),sourceTableRow=row,resolved=False,runtimeDifficultyAdmitted=False)
 actors[identity]=a
 if not p.exists():a['reason']='Exact literal ActorInfo key absent; no suffix repair';continue
 b=p.read_bytes();x=ET.fromstring(b);assert x.attrib['Type']=='Assets.Scripts.GameLogic.CActorInfo';(folder/(k+'.actorinfo.xml')).write_bytes(b);path=x.findtext('BtResourcePath');a.update(resolved=True,actorInfoSha256=sha(b),actorInfoUrl='/reference/native-jungle-combat/alternate/'+k+'.actorinfo.xml',btResourcePath=path)
 if not path:a['behaviorReason']='Empty source BtResourcePath; no tree inferred';continue
 bp='/RawAssets/Shared/BtExported/'+path+'.xml';bk=key(bp);bb=(REF/'volume-0'/(bk+'.bin')).read_bytes();bt=ET.fromstring(bb);assert bt.attrib['name']==path and bt.attrib['agenttype']=='behaviac::ObjAgent';a['behaviorKey']=bk
 if bk not in programs:
  (folder/(bk+'.behavior.xml')).write_bytes(bb);ns=list(bt.iter('node'));programs[bk]=dict(key=bk,logicalPath=bp,sourceSha256=sha(bb),url='/reference/native-jungle-combat/alternate/'+bk+'.behavior.xml',nodeCount=len(ns),classCounts=dict(collections.Counter(n.attrib['class']for n in ns)),tree=ast(bt))
assert set(a['cfgId']for a in actors.values())==ids
primary=ROOT/'public/reference/native-jungle-combat/behaviors.json';prefix=ROOT/'public/reference/native-actorinfo/resource-path-proof.json'
proof=dict(schemaVersion=1,sourceVersion='12.1.1.6',authority='Alternate1cd66375 scene serialized monster metadata→table74 difficulty rows→exact ActorInfo literal→authored XML behavior. No current map/difficulty/spawn/AI execution claim.',sceneKey=scene['rootSourceKey'],dependencies=[dict(path=str(p),sha256=sha(p.read_bytes()))for p in [sp,tp,primary,prefix]],tableSource=dict(key=table['sourceKey'],sha256=table['sourceSha256']),spawners=spawns,actors=actors,programs=programs,admission=dict(exactConfiguredJoins=True,currentRuntimeMapSelected=False,runtimeDifficulty=False,nativeAiCadence=False),limits=['Serialized map candidate is separate from parent-owned current runtime map selection/ActorMeta/UID proof.','No sourceUID+15 rule is admitted.','All available exact cfg/difficulty rows retained; serialized difficulty0 is not silently1.','Primary behavior proof/exports remain immutable; native loader/method/composite qualifications carry forward.','16410 exact double-suffix literal remains unresolved; source text is not repaired.'])
p=folder/'behaviors.json';p.write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n');print(sha(p.read_bytes()),len(ids),'cfg',sum(a['resolved']for a in actors.values()),'resolved',len(programs),'trees');print([(k,a.get('btResourcePath'),a.get('behaviorKey'))for k,a in actors.items()if a['cfgId']in[16411,266023,266060,2660142,266061,164101,1642]])
