#!/usr/bin/env python3
"""Fortitude119 event entry and original literal/dynamic parameter reader."""
from pathlib import Path
import ast,json,struct,hashlib,math
ROOT=Path(__file__).resolve().parents[2];seed=ROOT/'tools/extraction/build_native_critical_hit.py';text=seed.read_text();ns={'__file__':str(seed),'__name__':'fortitude_entry_setup'}
exec(compile(text[:text.index("if __name__=='__main__':")],str(seed),'exec'),ns)
from unicorn.arm64_const import *
VM,data,dis,rel,REF=map(ns.get,['VM','data','dis','rel','REF']);sha=lambda b:hashlib.sha256(b).hexdigest()
from decode_age_actions import header
parser=ROOT/'tools/extraction/build_native_skill_damage_profile.py'
for name in['key','value']:
 node=next(n for n in ast.parse(parser.read_text()).body if isinstance(n,ast.FunctionDef)and n.name==name);exec(compile(ast.Module(body=[node],type_ignores=[]),str(parser),'exec'),globals())

def registration_fixture(phase,valid=True,bucketPresent=True,functionIndex=0):
 v=VM();v.code(0x4137a60,0x5c);v.code(0x22cb084,0x198);v.slot(0x4be03b8,0x4137a60);v.slot(0x4a4a960,0x22cb084)
 context,actor,component,holder,bucket,buff=range(0x200000,0x206000,0x1000);v.q(context,actor);v.w(context+8,7);v.w(actor+0xc,7 if valid else 8);v.q(actor+0x200,component);v.q(component+0x88,holder);v.w(context+0x110,phase);v.q(context+0x168,buff);v.w(context+0x170,9);v.w(buff+0xc,9);v.u.mem_write(context+0x234,bytes([functionIndex&255]));v.w(bucket+0xc,10);v.w(bucket+8,4);calls=[]
 v.stub(0x4a4ea60,lambda m:None)
 def find(m):
  calls.append(dict(operation='findHolderKey',holder=hex(m.u.reg_read(UC_ARM64_REG_X0)),key=m.u.reg_read(UC_ARM64_REG_W1)))
  out=m.u.reg_read(UC_ARM64_REG_X8);m.u.mem_write(out,bytes(24));m.q(out,bucket if bucketPresent else 0);m.w(out+8,10 if bucketPresent else 0)
 def register(m):
  h=m.u.reg_read(UC_ARM64_REG_X1);calls.append(dict(operation='registerUnitRequest',bucket=hex(m.u.reg_read(UC_ARM64_REG_X0)),buff=hex(struct.unpack('<Q',m.u.mem_read(h,8))[0]),key=m.u.reg_read(UC_ARM64_REG_W2),functionIndex=ns['S32'](m.u.reg_read(UC_ARM64_REG_W3))))
  m.u.mem_write(m.u.reg_read(UC_ARM64_REG_X8),bytes(24))
 def remove(m):
  h=m.u.reg_read(UC_ARM64_REG_X2);calls.append(dict(operation='removeHolderKey',holder=hex(m.u.reg_read(UC_ARM64_REG_X0)),key=m.u.reg_read(UC_ARM64_REG_W1),buff=hex(struct.unpack('<Q',m.u.mem_read(h,8))[0])))
 v.stub(0x4a93340,find);v.stub(0x4a931f8,register);v.stub(0x4a93350,remove);v.reg(UC_ARM64_REG_X0,context);returned=v.start(0x4137ab0)
 return dict(input=dict(phase=phase,validActorGeneration=valid,bucketPresent=bucketPresent,functionIndex=functionIndex),calls=calls,handlerReturned=returned)

def parameter_fixture(row,paramIndex=1,growthEnabled=True,overlayEnabled=True,level=1,overlay=1,baseOverride=None,growthOverride=None):
 v=VM()
 for a,n in[(0x36ad8e8,0xa8),(0x36adbac,0x208),(0x2b04520,0x6c)]:v.code(a,n)
 v.slot(0x4ab60a0,0x2b04520);v.stub(0x4a4e9c8,lambda m:m.reg(UC_ARM64_REG_W0,0));v.q(0x2000b0,0x201000);v.u.mem_write(0x201000,row);v.w(0x20006c,level);v.w(0x200070,overlay)
 entries=[]
 if baseOverride is not None:entries.append((paramIndex*10,baseOverride))
 if growthOverride is not None:entries.append((paramIndex*10+190,growthOverride))
 v.q(0x200138,0x202000);v.w(0x200154,len(entries))
 for i,(k,n)in enumerate(entries):v.w(0x202000+i*8,k);v.w(0x202004+i*8,n)
 v.reg(UC_ARM64_REG_X0,0x200000);v.reg(UC_ARM64_REG_W1,119);index=v.start(0x36ad8e8);assert index==0
 v.reg(UC_ARM64_REG_X0,0x200000);v.reg(UC_ARM64_REG_W1,index);v.reg(UC_ARM64_REG_W2,paramIndex);v.reg(UC_ARM64_REG_W3,int(growthEnabled));v.reg(UC_ARM64_REG_W4,int(overlayEnabled));result=v.start(0x36adbac)
 return dict(input=dict(parameterIndex=paramIndex,growthEnabled=growthEnabled,overlayEnabled=overlayEnabled,level6c=level,overlay70=overlay,baseOverride=baseOverride,growthOverride=growthOverride),functionIndex=index,result=result)

if __name__=='__main__':
 profilePath=ROOT/'public/reference/native-equipment/profile.json';profile=json.loads(profilePath.read_bytes());item=next(r for r in profile['rows']if r['id']==1421);effect=next(e['value']for e in item['effects']['nonzeroElements']if e['value']['dwID']==914211);assert effect['wUniquePassiveGroup']==14211
 decoded=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'];index,row=next((i,r)for i,r in enumerate(decoded)if r['iCfgID']==914211);raw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052';offset=152+index*1048;rowBytes=raw[offset:offset+1048];fn=next(f for f in row['astSkillFuncInfo_bytes']['elements']if f['nSkillFuncType']==119);params=[p['iParam']for p in fn['astSkillFuncParam_bytes']['elements']];growth=[p['iParam']for p in fn['astSkillFuncGroup_bytes']['elements']];extra=[p['iParam']for p in fn['astSkillFuncExtraParam_bytes']['elements']];assert params==[0,600]+[0]*17 and not any(growth+extra);assert row['iGrowthBuffID']==0
 logical=row['strIdPrefab']['text'];k=key('/RawAssets/Shared/'+logical+'.bytes');program=(REF/'volume-0'/(k+'.bin')).read_bytes();h=header(program);assert h['complete']and len(program)==141
 schemas={}
 for folder in['age-native-schemas','age-damage-schemas']:
  p=REF/'android-runtime'/folder/'schemas.json';schemas.update({s['eventTypeHash']:s for s in json.loads(p.read_bytes())['classes']})
 tracks=[]
 for t in h['tracks']:
  schema=schemas.get(t['typeHash']);events=[]
  for e in t['events']:
   props=[]
   for p in e['properties']:
    entry=dict(index=p['propertyIndex'],sourceByteOffset=p['byteOffset'],rawHex=p['rawHex']);b=bytes.fromhex(p['rawHex'])
    if schema:
     f=schema['properties'][p['propertyIndex']];entry.update(name=f['name'],nativeType=f['nativeValueTypeName'],nativeFieldOffset=f['nativeFieldOffset'],value={'reference':p.get('referenceName')}if b[0]else value(f['nativeValueTypeName'],b[1:]))
    props.append(entry)
   events.append(dict(startMs=e['startRaw'],durationMs=e['durationRaw'],properties=props))
  tracks.append(dict(index=t['index'],eventClass=schema['eventClass']if schema else None,typeHash=t['typeHash'],enabled=t['enabled'],kind=t['kind'],flags=t['flags'],conditions=t['conditions'],events=events))
 capturePath=REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json';capture=json.loads(capturePath.read_bytes());assert capture['stableUsedBytes'];cls=next(c for c in capture['classes']if c['className']=='SGSkill::SkillFuncHurtDelegator');method=next(m for m in cls['methods']if m['functionType']==119);assert method['methodIndex']==30 and method['callbackRva']=='0x4137ab0';receipts=[]
 for name in['SkillFuncHurtDelegator-method-30','SkillFuncHurtDelegator-attribute-30']:
  pair=[]
  for label in[name,'end-'+name]:
   c=next(c for c in capture['captures']if c['name']==label);b=Path(c['receipt']['output']).read_bytes();assert sha(b)==c['receipt']['sha256'];pair.append(b);receipts.append(dict(name=label,receipt=c['receipt'],bytesHex=b.hex()))
  assert pair[0]==pair[1]
  if 'method' in name:assert struct.unpack_from('<Q',pair[0],104)[0]==0x72faec6000+0x4137ab0
  else:assert struct.unpack_from('<II',pair[0],8)==(1,119)
 registration=[registration_fixture(*args)for args in[(0,),(1,),(2,),(0,False),(2,False),(0,True,False),(0,True,True,-1)]];assert [len(f['calls'])for f in registration]==[2,0,1,0,0,2,2]
 assert all(c['key']==119 for f in registration for c in f['calls'])
 cases=[{},dict(growthEnabled=False),dict(baseOverride=900),dict(baseOverride=900,growthEnabled=False),dict(growthOverride=10,level=3,overlay=2),dict(paramIndex=0),dict(baseOverride=1200,overlay=2),dict(growthOverride=10,level=3,overlay=2,overlayEnabled=False)]
 parameter=[parameter_fixture(rowBytes,**c)for c in cases];assert [f['result']for f in parameter]==[600,600,900,600,1240,0,2400,1220]
 links={0x4be03b8:0x4137a60,0x4a4a960:0x22cb084,0x4b37ef8:0x36ad8e8,0x4b37f48:0x36adbac,0x4ab60a0:0x2b04520};assert all(rel[a]==b for a,b in links.items())
 regions=[('whole119registeredentry',0x4137a60,0x5c),('wholegenericregistrationphaseownership',0x22cb084,0x198),('wholefunction119indexlookup',0x36ad8e8,0xa8),('wholeliteral/dynamicparameterreader',0x36adbac,0x208),('wholetypedparameter-mapbinarylookup',0x2b04520,0x6c)]
 proof=dict(schemaVersion=1,status='event-registration-and-parameter-inputs-not-a-direct-stat',authority='Exact item/combine/program sources, paired typedHurtDelegator119 registration and original whole entry/registration/lookup/parameter host fixtures. No target calls.',nativeImage=dict(sourceSha256=ns['manifest']['sourceSha256'],derivedSha256=ns['manifest']['derivedSha256']),dependencies=[dict(path=str(profilePath.relative_to(ROOT)),sha256=sha(profilePath.read_bytes()))],source=dict(itemId=1421,itemName=item['name'],effect=effect,combineId=914211,sourceRow=index,byteOffset=offset,rowSha256=sha(rowBytes),rowBytesHex=rowBytes.hex(),tableSha256=sha(raw),prefab=logical,parameters=params,growth=growth,extra=extra,fields={n:row[n]for n in['bAgeImmeExcute','bAgeImmeStop','bOverlayRule','iOverlayMax','iDuration','bGrowthType','iGrowthBuffID']}),program=dict(key=k,sha256=sha(program),bytes=len(program),bytesHex=program.hex(),declaredDurationMs=h['durationRaw'],tracks=tracks),registration=dict(family=cls['className'],method=method,manifestSha256=sha(capturePath.read_bytes()),pairedCaptures=receipts),registrationFixtures=registration,parameterFixtures=parameter,relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in regions],contract=dict(entry='119isregisteredthroughHurtDelegator,notPropertyDelegator.4137AB0→4137A60 forwardskey119to22CB084. No PropertyID/getter/cap grant isestablishedbythisentry.',phase='Validcontextactorhandle:phase0selectsActor200+88holder/key119, thenregisterscontext168Buffhandle withsignedcontext234functionindex. Phase2 removeskey119withsameBuffhandle. Phase1/other andinvalidactorhandle skipgenericregistrationbody. Entrywrapperreturns1 independently.',parameters='Originalfunctionlookupfinds119atindex0. Param1literal600/zeroGrowth/extra isonlysourceinput. Reader36ADBAC w3=0 returnsliteralrawParam immediately, ignoringdynamicmap/overlay; w3bit0true checksBuff138 sortedmapkey10forParam1base andkey200forgrowth. Withrow3A4zero skips externalgrowthresolver,then result=wrap32((base+(w4bit0?ctx6C−1:1)*growth)*ctx70).',dynamic='Preparedmapoverride900 isreadwhenw3true,ignoredwhenfalse. RuntimeADGwriter/selectedcallmode mustbejoinedbeforeassigninglive600+levelcurve. Sourcequantity600 isnot itselfaProperty600orflatdamage600claim.',ownership='Registrationbindsowningactorholder andexactBuffhandle,notdirectHurtData mutation. Factoryunitcreation/registrationstorage endpoint isexplicit; receiverconsumer remainsseparate.'),fixtureContract=dict(actual=['whole119wrapperand22CB084phase/ownerguards','wholefunctionindexlookup','whole36ADBACparameterreaderand2B04520sortedmaplookup'],endpoints=['Holderkeylookup returns explicitpreparedbucket; genericunitregistration/removal endpoints recordoriginalarguments, noeventstore/factoryallocationexecuted','Debug/hooks inert; bucketrefs avoiddestruction','Parameterdictionary explicittypedentries; nooverridesbeyondnamedcontrols;row3A4zero'],targetCalls=0),limits=['No directstatwriter/propertybaseline/cap inferred: requestedfortitude-stat filename intentionallynotcreated.','Actualevent119receiver/order/formula andnativeBuffExtraEffectUnit concreteinstallation remainseparate proofs.','RootADG1421E21source/runtimewriter, conditionalprogramadmission andlevelrefresh areseparate.','No nativecapture, applicationcollection orGame edits.'])
 factoryLinks={0x4ab8fb8:0x2b3ee08,0x4a931f8:0x280e10c,0x4b9f280:0x3c51cdc,0x4b9f270:0x3c51bf4,0x49f9e00:0x236ded8,0x4ab8f98:0x2b3e598,0x4a46590:0x22823cc,0x4acb0f8:0x2cb8d34}
 assert all(rel[a]==b for a,b in factoryLinks.items())
 factoryRegions=[('wholeunitregistrationandfallback',0x280e10c,0x1e8),('wholefactorymapinitializer',0x2b3ecb8,0x11c),('wholefactorykeylookup',0x2b3ee08,0x184),('wholerecursivedescriptorenumerator',0x3c51cdc,0x11c),('wholelocalattributegetter',0x3c51bf4,0xe8),('wholeBuffExtraEffectUnitclassgetter',0x36623e0,0x164),('wholeCustomSkillFuncAttributecopy',0x236ded8,0x64),('wholeExtraEffectUnitdeclaredbasegetter',0x22823cc,0x90),('wholeBuffAbilityObjdirectchildcandidategetter',0x2cb92c4,0x90)]
 proof['factorySourceAudit']=dict(status='exact-key-width-proved-concrete119-selection-unjoined',relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in factoryLinks.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in factoryRegions],contract=['280E144 forwards requested key119 unchanged into2B3EE08; invalid/missing factory result takes genericBuffAbilityObj fallback39D5F00. This does not establish that119 actually misses the native map.','2B3ECB8 requests recursive descendant enumeration3C51CDC with skipAbstract=true and inheritedAttribute=false. Each admitted descriptor contributes the full32-bit attribute+C loaded at2B3ED60 to the sorted map.','BuffExtraEffectUnit getter36623E0 writes full32-bit0x1200 at stack attribute+C (36624A0/A4). Constructor236DED8 copies it unchanged with LDRW/STRW at236DF20/24. It is exact map key4608 on this path; no18<<8 decoding is performed.','BuffExtraEffectUnit getter declares base via4A46590=22823CC (literalLogicUnit), while factory enumeration starts4ACB0F8=2CB8D34. Membership in this factory descendant set is not established by its name or attribute.','Known descriptor snapshots authenticate BuffAbilityObj child-count1 and BuffExtraEffectUnit child-count0, but do not authenticate the pointer in the intervening child array. The fresh gate factory singleton was null. These observations cannot establish a complete current factory map or119 miss.'],fixtureAdmission='Registration fixtures above retain explicit prepared holder buckets and intercepted unit-registration endpoints. Static factory code receipts do not replace those endpoints with a claimed actual119 factory result.')
 proof['factorySourceAudit']['boundedSlotFilter']=dict(slotRva='0x4acb0f8',method='One executable-word filter for LDR64 unsigned offsetF8 with preceding same-register ADRP page4ACB000 within28instructions; inspect matched local sequences and reject intervening base-register overwrites. No whole-image disassembly.',candidateGetterRva='0x2cb92c4',conclusion='2CB9318 calls exact BuffAbilityObj getter then2CB9330 adds it as base. This abstract child getter attaches no local attribute or class factory; source name bytes at102F598 remain encoded. Exact live descriptor identity and complete initialized descendant set remain unjoined; no119 map miss is inferred.')
 proof['limits'].append('Native factory key119 presence/absence and its concrete selected unit remain unjoined; BuffExtraEffectUnit key4608 alone does not prove generic fallback for119.')
 out=ROOT/'public/reference/native-equipment/fortitude-entry.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),registrationFixtures=len(registration),parameterFixtures=len(parameter))))
