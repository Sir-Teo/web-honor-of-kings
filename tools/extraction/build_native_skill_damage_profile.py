#!/usr/bin/env python3
"""Trace source AGE references/HitCombine rows to registered native hurt types.
No game calls, active battle, inferred coefficients or omitted-default decoding.
"""
import argparse,collections,hashlib,json,math,struct
from pathlib import Path
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from elftools.elf.elffile import ELFFile
from decode_age_actions import header
p=argparse.ArgumentParser();p.add_argument('--reference',type=Path,required=True);p.add_argument('--output',type=Path,default=Path('public/reference/native-combat/skill-damage-types.json'));p.add_argument('--module-output',type=Path,default=Path('src/native-skill-damage-profile.ts'));a=p.parse_args();r=a.reference/'recovered';md=Cs(CS_ARCH_ARM64,CS_MODE_ARM);sha=lambda b:hashlib.sha256(b).hexdigest()
schemaPath=a.reference/'android-runtime/age-damage-schemas/schemas.json';schemaBytes=schemaPath.read_bytes();schemas={q['eventTypeHash']:q for q in json.loads(schemaBytes)['classes']}
combinePath=r/'boot-effect-rows.json';cb=json.loads(combinePath.read_text())['ResSkillCombineCfgInfo'];sourceCombine=a.reference/'volume-0/d87f9dff4a929959.bin';combineBytes=sourceCombine.read_bytes();assert sha(combineBytes)==cb['sourceSha256']=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052';combines={q['iCfgID']:q for q in cb['rows']}
skillPath=r/'tdr-decoded-candidates.json';st=json.loads(skillPath.read_text())['ResSkillCfgInfo'];assert sha((a.reference/'volume-0/d98d347e2b0c0ac5.bin').read_bytes())==st['sourceSha256']=='e55b7b39614455c4f30475a6f739241fadf25879e26bffbb316d1ac0777e8a33';skills={q['iCfgID']:q for q in st['rows']}
mitPath=Path('public/reference/native-combat/mitigation.json');mitBytes=mitPath.read_bytes();mit=json.loads(mitBytes)
def key(path):
 b=path.lower().replace('\\','/').encode();f=0x5bd1e995;r=0xab9423a7
 for c in b:f=((f*33)^c)&0xffffffff
 for c in reversed(b):r=((r*33)^c)&0xffffffff
 return struct.pack('<II',f,r).hex()
def normalized(logical):return logical.removesuffix('.xml').removesuffix('.bytes')
def value(typ,b):
 if typ=='bool':assert len(b)==1 and b[0]in[0,1];return bool(b[0])
 if typ in['int32','uint32','float']:
  assert len(b)==4;v=struct.unpack('<'+{'int32':'i','uint32':'I','float':'f'}[typ],b)[0];return v if not isinstance(v,float)or math.isfinite(v)else{'nonfiniteRawHex':b.hex()}
 if typ=='StringId':assert len(b)>=4 and struct.unpack_from('<I',b)[0]+4==len(b);return b[4:].decode()
 if typ in['VInt3','Vector3','Quaternion']:
  fmt={'VInt3':'3i','Vector3':'3f','Quaternion':'4f'}[typ];assert len(b)==struct.calcsize('<'+fmt);return list(struct.unpack('<'+fmt,b))
 if typ.startswith('TArray<')and typ.endswith('>'):
  inner=typ[7:-1];n=struct.unpack_from('<I',b)[0];assert n<=4096;off=4;vs=[]
  for _ in range(n):
   ln=4+struct.unpack_from('<I',b,off)[0]if inner=='StringId'else{'bool':1,'int32':4,'uint32':4,'float':4,'VInt3':12}[inner];vs.append(value(inner,b[off:off+ln]));off+=ln
  assert off==len(b);return vs
 return {'unsupportedNativeType':typ,'rawHex':b.hex()}
queue=collections.deque();programs={};edges=[];seenCombines=set();missing=[];roots=[]
for sid in[14200,16600,16900,14210,14220,14230,16610,16620,16630,16910,16920,16930]:
 logical=skills[sid]['strIdPrefab']['text'];roots.append({'skillId':sid,'logicalPath':logical,'programKey':key('/RawAssets/Shared/'+logical+'.bytes')});queue.append(logical)
def toProgram(logical):
 logical=normalized(logical);queue.append(logical);return 'program:'+key('/RawAssets/Shared/'+logical+'.bytes')
def attachCombine(cid):
 if cid in seenCombines:return
 if cid not in combines:missing.append({'combineId':cid});return
 seenCombines.add(cid);row=combines[cid];path=row['strIdPrefab'].get('text')
 if path:edges.append({'from':'combine:'+str(cid),'to':toProgram(path),'kind':'SkillCombinePrefab','logicalPath':path,'sourceTableKey':cb['sourceKey']})
 for i,f in enumerate(row['astSkillFuncInfo_bytes']['elements']):
  if f['nSkillFuncType']!=55:continue
  ps=[v['iParam']for v in f['astSkillFuncParam_bytes']['elements']];sid=ps[1]
  if sid in skills:
   logical=skills[sid]['strIdPrefab']['text'];edges.append({'from':'combine:'+str(cid),'to':toProgram(logical),'kind':'ChangeSkill55ConfiguredTarget','functionIndex':i,'functionType':55,'parameters':ps,'configuredSkillId':sid,'logicalPath':logical,'qualification':'Handlerreadsparam1 intoreplacementpayload; nativecontextcanremapskillID. Configuredtargetdoesnotresolveeveryactoroverride.'})
while queue:
 logical=normalized(queue.popleft());rawPath='/RawAssets/Shared/'+logical+'.bytes';k=key(rawPath)
 if k in programs:continue
 assert len(programs)<128,'source graph bound'
 f=a.reference/'volume-0'/(k+'.bin')
 if not f.is_file():missing.append({'logicalPath':logical,'key':k});continue
 b=f.read_bytes();assert b[:4]==struct.pack('<I',1001);h=header(b);tracks=[]
 for t in h['tracks']:
  s=schemas[t['typeHash']];events=[]
  for e in t['events']:
   props=[]
   for q in e['properties']:
    fld=s['properties'][q['propertyIndex']];raw=bytes.fromhex(q['rawHex']);assert len(raw)==q['byteLength']and raw[0]in[0,1];v={'reference':q.get('referenceName')}if raw[0]else value(fld['nativeValueTypeName'],raw[1:]);pr={'name':fld['name'],'value':v,'propertyIndex':q['propertyIndex'],'nativeType':fld['nativeValueTypeName'],'nativeFieldOffset':fld['nativeFieldOffset'],'sourceByteOffset':q['byteOffset'],'rawHex':q['rawHex']};props.append(pr)
    provenance={'programKey':k,'track':t['index'],'event':e['index'],'property':fld['name'],'sourceByteOffset':q['byteOffset'],'enabled':t['enabled'],'trackKind':t['kind'],'skinOrAvatarIds':t.get('skinOrAvatarIds'),'conditions':t['conditions'],'startMs':e['startRaw'],'durationMs':e['durationRaw']}
    if isinstance(v,str)and v.lower().startswith('prefab_characters/prefab_hero/'):
     edges.append({'from':'program:'+k,'to':toProgram(v),'kind':'AGEProgramReference','eventClass':s['eventClass'],'logicalPath':v,'proof':provenance,'qualification':'Spawn/referencefieldandgatesretained; notunconditionalexecutionassertion.'})
    if 'SkillCombine'in fld['name']and isinstance(v,int)and v:
     edges.append({'from':'program:'+k,'to':'combine:'+str(v),'kind':'HitCombine','eventClass':s['eventClass'],'proof':provenance});attachCombine(v)
    if fld['name']=='changeSkillID'and isinstance(v,int)and v in skills:
     path=skills[v]['strIdPrefab']['text'];edges.append({'from':'program:'+k,'to':toProgram(path),'kind':'AGEChangeSkillConfiguredTarget','configuredSkillId':v,'logicalPath':path,'proof':provenance,'qualification':'NamedAGEfieldrecordsconfiguredreplacement; cancellationandruntimeoverridesremainseparate.'})
   events.append({'index':e['index'],'sourceByteOffset':e['byteOffset'],'startMs':e['startRaw'],'durationMs':e['durationRaw'],'properties':props})
  tracks.append({'index':t['index'],'typeHash':t['typeHash'],'eventClass':s['eventClass'],'enabled':t['enabled'],'kind':t['kind'],'skinOrAvatarIds':t.get('skinOrAvatarIds'),'conditions':t['conditions'],'flags':t['flags'],'eventFlags9':t['flag9'],'eventFlagsAB':t['flagsAB'],'events':events})
 programs[k]={'key':k,'logicalPath':logical,'canonicalRawPath':rawPath.lower(),'sourceSha256':sha(b),'bytes':len(b),'declaredDurationMs':h['durationRaw'],'flags':h['flags'],'tracks':tracks}
hurt=[];names={0:'physical',1:'magical',2:'true'}
for cid in sorted(seenCombines):
 row=combines[cid]
 for i,f in enumerate(row['astSkillFuncInfo_bytes']['elements']):
  ft=f['nSkillFuncType']
  if ft not in names:continue
  ri=next(i for i,q in enumerate(cb['rows'])if q['iCfgID']==cid);assert struct.unpack_from('<i',combineBytes,152+ri*1048)[0]==cid;hurt.append({'combineId':cid,'sourceRow':ri,'sourceByteOffset':152+ri*1048,'functionIndex':i,'functionType':ft,'damageType':names[ft],'rawFunctionRecord':f,'rawCombineFlags':{k:v for k,v in row.items()if not isinstance(v,dict)},'prefab':row['strIdPrefab'],'qualification':'Rawparameters/growthretainedwithoutguessedunitsoramountformula; effectivepayloadtypecanbeoverriddenbynativeactorstate.'})
adj=collections.defaultdict(list)
for e in edges:adj[e['from']].append(e)
for root in roots:
 visited=set();todo=['program:'+root['programKey']]
 while todo:
  node=todo.pop()
  if node in visited:continue
  visited.add(node);todo.extend(e['to']for e in adj[node])
 root['reachableHurtRecords']=[{'combineId':h['combineId'],'functionIndex':h['functionIndex'],'damageType':h['damageType'],'functionType':h['functionType']}for h in hurt if'combine:'+str(h['combineId'])in visited];root['configuredBranchDamageTypes']=sorted({q['functionType']for q in root['reachableHurtRecords']});root['qualification']='Unionofconfiguredreachablebranchtypes; conditions/skins/replacementstatecanselectsubsets. Notasinglecastdamagepacketortotal.'
expected={14200:[0],16600:[0],16900:[0,1],14210:[1],14220:[1],14230:[1],16610:[0],16620:[0],16630:[1],16910:[0,1],16920:[1],16930:[0]}
assert {x['skillId']:x['configuredBranchDamageTypes']for x in roots}==expected
methodsPath=a.reference/'android-runtime/damage-special-delegator/methods.json';mj=json.loads(methodsPath.read_text());method=next(q for q in mj['methods']if q['functionType']==55);assert method['callbackRva']=='0x371f290';methodProof=[]
for n,addr,ln in [('method',int(method['descriptor'],16),128),('attribute',int(method['attribute'],16),16)]:
 f=methodsPath.parent/f'{addr:x}-{ln}.bin';b=f.read_bytes();j=json.loads(f.with_suffix('.bin.json').read_text());assert len(b)==j['length']==ln and sha(b)==j['sha256'];methodProof.append({'kind':n,'receipt':j,'hex':b.hex()})
assert struct.unpack_from('<I',bytes.fromhex(methodProof[1]['hex']),12)[0]==55
procedures=[]
with (r/'libGameCore-valid.so').open('rb')as f:
 e=ELFFile(f);rel={x['r_offset']:x['r_addend']for s in e.iter_sections()if s['sh_type']=='SHT_RELA'for x in s.iter_relocations()}
 for slot,target in[(0x4b3c070,0x371ea60),(0x4addec8,0x2eaccdc)]:assert rel[slot]==target
 for va,n in[(0x371f290,12),(0x371ece0,80),(0x371ef74,124)]:
  s=next(s for s in e.iter_sections()if s['sh_type']!='SHT_NOBITS'and s['sh_addr']<=va<va+n<=s['sh_addr']+s['sh_size']);b=s.data()[va-s['sh_addr']:va-s['sh_addr']+n];procedures.append({'rva':hex(va),'sha256':sha(b),'instructions':[{'rva':hex(i.address),'bytes':i.bytes.hex(),'operation':i.mnemonic+' '+i.op_str}for i in md.disasm(b,va)]})
out={'schemaVersion':1,'authority':'Retained APKAGE programs, exactregisteredtemplates, resident/sourceSkillCombine table79 andregisterednativehurtcallbacks','codeVersion':'12.1.1.6','resourceQualification':'OriginalAPKAGE/tablebytes; runtimeassetsstartupmerged.7. Selectedtable79residentequalsretainedsourceperbootproof. Noactivecastobserved.','table79':{'sourceKey':cb['sourceKey'],'sha256':cb['sourceSha256'],'recordSize':1048,'recordCount':cb['recordCount'],'residentEqualityLedger':'public/reference/native-equipment/boot-effects.json'},'skillTable':{'key':st['sourceKey'],'sha256':st['sourceSha256'],'recordSize':st['recordSize']},'nativeSchemas':{'path':str(schemaPath),'sha256':sha(schemaBytes),'classes':len(schemas)},'hurtConsumerProof':{'ledger':str(mitPath),'sha256':sha(mitBytes),'metadataEnums':mit['metadataEnums'],'chain':'nSkillFuncType0/1/2 registeredSGSkill::SkillFuncHurtDelegator callbacks→41316e8/413175c/41317d0 pass0/1/2→41310e8→412dda0→412e348 storespayload+fc at412e5c4.','override':'Actorflagbranch412f790 canconvert0/1to2; configuredfunctiontypeisnotunconditionallyfinalpayloadtype.'},'changeSkill55':{'registration':method,'methodProof':methodProof,'sourceProcedures':procedures,'chain':'Registered55→371f290→slot4b3c070→371ea60; readsparam1at371ed08→w21, stp(slot,param1)at371ef84→replacementpayload; dispatch4b34af0.','limits':['NativecontextcanremapconfiguredskillIDs; configuredTDRtargetisretainedwithoutassumingalloverrides.','NoCHANGESKILLduration/cancellationexecutionclaimbeyondsourcegraph.']},'roots':roots,'programs':list(programs.values()),'edges':edges,'hurtRecords':hurt,'missing':missing,'limits':['Graphreachabilitypreservessourceconditional,skin,stopandphaseflags; notallrecordsfireinonecast.','Allsourcehurtparamsandgrowthremainraw; noamount/coefficientunitsasserted.','Mixedphysical/magicalHouYibasic/S1branchesmustnotbeflattenedtooneunqualifiedpacket.','True-damageoverrideactorstatecanchangefinalpayloadtypeevenwhenconfiguredfunctionis0or1.','Nativechilddispatch/filter/cancel/hitlimitsanddynamicreplacementsremainseparate.']}
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(out,indent=2,ensure_ascii=False,allow_nan=False)+'\n');print(json.dumps({'output':str(a.output),'programs':len(programs),'combines':len(seenCombines),'hurtRecords':len(hurt),'types':{r['skillId']:r['configuredBranchDamageTypes']for r in roots}}))

# Keep the runtime bundle small: branch gates and raw programs remain in the JSON ledger.
runtimeRows={root['skillId']:{'skillId':root['skillId'],'nativeHeroId':root['skillId']//100,'slot':(root['skillId']%100)//10,'damageTypes':root['configuredBranchDamageTypes']}for root in roots}
sourceProfile={'codeVersion':'12.1.1.6','ledgerUrl':'/reference/native-combat/skill-damage-types.json','ledgerSha256':sha(a.output.read_bytes()),'mitigationLedgerUrl':'/reference/native-combat/mitigation.json','mitigationLedgerSha256':sha(mitBytes),'skillCombineTableKey':cb['sourceKey'],'skillCombineTableSha256':cb['sourceSha256'],'qualification':'Configured reachable branch types. Conditions and raw evidence remain in JSON; native actor state can override the final payload type.'}
module='// Generated by tools/extraction/build_native_skill_damage_profile.py.\n// Full source programs and branch gates stay in the reference JSON.\nexport type NativeSkillDamageType = 0 | 1 | 2;\nexport type NativeSkillDamageSlot = 0 | 1 | 2 | 3;\nexport interface NativeSkillDamageRoute {\n  readonly skillId: number;\n  readonly nativeHeroId: number;\n  readonly slot: NativeSkillDamageSlot;\n  readonly damageTypes: readonly NativeSkillDamageType[];\n}\nexport const nativeSkillDamageSource = '+json.dumps(sourceProfile,indent=2)+' as const;\nexport const nativeSkillDamageProfile: Readonly<Record<number, NativeSkillDamageRoute>> = '+json.dumps(runtimeRows,indent=2)+';\n\n/** Route keys are native hero ID * 100 plus ability slot * 10; slot 0 is basic. */\nexport function nativeSkillDamageRouteId(nativeHeroId: number, slot: NativeSkillDamageSlot = 0): number {\n  return nativeHeroId * 100 + slot * 10;\n}\n\n/** Mixed or unproven routes have no unambiguous configured type. */\nexport function nativeUnambiguousSkillDamageType(skillId: number): NativeSkillDamageType | undefined {\n  const types = nativeSkillDamageProfile[skillId]?.damageTypes;\n  return types?.length === 1 ? types[0] : undefined;\n}\n\nexport function nativeSkillDamageTypeForRoute(nativeHeroId: number, slot: NativeSkillDamageSlot = 0): NativeSkillDamageType | undefined {\n  return nativeUnambiguousSkillDamageType(nativeSkillDamageRouteId(nativeHeroId, slot));\n}\n'
a.module_output.parent.mkdir(parents=True,exist_ok=True);a.module_output.write_text(module);print(json.dumps({'module':str(a.module_output),'bytes':len(module.encode()),'ledgerSha256':sourceProfile['ledgerSha256'],'mitigationSha256':sourceProfile['mitigationLedgerSha256']}))
