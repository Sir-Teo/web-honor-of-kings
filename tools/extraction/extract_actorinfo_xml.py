#!/usr/bin/env python3
"""Index only manifest-classified XML and retain exact CActorInfo source evidence.
Hero association uses exact base ArtPrefabLOD path IDs; --resource-proof adds
the independently verified full64 logical-path resource-key join.
"""
import argparse,hashlib,json,shutil,xml.etree.ElementTree as ET
from pathlib import Path


def sha(raw):return hashlib.sha256(raw).hexdigest()

def node(e):
 if e is None:return None
 return {'tag':e.tag,'attributes':e.attrib,'text':(e.text or '').strip(),'children':[node(c)for c in e]}


def extract(volume,output,index_path,entity_manifest=None,resource_proof=None):
 manifest=json.loads((volume/'manifest.json').read_text());index=[];heroes={142:[],166:[],169:[]}
 for f in manifest['files']:
  if f['kind']!='xml':continue
  raw=(volume/f['file']).read_bytes()
  try:root=ET.fromstring(raw)
  except ET.ParseError:continue
  if root.attrib.get('Type')!='Assets.Scripts.GameLogic.CActorInfo':continue
  paths=[e.text for e in root.findall('./ArtPrefabLOD/Item')]
  row={'key':f['key'],'file':str(volume/f['file']),'sha256':sha(raw),'bytes':len(raw),'actorName':root.findtext('ActorName'),'artPrefabLod':paths,'soundBanks':[e.text for e in root.findall('./SoundBanks/Item')],'rootType':root.attrib['Type']}
  index.append(row)
  for id in heroes:
   if any(f'/{id}00_' in (p or '')for p in paths):heroes[id].append((row,root,raw))
 output.mkdir(parents=True,exist_ok=True);results=[]
 fields=['TransConfigs','LobbyScale','LobbyScale2','collisionType','iCollisionCenter','iCollisionSize','iBulletHeight','iAttackLineHeight','fowVolume','fowVolumeIncludeGrass','shadowHeight','hudHeight','hudScale','actorVolume','actorHeight','HudType','BackForward','AnimaSound','ActSounds','SoundBanks','LobbySoundBanks','enemyCampUseDifferentArtPrefab','AnimType','useMecanim','animSubType']
 for id,rows in heroes.items():
  assert len(rows)==1,('Base LOD hero XML not unique',id,len(rows));row,root,raw=rows[0];filename=str(id)+'-'+row['key']+'.xml';(output/filename).write_bytes(raw)
  results.append({'heroId':id,**row,'xml':filename,'association':'Unique exact base ArtPrefabLOD path ID match; logical ActorInfo path to resource key unresolved','fields':{f:node(root.find(f))for f in fields},'skinScales':[{'index':i,'lobbyScale':e.findtext('LobbyScale'),'battleScale':e.findtext('BattleScale'),'artSkinPrefabLod':[x.text for x in e.findall('./ArtSkinPrefabLOD/Item')]}for i,e in enumerate(root.findall('./SkinPrefab/Item'))]})
 report={'schemaVersion':1,'authority':'packaged CActorInfo XML fields with exact metadata type and base LOD path identity','apkVersion':'12.1.1.6','apkSha256':'1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f','heroes':results,'limits':['TDR logical ActorInfo path to XML resource key is not yet joined.','CollisionType numeric enum interpretation and VInt3 unit conversion remain explicit; raw values are preserved.','Scale fields and per-skin overrides are distinct from lobby scale, prefab import transforms and gameplay mesh scale.','Runtime quality/LOD/skin selection is not inferred from these static fields.']}
 if resource_proof:
  proof=json.loads(resource_proof.read_text())
  for result in results:
   oracle=next(o for o in proof['oracles']if o['label']=='hero'+str(result['heroId'])+'-actorinfo')
   assert oracle['full64Key']==oracle['expectedKey']==result['key']
   result['association']='Exact TDR logical ActorInfo path -> Shared raw resource full64 hash -> XML; exact base model LOD paths independently match'
   result['canonicalActorInfoPath']=oracle['canonicalPath']
  report['resourcePathProof']={'path':str(resource_proof),'sha256':sha(resource_proof.read_bytes())}
  report['limits']=[s for s in report['limits']if not s.startswith('TDR logical')]
 (output/'hero-actorinfo.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
 if entity_manifest:
  entities=json.loads(entity_manifest.read_text())['entities'];links={}
  for id,asset in entities.items():
   matches=[]
   for entry in index:
    slots=[{'index':i,'path':p}for i,p in enumerate(entry['artPrefabLod'])if p and p.rsplit('/',1)[-1]==asset['source_prefab']]
    if slots:
     raw=Path(entry['file']).read_bytes();filename=entry['key']+'.xml';(output/filename).write_bytes(raw)
     matches.append({'source':entry,'xml':filename,'matchingSlots':slots})
   links[id]={'sourcePrefab':asset['source_prefab'],'actorInfoCandidates':matches,'status':'Exact LOD-path basename association only; complete path-to-GUID registry resolution pending'}
  (output/'entity-actorinfo-candidates.json').write_text(json.dumps({'schemaVersion':1,'entityManifestSha256':sha(entity_manifest.read_bytes()),'entities':links},indent=2,ensure_ascii=False)+'\n')
 index_path.write_text(json.dumps({'xmlFilesExamined':sum(f['kind']=='xml'for f in manifest['files']),'actorInfoCount':len(index),'entries':index},indent=2,ensure_ascii=False)+'\n');print('ActorInfos',len(index),'heroXMLs',len(results))

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('volume',type=Path);p.add_argument('output',type=Path);p.add_argument('index',type=Path);p.add_argument('--entity-manifest',type=Path);p.add_argument('--resource-proof',type=Path);a=p.parse_args();extract(a.volume,a.output,a.index,a.entity_manifest,a.resource_proof)
