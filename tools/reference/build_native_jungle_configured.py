"""Exact jungle cfg/difficulty rows, configured shapes and dynamic coefficients.
No spawn schedule, current shape or current stat admission is inferred.
"""
from pathlib import Path
import hashlib,json,struct,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(p.read_text())
folder=ROOT/'public/reference/native-jungle-config';folder.mkdir(parents=True,exist_ok=True)
deps={k:ROOT/p for k,p in {
 'jungle':'public/reference/native-entities/jungle-profile.json',
 'resources':'public/reference/native-entities/jungle-resource-bindings.json',
 'actorInfoPath':'public/reference/native-actorinfo/resource-path-proof.json',
 'monsterIdentity':'public/reference/native-entities/minion-stat-profile.json',
 'dynamicConsumer':'public/reference/native-entities/minion-growth-policy.json',
 'sphereConsumer':'public/reference/native-combat/actor-collision-config.json',
 'difficultyConsumer':'public/reference/native-entities/jungle-difficulty.json'}.items()}
jungle=load(deps['jungle']);resources=load(deps['resources']);known={r['logicalActorInfoPath']:r for r in resources['actorInfos']}
monster=load(REF/'recovered/entity-tdr-rows.json')['ResMonsterCfgInfo'];source=(REF/'volume-0'/f"{monster['sourceKey']}.bin").read_bytes()
assert sha(source)==monster['sourceSha256']==load(deps['monsterIdentity'])['source']['sha256']
assert source==(REF/'android-runtime/field-offsets/minion-table74-resident.bin').read_bytes()
assert monster['recordSize']==624 and monster['dictionaryStart']==152+624*monster['recordCount']
layout=load(REF/'recovered/entity-tdr-layouts.json')['layouts'][0];offsets=struct.unpack('<128i',(REF/'android-runtime/field-offsets/minion-monster-fieldoffsets.bin').read_bytes())
assert all(offsets[i+4]==f['offset']+8 for i,f in enumerate(layout['fields']))
fields=['iCfgID','iDifficultyLevel','bMonsterType','bSoldierType','bSecondarySoldierType','bIsBoss','iLevel','iBaseHP','iBaseHPAdd','iBaseATT','iBaseINT','iBaseDEF','iBaseRES','iBaseSpeed','iSightR','iPursuitR','iPursuitE','dwMoveStandardSpeed','dwDynamicPropertyCfg','iSoulExp','wStartingGoldCoinInBattle']
rows={(r['iCfgID'],r['iDifficultyLevel']):(i,r) for i,r in enumerate(monster['rows'])};profiles={}
for group in jungle['profiles']:
 for u in group['units']:
  for candidate in u['availableConfigRows']:
   key=f"{u['cfgId']}:{candidate['difficulty']}"
   if key in profiles:continue
   i,row=rows[u['cfgId'],candidate['difficulty']];raw=source[152+i*624:152+(i+1)*624]
   assert struct.unpack_from('<ii',raw)==(u['cfgId'],candidate['difficulty'])
   rb=folder/f"monster-{u['cfgId']}-{candidate['difficulty']}.bin";rb.write_bytes(raw)
   actor=known[candidate['actorInfoPath']];assert actor['computedFullKey']==candidate['actorInfoKey']
   shape=None
   if actor['resolved']:
    xml=(REF/'volume-0'/(actor['computedFullKey']+'.bin')).read_bytes();assert sha(xml)==actor['sourceSha256']==candidate['actorInfoSha256']
    x=ET.fromstring(xml);assert x.attrib['Type']=='Assets.Scripts.GameLogic.CActorInfo'
    center=[int(x.findtext('iCollisionCenter/'+c))for c in 'xyz'];size=[int(x.findtext('iCollisionSize/'+c))for c in 'xyz'];typ=int(x.findtext('collisionType'))
    assert typ==2 and center==[0,200,0] and size[0]in [500,600]
    xf=folder/(actor['computedFullKey']+'.xml');xf.write_bytes(xml)
    shape={'typeRaw':typ,'centerRaw':center,'sizeRaw':size,'browserRadiusRaw':size[0],'actorInfoUrl':'/reference/native-jungle-config/'+xf.name,'actorInfoSha256':sha(xml),'effectiveCurrentNativeShapeAdmitted':False}
   profiles[key]={'cfgId':u['cfgId'],'difficulty':candidate['difficulty'],'localizedName':candidate['localizedName'],'sourceRowIndex':i,'sourceRowOffset':152+i*624,'sourceRowUrl':'/reference/native-jungle-config/'+rb.name,'sourceRowSha256':sha(raw),'actorInfoKey':actor['computedFullKey'],'logicalActorInfoPath':candidate['actorInfoPath'],'canonicalActorInfoPath':actor['canonicalPath'],'raw':{k:row[k]for k in fields},'skillIds':list(struct.unpack('<10I',bytes.fromhex(row['SkillIDs_bytes']['hex']))),'passiveSkillIds':list(struct.unpack('<10I',bytes.fromhex(row['PassiveSkillID_bytes']['hex']))),'configuredShape':shape,'sourceGroupIds':[g['id']for g in jungle['profiles']if any(m['cfgId']==u['cfgId']for m in g['units'])]}
assert len(profiles)==26 and sum(p['configuredShape']is not None for p in profiles.values())==25
# Table86 is independently named and resident-bound by the dependency proof.
dynamic_path=REF/'volume-0/49b9dd387b5b765b.bin';dynamic=dynamic_path.read_bytes();assert dynamic==(REF/'android-runtime/field-offsets/minion-table86-resident.bin').read_bytes()
dp=load(deps['monsterIdentity'])['dynamicProperty'];assert sha(dynamic)==dp['sha256']
ns=['dwID','bVarType','dwVarPara1','dwVarPara2','iHP','iAD','iAP','iDef','iRes','iAtkSpdAdd','iSoulExp','iReviveTime','iDeadControlHeroReviveTime','iReviveTimeHeroLevelPart','iDamage','wGoldCoinInBattleIncreaseRate','bGoldCoinInBattleAutoIncreaseValue','iMoveSpeed','iRewardScore','bManualSet'];ts=['I','B','I','I','i','i','i','i','i','i','i','i','i','i','i','H','B','i','i','B'];oo=struct.unpack('<20i',(REF/'android-runtime/field-offsets/minion-dynamic-offsets.bin').read_bytes())
assert dict(zip(ns,[o-8 for o in oo]))==dp['fieldOffsets']
ids={p['raw']['dwDynamicPropertyCfg']for p in profiles.values()};growth={str(i):[]for i in sorted(ids)}
for i in range(struct.unpack_from('<I',dynamic,24)[0]):
 raw=dynamic[152+i*76:152+(i+1)*76];r={n:struct.unpack_from('<'+t,raw,o-8)[0]for n,t,o in zip(ns,ts,oo)}
 if r['dwID']not in ids:continue
 assert (r['bVarType'],r['bManualSet'],r['dwVarPara2'])==(1,0,0)
 growth[str(r['dwID'])].append({'sourceRowIndex':i,'sourceRowOffset':152+i*76,'sourceRowSha256':sha(raw),**r})
for values in growth.values():assert values and all(a['dwVarPara1']<b['dwVarPara1']for a,b in zip(values,values[1:]))
proof={'schemaVersion':1,'authority':'Exact selected-scene jungle cfg/difficulty table74 row and ActorInfo joins; configured shape choice and table86 coefficients, not runtime spawn/stat/shape admission.','sourceVersion':'Official Android12.1.1.6/revision5193994','dependencies':{k:{'url':'/'+str(p.relative_to(ROOT/'public')),'sha256':sha(p.read_bytes())}for k,p in deps.items()},'monsterTable':{'sourceKey':monster['sourceKey'],'sha256':sha(source),'headerBytes':152,'stride':624,'recordCount':monster['recordCount'],'fieldOffsets':{f['name']:f['offset']for f in layout['fields']if f['name']in fields}},'profiles':profiles,'dynamicTable':{'sourceKey':dynamic_path.stem,'sha256':sha(dynamic),'stride':76,'headerBytes':152,'fieldOffsets':dict(zip(ns,[o-8 for o in oo])),'rows':growth},'unresolvedIdentities':['16410:1 retains its literal .actorinfo suffix; no alternate canonical path or geometry is invented.'],'limits':['Difficulty0 must resolve through the actual current context, never default to1.','Authored jungle spawns remain unadmitted until startup/member/clock/activation consumers close.','Configured shape uses explicit size.x sphere choice; installed native shape/overrides remain external.','Prepared dynamic getter uses actual manager time, normal ValueProperty path and no actor remapping/default static override; does not establish current runtime actor inputs.','Raw monster/soldier flags are retained; category/filter meanings require their separate native consumers.']}
p=folder/'configured-actors.json';p.write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n')
compact={k:{n:r[n]for n in ['cfgId','difficulty','localizedName','sourceRowIndex','actorInfoKey','raw','skillIds','passiveSkillIds','configuredShape']}for k,r in profiles.items()}
module='// Generated by tools/reference/build_native_jungle_configured.py. Exact configured inputs; runtime spawn/shape admission remains separate.\n'
module+='export const NATIVE_JUNGLE_CONFIGURED_SOURCE = '+json.dumps({'url':'/reference/native-jungle-config/configured-actors.json','sha256':sha(p.read_bytes()),'runtimeSpawnAdmitted':False,'effectiveCurrentNativeShapeAdmitted':False},indent=2)+' as const;\n'
module+='export const NATIVE_JUNGLE_CONFIGURED_ACTORS = '+json.dumps(compact,indent=2,ensure_ascii=False)+' as const;\n'
selected=['sourceRowIndex','dwVarPara1','iHP','iAD','iAP','iDef','iRes','iMoveSpeed','iAtkSpdAdd','iSoulExp','wGoldCoinInBattleIncreaseRate']
module+='export const NATIVE_JUNGLE_CONFIGURED_GROWTH = '+json.dumps({k:[{n:r[n]for n in selected}for r in v]for k,v in growth.items()},indent=2)+' as const;\n'
(ROOT/'src/native-jungle-configured-profile.ts').write_text(module)
print(json.dumps({'profiles':len(profiles),'shapes':sum(p['configuredShape']is not None for p in profiles.values()),'growthRows':sum(map(len,growth.values())),'proofSha256':sha(p.read_bytes())}))
