#!/usr/bin/env python3
"""Hero105 shipped gameplay rows/program inventory. No runtime or UI operations."""
from pathlib import Path
import json,hashlib,struct,math,sys,collections,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');R=REF/'recovered';V=REF/'volume-0';sha=lambda b:hashlib.sha256(b).hexdigest();sys.path.insert(0,str(ROOT/'tools/extraction'));from decode_age_actions import header
# Reuse the original format-aware scalar/vector/array decoder, without executing its CLI.
ns={'struct':struct,'math':math};source=(ROOT/'tools/extraction/build_native_skill_damage_profile.py').read_text();exec(source[source.index('def key'):source.index('queue=')],ns);key=ns['key'];value=ns['value']
roster=json.loads((ROOT/'public/reference/native-roster/roster.json').read_bytes());hero=next(h for h in roster['heroes']if h['id']==105);tables=json.loads((R/'tdr-decoded-candidates.json').read_bytes());skilltable=tables['ResSkillCfgInfo'];herotable=tables['ResHeroCfgInfo'];herorow=next(x for x in herotable['rows']if x['dwCfgID']==105)if'dwCfgID'in herotable['rows'][0]else herotable['rows'][0];assert herorow['iPassiveID1']==10500
combtable=json.loads((R/'boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo'];passivetable=json.loads((R/'lian-po-passive-rows.json').read_bytes())['ResSkillPassiveCfgInfo'];passivelayout=json.loads((R/'lian-po-passive-layout.json').read_bytes());raws={t['sourceKey']:(V/(t['sourceKey']+'.bin')).read_bytes()for t in [skilltable,herotable,combtable,passivetable]}
for t in [skilltable,herotable,combtable,passivetable]:assert sha(raws[t['sourceKey']])==t['sourceSha256']
skills=[s for s in skilltable['rows']if 10500<=s['iCfgID']<10600];combines=[s for s in combtable['rows']if 105000<=s['iCfgID']<106000];passiveids=[herorow[f'iPassiveID{i}']for i in range(1,6)if herorow[f'iPassiveID{i}']];passives=[s for s in passivetable['rows']if s['iCfgID']in passiveids];assert len(passives)==4
schemas={};schemaProof=[]
schemaPaths=sorted((REF/'android-runtime').glob('*/schemas.json'))+[R/'current-tutorial/lian-po-core-schemas-1028-b/schemas.json']
for path in schemaPaths:
 j=json.loads(path.read_bytes())
 for c in j.get('classes',[]):
  if'eventTypeHash'in c and'properties'in c:
   old=schemas.get(c['eventTypeHash']);
   if old is None or len(c['properties'])>len(old['properties']):schemas[c['eventTypeHash']]=c
 schemaProof.append(dict(path=str(path),sha256=sha(path.read_bytes())))
classnames={x['hash']:x['name']for x in json.loads((R/'native-class-name-index/names.json').read_bytes())['classes']}
q=collections.deque();origins={};edges=[];programs={};missing=[];unknown=[]
def enqueue(path,kind,source):
 path=path.removesuffix('.bytes').removesuffix('.xml');k=key('/RawAssets/Shared/'+path+'.bytes');q.append(path);origins.setdefault(k,[]).append(dict(kind=kind,source=source));return k
for s in skills:enqueue(s['strIdPrefab']['text'],'SkillCfg',s['iCfgID'])
for s in passives:enqueue(s['strIdActionName']['text'],'PassiveCfgCandidate',s['iCfgID'])
for s in combines:
 if s['strIdPrefab'].get('text'):enqueue(s['strIdPrefab']['text'],'CombineCfg',s['iCfgID'])
coreNames=['Hit','Move','Collision','Forbid','Immune','Buff','Skill','Mark','Condition','Filter','Event','PlayAnim','Face','Rotate','SpawnBullet','SpawnObject','DestroyObject','Record','Stop','Jump','Navigate','Teleport','Shield','Energy','Hurt','Property','Heal','Change','Bullet']
while q:
 logical=q.popleft();k=key('/RawAssets/Shared/'+logical+'.bytes')
 if k in programs:continue
 assert len(programs)<256
 path=V/(k+'.bin')
 if not path.exists():missing.append(dict(path=logical,key=k));continue
 b=path.read_bytes();h=header(b);assert h['complete'];tracks=[]
 for t in h['tracks']:
  s=schemas.get(t['typeHash']);name=s['eventClass']if s else classnames.get(t['typeHash']);events=[]
  for ev in t['events']:
   pp=[]
   for raw in ev['properties']:
    f=next((f for f in s['properties']if f['propertyIndex']==raw['propertyIndex']),None)if s else None;blob=bytes.fromhex(raw['rawHex'])
    if f:
     try:val={'reference':raw.get('referenceName')}if blob[0]else value(f['nativeValueTypeName'],blob[1:])
     except Exception:val={'unparsedRaw':blob.hex()}
     pp.append(dict(name=f['name'],value=val,propertyIndex=raw['propertyIndex'],nativeType=f['nativeValueTypeName'],nativeOffset=f['nativeFieldOffset'],sourceByteOffset=raw['byteOffset']))
     if isinstance(val,str)and val.lower().startswith('prefab_characters/prefab_hero/105_lianpo/skill/'):
      child=enqueue(val,'AGEreference',k);edges.append(dict(fromProgram=k,toProgram=child,track=t['index'],property=f['name'],gated=True))
     if isinstance(val,int)and'SkillCombine'in f['name']and val:edges.append(dict(fromProgram=k,toCombine=val,track=t['index'],property=f['name'],gated=True))
    else:pp.append(dict(propertyIndex=raw['propertyIndex'],rawHex=raw['rawHex'],sourceByteOffset=raw['byteOffset']));unknown.append(dict(programKey=k,track=t['index'],typeHash=t['typeHash'],propertyIndex=raw['propertyIndex']))
   events.append(dict(startMs=ev['startRaw'],durationMs=ev['durationRaw'],sourceByteOffset=ev['byteOffset'],properties=pp))
  tracks.append(dict(index=t['index'],eventClass=name,typeHash=t['typeHash'],enabled=t['enabled'],kind=t['kind'],skinOrAvatarIds=t.get('skinOrAvatarIds'),conditions=t['conditions'],flags=t['flags'],coreCandidate=not name or any(n in name for n in coreNames),events=events))
 programs[k]=dict(key=k,logicalPath=logical,sha256=sha(b),bytes=len(b),durationMs=h['durationRaw'],parameters=h['parameters'],referenceParameters=h['referenceParameters'],flags=h['flags'],tracks=tracks)
def packrow(t,row,idfield='iCfgID'):
 index=t['rows'].index(row);size=t['recordSize'];offset=152+index*size;raw=raws[t['sourceKey']][offset:offset+size];assert len(raw)==size;return dict(id=row[idfield],index=index,sourceKey=t['sourceKey'],byteOffset=offset,rowSha256=sha(raw))
ss=[]
for s in skills:
 z=packrow(skilltable,s);z.update({k:v for k,v in s.items()if not isinstance(v,dict)});z['logicalPath']=s['strIdPrefab']['text'];z['programKey']=key('/RawAssets/Shared/'+z['logicalPath']+'.bytes');z['descriptionFormulaStrings']=[p['strIdEscapeValue']['text']for p in s['astEscapeValues_bytes']['elements']if p['strIdEscapeValue'].get('text')];assert z['iCoolDownGrowthWithLevel']==0;ss.append(z)
cc=[]
for c in combines:
 z=packrow(combtable,c);z.update({k:v for k,v in c.items()if not isinstance(v,dict)});z['logicalPath']=c['strIdPrefab'].get('text');z['functions']=[dict(index=i,type=f['nSkillFuncType'],frequencyRaw=f['dwSkillFuncFreq'],parameters=[x['iParam']for x in f['astSkillFuncParam_bytes']['elements']],growth=[x['iParam']for x in f['astSkillFuncGroup_bytes']['elements']],extra=[x['iParam']for x in f['astSkillFuncExtraParam_bytes']['elements']])for i,f in enumerate(c['astSkillFuncInfo_bytes']['elements'])if f['nSkillFuncType']>=0];cc.append(z)
pp=[]
for p in passives:
 z=packrow(passivetable,p);z['row']=p;pp.append(z)
actorLogical=hero['characterPath']['text'];actorKey=key('/RawAssets/Shared/'+actorLogical+'.actorinfo');ab=(V/(actorKey+'.bin')).read_bytes();ar=ET.fromstring(ab);assert ar.attrib['Type']=='Assets.Scripts.GameLogic.CActorInfo'
proof=dict(schemaVersion=1,codeVersion='12.1.1.6',authority='Shipped hero105 table rows and format-complete AGE programs with retained native property schemas; branch graph inventory, not whole-kit execution.',heroId=105,hero=dict(source=hero['source'],baseStatsRaw=hero['baseStatsRaw'],skillSlots=hero['skillSlots'],passiveIds=passiveids,energyRaw={k:herorow[k]for k in ['dwEnergyType','iEnergy','iEnergyGrowth','iEnergyRec','iEnergyRecGrowth','iEnergyExtraRec']}),tables={t['sourceKey']:dict(sha256=t['sourceSha256'],recordSize=t['recordSize'],recordCount=t['recordCount'])for t in [skilltable,herotable,combtable,passivetable]},actorInfo=dict(logicalPath=actorLogical,key=actorKey,sha256=sha(ab),rootType=ar.attrib['Type'],fields={k:ar.findtext(k)for k in ['AnimType','useMecanim','animSubType','collisionType','iCollisionRadius','iBulletHeight']},sourcePathHashQualification='Uses existing source-backed Shared raw ActorInfo prefix and full64 hash; no quality/skin/current component admission.'),passiveRows=pp,passiveTableIdentity=dict(status='metadata-layout/string/reference validated candidate; native named loader association not yet closed',layoutSha256=sha((R/'lian-po-passive-layout.json').read_bytes()),schema=passivelayout['layouts'][0]),skills=ss,combines=cc,programs=list(programs.values()),programOrigins=origins,edges=edges,missing=missing,untypedProperties=unknown,schemaSources=schemaProof,admission=dict(sourceRowsAndProgramBytes=True,namedPassiveTableRuntimeJoin=False,allEventConsumersBound=False,ordinaryBranchSelection=False,completeKitGameplay=False,currentNativeExecution=False),limits=['All hero-family rows are inventory roots; reachability and actual branch selection must not be conflated.','Ordinary skills10510/10530 and alternate10519/10539_HOK are distinct rows; mode/version selection not guessed.','Unknown event schemas/properties remain raw source bytes and explicit blockers.','No damage totals, arbitrary all-hits cadence or native runtime controller/target/collision selection inferred.','Passive table is structurally validated candidate until native named-loader join.'],dependencies={})
# Admit only literal mode0 flat+extraAD records whose other source parameters are0.
prepared=[]
for row in cc:
 for f in row['functions']:
  if f['type']!=0:continue
  ps=f['parameters'];gs=f['growth']
  if ps[0]==0 and ps[8]>0 and all(v==0 for i,v in enumerate(ps)if i not in[1,8])and all(v==0 for i,v in enumerate(gs)if i!=1):prepared.append(dict(combineId=row['id'],flat=ps[1],flatGrowth=gs[1],extraPhysicalCoefficient=ps[8],growthType=row['bGrowthType'],statSlotType=row['bStatSlotType']))
assert {r['combineId']for r in prepared}=={105021,105200,105201,105202,105300,105301,105310,105311,105312}
# Reuse original complete normal calculator fixture, supplying external getter values.
# These are explicit prepared getter stubs, never live/default property admissions.
sys.path.insert(0,str(R));from angela_death_static import read as native,e
rel={r['r_offset']:r['r_addend']for section in e.iter_sections()if section.name=='.rela.dyn'for r in section.iter_relocations()}
fixtureSource=(ROOT/'tools/extraction/build_native_arthur_s1_combat.py').read_text();fun=fixtureSource[fixtureSource.index('def percent_fixture'):fixtureSource.index('\npercent=')]
fun=fun.replace('mode=1,flat=1):','mode=1,flat=1,coefficient=10000):').replace('W(P+0x16c,10000 if mode==0 else 0)','W(P+0x16c,coefficient if mode==0 else 0)').replace('W(P+0x110,10000 if mode==0 else 0)','W(P+0x110,0)')
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UcError
from unicorn.arm64_const import *
fixtureNamespace=dict(globals());fixtureNamespace.update(raw=native,rels=rel,ref=REF);exec(fun,fixtureNamespace);fixtures=[]
for row in prepared:
 for level,extra in [(1,0),(3,333),(6,-100),(1,12345)]:
  flat=(row['flat']+row['flatGrowth']*(level-1)+2**31)%2**32-2**31;f=fixtureNamespace['percent_fixture'](5000,3000,extraAD=extra,enabled=False,mode=0,flat=flat,coefficient=row['extraPhysicalCoefficient']);expected=flat+int(extra*row['extraPhysicalCoefficient']/10000);assert f['rawBaseline']==expected;fixtures.append(dict(combineId=row['combineId'],resolvedGrowthLevel=level,extraPhysicalAttack=extra,preparedFlat=flat,extraPhysicalCoefficient=row['extraPhysicalCoefficient'],nativeRawBaseline=f['rawBaseline']))
for cid,nominal,suffix in [(105190,500,'S1E9'),(105392,1000,'U1E93')]:
 row=next(c for c in cc if c['id']==cid);assert row['iDuration']==nominal
 program=next(p for p in programs.values()if p['logicalPath'].endswith('/'+suffix));forbid=next(t for t in program['tracks']if t['eventClass']=='AGE::ForbidAbilityDuration')['events'][0];values={x['name']:x['value']for x in forbid['properties']};assert forbid['startMs']==0 and forbid['durationMs']==nominal and values==dict(attackerId=1,forbidMove=True,forbidSkill=True,forbidMoveRotate=True)
proof['preparedAmountSubset']=prepared;proof['preparedAmountFixtures']=fixtures;proof['preparedAmountEmulation']={'targetCalls':0,'completeOriginalNormalCalculator':True,'externalGetterStubs':['extra physical getter supplied','other optional getters0','debug/log no-op'],'unadmitted':['actual growth provider/learned rank mapping','current overlay/payload/hook/target context','post-armor/fade/duration/category/output factors']}
proof['amountSourceCode']=[dict(name=name,rva=hex(address),length=length,sha256=sha(native(address,length)))for name,address,length in [('ordinary amount',0x2fea76c,0x220),('ordinary coefficient sum',0x2fea98c,0x378),('extra physical coefficient',0x2fe5038,0x70),('extra physical snapshot total minus base',0x2c2e158,0x44)]]
for dep in ['native-combat/angela-s1-amount.json','native-combat/angela-s23-amount.json','native-combat/arthur-s1-combat.json','native-combat/basic-attack-cycle.json','native-combat/angela-s1-collision.json','native-actorinfo/resource-path-proof.json']:
 path=ROOT/'public/reference'/dep
 if path.exists():proof['dependencies'][dep]=dict(url='/reference/'+dep,sha256=sha(path.read_bytes()))
proof['coreSchemaCapture']={'path':str(R/'current-tutorial/lian-po-core-schemas-1028-b/schemas.json'),'sha256':sha((R/'current-tutorial/lian-po-core-schemas-1028-b/schemas.json').read_bytes()),'stableUsedBytes':True}
proof['remainingUnknownClasses']=sorted({classnames.get(x['typeHash'],x['typeHash'])for x in unknown})
proof['helper']={'path':'src/native-lian-po-kit.ts','sha256':sha((ROOT/'src/native-lian-po-kit.ts').read_bytes())}
out=ROOT/'public/reference/native-kits/lian-po-source.json';out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(proof,indent=2,ensure_ascii=False)+'\n');digest=sha(out.read_bytes());compact={'heroId':105,'source':{'url':'/reference/native-kits/lian-po-source.json','sha256':digest},'passiveIds':passiveids,'skills':[{'skillId':s['iCfgID'],'programKey':s['programKey'],'baseCooldownMs':s['iCoolDown'],'cooldownGrowthMs':s['iCoolDownGrowth'],'energyCostRaw':s['iEnergyCost'],'energyGrowthRaw':s['iEnergyCostGrowth'],'energyCostType':s['bEnergyCostType'],'sourceDeclaredDurationMs':programs[s['programKey']]['durationMs']}for s in ss],'preparedPhysicalAmounts':prepared,'programs':[{'key':p['key'],'logicalPath':p['logicalPath'],'sha256':p['sha256'],'durationMs':p['durationMs'],'tracks':[{'index':t['index'],'eventClass':t['eventClass'],'enabled':t['enabled'],'kind':t['kind'],'skinOrAvatarIds':t['skinOrAvatarIds'],'conditions':t['conditions'],'events':[{'startMs':e['startMs'],'durationMs':e['durationMs'],'values':{v.get('name','raw'+str(v['propertyIndex'])):v.get('value',{'rawHex':v.get('rawHex')})for v in e['properties']}}for e in t['events']]}for t in p['tracks']if t['coreCandidate']]}for p in programs.values()],'stuns':[{'combineId':105190,'nominalActionDurationMs':500},{'combineId':105392,'nominalActionDurationMs':1000}],'unadmitted':['native passive table loader','passive event/condition and energy consumers','current ordinary branch/target/candidate controller','S1 and third ultimate packed optional coefficient selector','resolved learned rank provider/maxima','dash/knockup actual movement and collision','exact complete kit/cadence/finalHP']};(ROOT/'src/native-lian-po-kit-profile.ts').write_text('// Generated by build_native_lian_po_kit.py\nexport const NATIVE_LIAN_PO_KIT = '+json.dumps(compact,indent=2)+' as const;\n');print(json.dumps(dict(sha256=sha(out.read_bytes()),skills=len(ss),combines=len(cc),programs=len(programs),unknownProperties=len(unknown),missing=missing),indent=2))
