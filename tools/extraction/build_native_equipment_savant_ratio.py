#!/usr/bin/env python3
"""Savant's Wrath fn62: original Property2 finalRatio68 apply/undo."""
from pathlib import Path
import json,struct,hashlib
ROOT=Path(__file__).resolve().parents[2];seed=ROOT/'tools/extraction/build_native_critical_hit.py';ns={'__file__':str(seed),'__name__':'savant_ratio_setup'}
exec(compile(seed.read_text().split("\nif __name__=='__main__':")[0],str(seed),'exec'),ns)
VM,data,dis,rel,REF=[ns[k]for k in['VM','data','dis','rel','REF']]
from unicorn.arm64_const import *
sha=lambda b:hashlib.sha256(b).hexdigest()
encode=lambda n:(((n&0xffffffff)>>19)|((n&0xffffffff)<<13))&0xffffffff
S32=ns['S32']
regions=[('registered62entry',0x4313768,0x5c),('wholePropertyFinalRatiohelper',0x430ec68,0x118),('wholecachedparameterreader',0x2eaccdc,0x100),('wholeencodedfinalRatio68setter',0x2c2dcb8,0x20c),('encodedintegerdecoder',0x40d46cc,12)]
links={0x4bee470:0x4313768,0x4bee320:0x430ec68,0x4addec8:0x2eaccdc,0x4ac4af8:0x2c2dcb8,0x4bdadb0:0x40d46cc}
assert all(rel[a]==b for a,b in links.items())

def fixture(params,initial=0,phases=(0,1,2),leaveParam3=None):
 v=VM()
 for _,a,n in regions:v.code(a,n)
 for a,b in links.items():v.slot(a,b)
 context,actor,value,prop,buff=range(0x200000,0x205000,0x1000)
 v.q(context,actor);v.w(context+8,7);v.w(actor+0xc,7);v.q(actor+0x188,value);v.w(actor+0x190,8);v.w(value+0xc,8);v.q(value+0x168,prop);v.w(prop+0x84,2);v.w(prop+0x68,encode(initial))
 v.q(context+0x168,buff);v.w(context+0x170,9);v.w(buff+0xc,9);v.w(context+0x60,62);v.u.mem_write(context+0x68,struct.pack('<19i',*params));v.w(context+0x114,777)
 v.stub(0x4a4ea60,lambda m:None);v.stub(0x4a4e9e8,lambda m:m.reg(UC_ARM64_REG_W0,0))
 steps=[]
 for phase in phases:
  if phase==2 and leaveParam3 is not None:v.w(context+0x74,leaveParam3)
  v.w(context+0x110,phase);v.reg(UC_ARM64_REG_X0,context);result=v.start(0x43137b8);raw=struct.unpack('<I',v.u.mem_read(prop+0x68,4))[0];decoded=S32(((raw>>13)|(raw<<19))&0xffffffff)
  steps.append(dict(phase=phase,currentCachedParameter3=v.read(context+0x74),finalRatio68=decoded,encoded68Hex=bytes(v.u.mem_read(prop+0x68,4)).hex(),cached114=v.read(context+0x114),returned=result))
 return dict(input=dict(parameters=params,initialFinalRatio68=initial,phases=list(phases),leaveParameter3=leaveParam3,validActorValueHandles=True,parameterOverrideArrayCount=0,propertyCallbackListsEmpty=True,property140False=True),steps=steps)

if __name__=='__main__':
 profilePath=ROOT/'public/reference/native-equipment/profile.json';profile=json.loads(profilePath.read_bytes());item=next(v for v in profile['rows']if v['id']==1232);effect=next(v['value']for v in item['effects']['nonzeroElements']if v['value']['dwID']==912320);assert effect['wUniquePassiveGroup']==1232
 decoded=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'];index,row=next((i,r)for i,r in enumerate(decoded)if r['iCfgID']==912320);raw=(REF/'volume-0/d87f9dff4a929959.bin').read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052';offset=152+index*1048;rowBytes=raw[offset:offset+1048];fn=next(v for v in row['astSkillFuncInfo_bytes']['elements']if v['nSkillFuncType']==62);params=[v['iParam']for v in fn['astSkillFuncParam_bytes']['elements']];growth=[v['iParam']for v in fn['astSkillFuncGroup_bytes']['elements']];extras=[v['iParam']for v in fn['astSkillFuncExtraParam_bytes']['elements']];assert params==[1,0,0,3000]+[0]*15 and not any(growth+extras);assert [row[k]for k in['bAgeImmeExcute','bAgeImmeStop','bOverlayRule','iOverlayMax','iDuration']]==[0,0,4,1,-1]
 cases=[dict(),dict(initial=500,phases=(0,2)),dict(initial=5000,phases=(1,3)),dict(initial=-3500,phases=(0,2)),dict(initial=2147483647,phases=(0,2)),dict(phases=(0,2),leaveParam3=3500),dict(phases=(0,0,2,2)),dict(phases=(2,))]
 fixtures=[fixture(params,**c)for c in cases];controls=[fixture([p0,99,88,3000]+[0]*15,phases=(0,2))for p0 in[0,-1]]
 expected=[[3000,3000,0],[3500,500],[5000,5000],[-500,-3500],[-2147480649,2147483647],[3000,-500],[3000,6000,3000,0],[-3000]]
 assert [[s['finalRatio68']for s in f['steps']]for f in fixtures]==expected;assert all([s['finalRatio68']for s in f['steps']]==[3000,0]for f in controls);assert all(s['cached114']==777 and s['returned']==1 for f in fixtures+controls for s in f['steps'])
 capturePath=REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json';capture=json.loads(capturePath.read_bytes());assert capture['stableUsedBytes'];cls=next(c for c in capture['classes']if c['className']=='SGSkill::SkillFuncPropertyDelegator');method=next(m for m in cls['methods']if m['functionType']==62);assert method['methodIndex']==26 and method['callbackRva']=='0x43137b8';receipts=[]
 for name in['SkillFuncPropertyDelegator-method-26','SkillFuncPropertyDelegator-attribute-26']:
  pair=[]
  for label in[name,'end-'+name]:
   c=next(c for c in capture['captures']if c['name']==label);b=Path(c['receipt']['output']).read_bytes();assert sha(b)==c['receipt']['sha256'];pair.append(b);receipts.append(dict(name=label,receipt=c['receipt'],bytesHex=b.hex()))
  assert pair[0]==pair[1]
  if 'method' in name:assert struct.unpack_from('<Q',pair[0],104)[0]==0x72faec6000+0x43137b8
  else:assert struct.unpack_from('<II',pair[0],8)==(1,62)
 helper=dis(0x430ec68,0x118);assert '430ecb4: mov w1, #3'in helper and '430ecb8: mov w2, wzr'in helper and '430ed08: mov w1, #3'in helper and '430ed0c: mov w2, wzr'in helper;assert '430ecf8: add w1, w0, w21'in helper and '430ed4c: sub w1, w0, w21'in helper;assert '2c2dde8: str w9, [x19, #0x68]'in dis(0x2c2dcb8,0x20c)
 proof=dict(schemaVersion=1,authority='Exact source item/combine, paired typed62registration and whole original62/helper/parameterreader/encoded68setter host fixtures; no targetcalls.',nativeImage=dict(sourceSha256=ns['manifest']['sourceSha256'],derivedSha256=ns['manifest']['derivedSha256']),dependencies=[dict(path=str(profilePath.relative_to(ROOT)),sha256=sha(profilePath.read_bytes()))],source=dict(itemId=1232,itemName=item['name'],effect=effect,combineId=912320,sourceRow=index,byteOffset=offset,rowSha256=sha(rowBytes),tableSha256=sha(raw),rowBytesHex=rowBytes.hex(),prefab=row['strIdPrefab']['text'],parameters=params,growth=growth,extras=extras,fields={k:row[k]for k in['bAgeImmeExcute','bAgeImmeStop','bOverlayRule','iOverlayMax','iDuration','bGrowthType','iGrowthBuffID']}),registration=dict(family=cls['className'],method=method,manifestSha256=sha(capturePath.read_bytes()),pairedCaptures=receipts),fixtures=fixtures,ignoredParameterControls=controls,property=dict(id=2,outerSlotOffset='0x168',accumulator='finalRatio68',sourceParameter=3,sourceContribution=3000),relocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in regions],contract=dict(binding='Typed62callback43137B8→4BEE470=4313768 selectsProperty2 throughspecial4BEE320=430EC68. Itdoesnotcallgeneric430ED80. Property2outer108+2*30=168 holdsinnerpointer.',amount='OnlyParam3read through2EACCDC withindex3/growth=false. AuthoredParam0=1 isignored bythishandler, asareParam1/2; nogenericmode1percent64interpretation. OrdinarycachedParam3=3000, overridearraycount0 gives3000withoutgrowth/overlay.',accumulator='Phase0 decodesinner68,ADDWcurrent+Param3,thenoriginal2C2DCB8setsROR19encoded68. Phase2 re-readsParam3andSUBWcurrent−Param3; no amountcache114 iswritten orused. Phase1andother valuesleave68unchanged.32-bitwrappingissignificant; balancedfixedparameterenter/leave restoresinitial68.',lifecycle='Repeatedenters addagain; aLeavewithoutEnter subtracts. Context/AGE/rule4/equipmentadmission mustprovidecorrectpairing. IfParam3changesbeforeLeave,source subtractsthen-currentparameter (control3000→3500 leaves−500). Thisisdifferentfromgeneric57cached114removal.',getter='Property2ordinarygetter final68stage independentlyownedbysibling proof. Forfinal68=3000, factor10000+3000 is13000 underotherneutralterms; exactsignedwidth/truncation/cap orderingbelongsgetterproof. No35percent/UItextassumption.'),fixtureContract=dict(actual=['wholeoriginalregistered62entry','wholespecialPropertyFinalRatiohelper','wholeoriginalcachedparameterreader','wholeoriginalencodedfinalRatio68setterwithcallbacklistsempty'],endpoints=['Debug/hotfixchecksdisabled','Preparedvalidactor/value/innerpropertyandBuffhandles','Cachedliteralparametersdirectlysuppliedfromauthenticatedrow; Buff160overridearraycount0','Property140false; subscriberlistsE8/104/120empty'],targetCalls=0),limits=['No runtime/Game edits ornewnativecollection.','SelectedAGE/equipmentactivation, uniquegroup/rule4timing/ownership anddynamicparameterwritersareseparate rootproofs.','CurrentProperty2base/growth/function, ordinarygetter/caps/finalrounding andsourceactorstatsareseparate siblingproof.','AnunqualifiedallAP*1.3 claim isnotmadebeforegetter/capcomposition.'])
 out=ROOT/'public/reference/native-equipment/savant-ratio.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures)+len(controls))))
