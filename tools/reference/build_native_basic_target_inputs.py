#!/usr/bin/env python3
"""Configured native ActorInfo destination inputs; no runtime field claim."""
from pathlib import Path
import hashlib,json,struct,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
source=root/'public/reference/native-combat/actor-collision-config.json'
destination=root/'public/reference/native-combat/basic-attack-destination.json'
base=json.loads(source.read_text());profiles={}
for family,entries in base['profiles'].items():
 profiles[family]={}
 for key,entry in entries.items():
  asset=entry['actorInfo'];raw=(root/'public'/asset['url'].lstrip('/')).read_bytes();assert sha(raw)==asset['sha256']
  xml=ET.fromstring(raw);size=int(xml.findtext('iCollisionSize/x'));height=int(xml.findtext('iBulletHeight'));assert size==entry['sizeRaw'][0]
  profiles[family][key]={'identity':entry['identity'],'collisionSizeXRaw':size,'bulletHeightRaw':height,'actorInfo':asset}
# Exact placed structure cfg+difficulty -> original organ row -> full64 ActorInfo -> typed XML.
reference=Path('/Users/teodev/Developer/hok-reference')
structureSource=root/'public/reference/native-entities/structure-profile.json'
structureCombat=root/'public/reference/native-entities/structure-combat.json'
bindingsSource=root/'public/reference/native-entities/entity-bindings.json'
renderSource=root/'public/reference/native-entities/render-template-bindings.json'
schemaSource=root/'public/reference/native-entities/structure-actorconfig-schema.json'
prefixSource=root/'public/reference/native-actorinfo/resource-prefix-proof.json'
placed=json.loads(structureSource.read_bytes());combat=json.loads(structureCombat.read_bytes());bindings=json.loads(bindingsSource.read_bytes());renders=json.loads(renderSource.read_bytes());prefix=json.loads(prefixSource.read_bytes());assert prefix['rawPrefix']=='/RawAssets/Shared/'
schema=json.loads(schemaSource.read_bytes());actorClass=next(c for c in schema['classes']if c['name']=='ActorConfig');assert all(n in {m['name']for m in actorClass['members']}for n in['ActorType','ConfigID','CmpType'])
selected=[r for r in placed['profiles']if r['kind']in['tower','base']];assert len(selected)==20 and len({r['cfgId']for r in selected})==12
sceneKey=placed['provenance']['sceneFileKey'];scene=next(s for s in bindings['scenes']if s['sourceKey']==sceneKey);details={r['profileId']:r for r in placed['sourceDetails']};combatRows={r['placementId']:r for r in combat['structures']};assert {r['id']for r in selected}==set(combatRows)
tableInfo=bindings['tables']['organ'];table=(reference/'volume-0'/(tableInfo['sourceKey']+'.bin')).read_bytes();assert sha(table)==tableInfo['sourceSha256']==combat['nativeTable78Capture']['sourceStaticTable']['sha256']
registered={r['name']:r['rawOffset']for r in combat['nativeTable78Capture']['registeredOffsets']['fields']};assert [registered[n]for n in['iCfgID','iDifficultyLevel','strIdCharacterInfo']]==[0,4,16]
def full64(raw):
 a,b=0x5bd1e995,0xab9423a7
 for x in raw:a=((a*33)^x)&0xffffffff
 for x in raw[::-1]:b=((b*33)^x)&0xffffffff
 return struct.pack('<II',a,b).hex()
profiles['structures']={}
for row in selected:
 cfg=row['cfgId'];detail=details[row['id']];actor=detail['rawActorConfig'];sourceProof=row['sourceProof'];assert actor['ActorType']==row['nativeActorType']==2 and actor['ConfigID']==cfg and actor['CmpType']==row['camp'];assert actor['m_GameObject']['m_PathID']==sourceProof['gameObjectPathId'];chain=detail['transformAncestry'];assert chain[0]['gameObjectPathId']==sourceProof['gameObjectPathId']and chain[0]['transformPathId']==sourceProof['transformPathId']and all(c['fileKey']==sceneKey for c in chain)
 binding=next(x for x in scene['actors']if x['componentPathId']==sourceProof['componentPathId']);assert binding['cfgId']==cfg and binding['camp']==row['camp'];organ=next(r for r in binding['organRows']if r['difficulty']==row['difficulty']);logical=organ['actorInfo']['text'];assert logical==sourceProof['actorInfoPath'];canonical=(prefix['rawPrefix']+logical+'.actorinfo').replace('\\','/').lower();key=full64(canonical.encode());assert key==sourceProof['actorInfoKey']==organ['exactRenderTemplate']['actorInfoKey']
 nativeRow=combatRows[row['id']];off=nativeRow['sourceByteOffset'];assert struct.unpack_from('<ii',table,off)==(cfg,row['difficulty']);sid=struct.unpack_from('<Q',table,off+16)[0];assert sid==int(organ['actorInfo']['idHex'],16);dictionaryOffset=((sid>>40)&0xffffff)*4;end=table.index(0,dictionaryOffset+8);assert table[dictionaryOffset+8:end].decode()==logical
 render=next(r for r in renders['actorInfos']if r['logicalActorInfoPath']==logical);assert render['actorInfoKey']==key
 raw=(reference/'volume-0'/(key+'.bin')).read_bytes();assetUrl='/reference/native-actorinfo/'+key+'.xml';publicRaw=(root/'public'/assetUrl.lstrip('/')).read_bytes();assert raw==publicRaw and sha(raw)==render['sourceSha256'];xml=ET.fromstring(raw);assert xml.attrib.get('Type')=='Assets.Scripts.GameLogic.CActorInfo';size=int(xml.findtext('iCollisionSize/x'));height=int(xml.findtext('iBulletHeight'))
 placement={'profileId':row['id'],'kind':row['kind'],'camp':row['camp'],'sceneFileKey':sceneKey,'sceneSha256':sourceProof['sceneFileSha256'],'componentPathId':sourceProof['componentPathId'],'gameObjectPathId':sourceProof['gameObjectPathId'],'transformPathId':sourceProof['transformPathId'],'parentChain':[{'transformPathId':c['transformPathId'],'gameObjectPathId':c['gameObjectPathId'],'name':c['name']}for c in chain],'sourceActorConfig':{'ActorType':actor['ActorType'],'ConfigID':actor['ConfigID'],'CmpType':actor['CmpType']}}
 identity={'family':'structure','cfgId':cfg,'difficulty':row['difficulty'],'nativeActorType':2,'actorInfoKey':key,'canonicalActorInfoPath':canonical,'logicalActorInfoPath':logical,'organSource':{'tableId':78,'tableKey':tableInfo['sourceKey'],'tableSha256':sha(table),'row':nativeRow['sourceRow'],'byteOffset':off,'stride':280,'rowSha256':sha(table[off:off+280]),'actorInfoFieldOffset':16,'actorInfoDictionaryOffset':dictionaryOffset}}
 result={'identity':identity,'collisionSizeXRaw':size,'bulletHeightRaw':height,'actorInfo':{'url':assetUrl,'sha256':sha(raw),'rootType':xml.attrib['Type']},'placements':[placement]}
 if str(cfg)in profiles['structures']:
  previous=profiles['structures'][str(cfg)];assert all(previous[k]==result[k]for k in['identity','collisionSizeXRaw','bulletHeightRaw','actorInfo']);previous['placements'].append(placement)
 else:profiles['structures'][str(cfg)]=result
assert len(profiles['structures'])==12 and sum(len(r['placements'])for r in profiles['structures'].values())==20
# Positive native member/type binding, from narrowly scoped metadata reads only.
typeCapture=reference/'recovered/basic-target-structure-types/types.json';captured=json.loads(typeCapture.read_bytes());memberTypes=[]
for row in captured['rows']:
 expected={'iCollisionSize':(192,'VInt3'),'iBulletHeight':(216,'int32')}[row['field']];assert (row['nativeFieldOffset'],row['nativeValueTypeName'])==expected
 memberTypes.append({k:row[k]for k in['field','nativeFieldOffset','nativeValueTypeName']})
memberProof={'schemaVersion':1,'authority':captured['authority'],'members':memberTypes,'captureSha256':sha(typeCapture.read_bytes()),'capturePath':str(typeCapture),'captures':[{'name':c['name'],'length':c['receipt']['length'],'sha256':c['receipt']['sha256']}for c in captured['captures']],'limits':['Registered native metadata types only; no current actor field values, host state or game actions observed.']}
memberSource=root/'public/reference/native-combat/basic-target-member-types.json';memberSource.write_text(json.dumps(memberProof,indent=2)+'\n')
proof={'schemaVersion':1,'authority':'Configured APK12.1.1.6 native ActorInfo destination fields for exact hero, lane cfg+difficulty and placed structure cfg+difficulty identities; no effective current field observation.',
 'dependencies':{name:{'url':'/'+str(path.relative_to(root/'public')),'sha256':sha(path.read_bytes())}for name,path in [('identities',source),('destinationProducer',destination),('structures',structureSource),('structureRows',structureCombat),('entityBindings',bindingsSource),('renderBindings',renderSource),('actorConfigTypes',schemaSource),('resourcePrefix',prefixSource),('nativeMemberTypes',memberSource)]},
 'profiles':profiles,'structureCoverage':{'placedTowerAndCrystalCount':20,'uniqueCfgIds':12,'actorInfoResources':4,'sceneFileKey':sceneKey,'jungleProxyMapped':False},'fields':{'iCollisionSizeX':'native CActorInfo+c0; used directly as destination coefficient, not an inferred collider radius','iBulletHeight':'native CActorInfo+d8; distinct from managed layout'},
 'browserPolicy':{'unchangedConfiguredActorInfo':True,'targetActorRoot380Raw':0,'actualNativeCurrentFieldValuesObserved':False},
 'limits':['No native reads/calls/writes, no world or target selection inferred.','Caller must separately resolve physical position, current ActorInfo/overrides and ActorRoot380; source reset0 does not rule out later writers.','Unknown families have no record; no cfgId-only minion fallback or model/template substitution.']}
out=root/'public/reference/native-combat/basic-attack-target-inputs.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes())
compact={family:{key:{'collisionSizeXRaw':row['collisionSizeXRaw'],'bulletHeightRaw':row['bulletHeightRaw']}for key,row in rows.items()}for family,rows in profiles.items()}
(root/'src/native-basic-attack-target-profile.ts').write_text('// Generated by tools/reference/build_native_basic_target_inputs.py.\nexport const NATIVE_BASIC_TARGET_SOURCE='+json.dumps({'url':'/reference/native-combat/basic-attack-target-inputs.json','sha256':digest})+' as const;\nexport const NATIVE_BASIC_TARGET_INPUTS='+json.dumps(compact,indent=2)+' as const;\n')
print(out,digest)
