#!/usr/bin/env python3
"""Arcane boots function25 Property8 grant/removal and growth; offline only."""
from pathlib import Path
import json,struct,hashlib
ROOT=Path(__file__).resolve().parents[2];base=ROOT/'tools/extraction/build_native_critical_hit.py';text=base.read_text();env={'__file__':str(base),'__name__':'flat_pierce_setup'}
exec(compile(text[:text.index("if __name__=='__main__':")],str(base),'exec'),env)
from unicorn.arm64_const import *
VM,data,dis,rel=map(env.get,['VM','data','dis','rel']);REF=env['REF'];sha=lambda b:hashlib.sha256(b).hexdigest()
encode=lambda n:(((n&0xffffffff)>>19)|((n&0xffffffff)<<13))&0xffffffff
links={0x4bee390:0x4310fe0,0x4bee328:0x430ed80,0x4bee310:0x430e710,0x4addec8:0x2eaccdc,0x4addea0:0x2eacb94,0x4addeb0:0x2eacba8,0x4adde80:0x2eac5f0,0x4adde90:0x2eacb4c,0x4ac4c48:0x2c2f8d0,0x4ac4c58:0x2c2f9b4,0x4ac4a78:0x2c2cc44,0x4bdadb0:0x40d46cc,0x4b38080:0x36af850}
assert all(rel[k]==v for k,v in links.items())
ranges=[('registered25',0x4310fe0,0x74),('generic property modifier',0x430ed80,0x520),('amount computation',0x430e710,0x3b4),('parameter reader',0x2eaccdc,0x100),('growth amount',0x2eacb94,0x64),('growth level',0x2eac5f0,0x55c),('growth divisor',0x2eacb4c,0x48),('flat add/remove',0x2c2f8d0,0x1c8),('flat58 setter',0x2c2cc44,0x220),('encoded decoder',0x40d46cc,12),('Property8 snapshot getter',0x2c7ada0,0x20),('Property8 initializer',0x2fd11b4,0x30),('configured growth cap',0x36af850,0x30)]

def fixture(row,baseAmount,growth,level,removeLevel=None):
 v=VM()
 for _,a,n in ranges:v.code(a,n)
 for k,t in links.items():v.slot(k,t)
 C,A,V,BUFF,ROW,LEVEL,PROP=range(0x200000,0x207000,0x1000)
 for a in [C,C+0x18]:v.q(a,A);v.w(a+8,7)
 v.w(A+8,2);v.w(A+0xc,7);v.q(A+0x188,V);v.w(A+0x190,13);v.w(V+0xc,13);v.q(V+0x78,LEVEL);v.q(V+0x288,PROP)
 v.q(0x4b83a58,0x209000);v.q(0x209000,0x20a000);v.q(0x20a358,0x20b000);v.q(0x20b728,0x20c000);v.w(0x20c054,15)
 v.q(C+0x168,BUFF);v.w(C+0x170,8);v.w(BUFF+8,2);v.w(BUFF+0xc,8);v.q(BUFF+0xb0,ROW);v.u.mem_write(ROW,row);v.w(BUFF+0x70,1)
 v.w(C+0x60,25);v.w(C+0x68+4,baseAmount);v.w(C+0xb4+4,growth);v.w(C+0x224,1)
 for slot in [0x4a4ea60,0x4a4e9c0]:v.stub(slot,lambda m:None)
 for slot in [0x4a4e9e8,0x4ac4b48,0x4aeb6c0,0x4aeb6d0]:v.stub(slot,lambda m:m.reg(UC_ARM64_REG_W0,0))
 # Bounded non-gameplay handle cleanup endpoint; source reference effects excluded.
 for a in [0x2d2d5f8,0x2c470f0]:v.ensure(a,4);v.u.mem_write(a,bytes.fromhex('c0035fd6'))
 def decoded():
  raw=struct.unpack('<I',v.u.mem_read(PROP+0x58,4))[0];n=((raw>>13)|(raw<<19))&0xffffffff;return n-2**32 if n>>31 else n
 steps=[]
 for phase,lv in [(0,level),(2,level if removeLevel is None else removeLevel)]:
  v.w(LEVEL+0x28,encode(lv));v.w(C+0x110,phase);v.reg(UC_ARM64_REG_X0,C);v.start(0x4311048)
  steps.append(dict(phase=phase,sourceLevel=lv,cached114=v.read(C+0x114),property8Flat58=decoded()))
 return dict(input=dict(base=baseAmount,growth=growth,level=level,removeLevel=removeLevel),steps=steps)

if __name__=='__main__':
 table=REF/'volume-0/d87f9dff4a929959.bin';raw=table.read_bytes();assert sha(raw)=='7c9d730f7404faa8c88a44f9f92863c576bf3883c4d5ed06485c1950091c3052'
 decoded=json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows'];selected=[];fixtures=[]
 for cid,amount,growth,mode in [(914245,60,4,1),(9142451,0,1,31)]:
  index,r=next((i,r)for i,r in enumerate(decoded)if r['iCfgID']==cid);off=152+index*1048;row=raw[off:off+1048];assert row[0x39b]==r['bGrowthType']==mode
  f=next(f for f in r['astSkillFuncInfo_bytes']['elements']if f['nSkillFuncType']==25);params=[p['iParam']for p in f['astSkillFuncParam_bytes']['elements']];groups=[p['iParam']for p in f['astSkillFuncGroup_bytes']['elements']];assert params==[0,amount]+[0]*17 and groups==[0,growth]+[0]*17
  selected.append(dict(combineId=cid,sourceRow=index,byteOffset=off,rowSha256=sha(row),rowBytesHex=row.hex(),growthMode=mode,parameters=params,growth=groups,overlayRule=r['bOverlayRule'],maximum=r['iOverlayMax'],prefab=r['strIdPrefab']['text']))
  for level in [1,2,3,4,7,15,16]:
   result=fixture(row,amount,growth,level,level+1);expected=amount+growth*((min(level,15)-1)//max(mode//10,1));assert result['steps'][0]['property8Flat58']==expected and result['steps'][1]['property8Flat58']==0;fixtures.append(dict(combineId=cid,**result))
 capturePath=REF/'recovered/current-tutorial/lian-po-amount-methods-1028-b/schemas.json';capture=json.loads(capturePath.read_bytes());assert capture['stableUsedBytes'];cls=next(c for c in capture['classes']if c['className']=='SGSkill::SkillFuncPropertyDelegator');method=next(m for m in cls['methods']if m['functionType']==25);assert method['methodIndex']==9 and int(method['callbackRva'],16)==0x4311048
 receipts=[]
 for name in ['SkillFuncPropertyDelegator-method-9','SkillFuncPropertyDelegator-attribute-9']:
  records=[]
  for label in [name,'end-'+name]:
   cap=next(c for c in capture['captures']if c['name']==label);b=Path(cap['receipt']['output']).read_bytes();assert sha(b)==cap['receipt']['sha256'];records.append(b);receipts.append(dict(name=label,receipt=cap['receipt'],bytesHex=b.hex()))
  assert records[0]==records[1]
  if 'method' in name:assert struct.unpack_from('<Q',records[0],104)[0]==0x72faec6000+0x4311048
  else:assert struct.unpack_from('<II',records[0],8)==(1,25)
 equipmentPath=ROOT/'public/reference/native-equipment/profile.json';equipment=json.loads(equipmentPath.read_bytes());item=next(r for r in equipment['rows']if r['id']==1424);effects=[e['value']for e in item['effects']['nonzeroElements']if e['value']['dwID']in[914245,9142451]];assert [(e['dwID'],e['wUniquePassiveGroup'])for e in effects]==[(914245,1424),(9142451,0)]
 battlePath=REF/'volume-0/2903ea52db98459f.bin';battle=battlePath.read_bytes();assert sha(battle)=='a8a45fc80e59b29556f283476167f9720c53b2099d866610efd301c721d7d3bf' and struct.unpack_from('<i',battle,152+0x54)[0]==15
 bootPath=ROOT/'public/reference/native-equipment/boot-effects.json'
 proof=dict(schemaVersion=1,authority='Exact item/combine source rows, paired typed callback registration, original function25/add/remove/growth/setter host fixtures; no target calls.',nativeImage=dict(sourceSha256=env['manifest']['sourceSha256'],derivedSha256=env['manifest']['derivedSha256']),dependencies=[dict(url='/reference/native-equipment/'+p.name,sha256=sha(p.read_bytes()))for p in [equipmentPath,bootPath]],growthCapSource=dict(tableId=208,key=battlePath.stem,sha256=sha(battle),selectedRowOffset=152,fieldOffset='0x54',cap=15),item=dict(id=1424,name=item['name'],effects=effects),selectedRows=selected,registeredCallback=dict(method=method,manifestSha256=sha(capturePath.read_bytes()),receipts=receipts),tableSha256=sha(raw),fixtures=fixtures,relocations=[dict(slotRva=hex(k),targetRva=hex(v))for k,v in links.items()],code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),assembly=dis(a,l))for n,a,l in ranges],contract=dict(handler='Registered25→4311048→4310FE0 selectsProperty8; actualtype25 setsadd=true. Param0=0 selects flat58 addition/removal through2C2F8D0/2C2F9B4 andoriginalsetter2C2CC44.',growth='Mode1 and31 both select original source soullevel throughmode%10=1. Divisor=max(floor(mode/10),1). Resolvedlevel is min(sourceSoulLevel,configuredgrowthCap15), since row iGrowthLevelMax0 selects table208+54. Growth=wrap32(trunc((resolvedlevel−1)/divisor)*coefficient). For selectedpositivelevel, main=60+4*(level−1);second=floor((level−1)/3). Sum onlywhenbothselectedeffectsactive.',levelLifecycle='Enter samples currentresolvedsourcelevel and storesamountcontext114. Leave subtractscached114, evenafter suppliedlevelchange. No automaticlevel-uprefreshcaller isestablished; browserrefreshrequiresseparatepositivejoin orexplicitproductpolicy.',uniqueness='Item effect914245 hasuniquegroup1424;9142451 group0. Existing equipmentgroup arbitration enablesallgroup0 records; nonzerogroups select oneprioritywinner. Theyare independentrecords, so the second is not replacedbythemain effect merelybecause bothbelongtothesameboot.',getter='Property8 outerindex108+8*48=288 ismodified throughitsinnerpointer. Snapshot2C7ADB4 reads cachedTotalpointerValueProperty2A0 via4AC4B48 andstores snapshot1C. FullTotal aggregation/clamps andmitigationconsumer remainseparate existingadmissions.',mana='914245 alsohasfunction58mana effect. It isexcluded: no manaapplication/lifecycle isclaimed. Thisdoesnotinvalidate selected25source grant, butwholebootfidelity remainsincomplete.'),fixtureContract=dict(actual=['whole registered25 andgenericmodifier','wholeordinaryamountfunction withzerooptionalcoefficients','actualparameterreader/growthlevel/divisor/arithmetic','originalflat58add/remove andencodedsetter'],endpoints=['Debug/hotfix endpoints inert','OptionalAD/AP/HP getters return0; alltheir selectedcoefficients0','Referencecleanup endpoint inert; no Action/Buffmembership invoked','Preparedoriginalsourcelevelencodedproperty andvalidhandles; no overridearrays ormodifiers'],targetCalls=0),limits=['No activelevel-uprefresh observer/caller binding oractualequipmentactivationobserved.', 'Duplicateownership/removal is not generalized: group1424 samecombine active preference can preserve the earlier active context snapshot; group0 second effect still has separate rule4/max1 context replacement. Full duplicate purchase/remove ordering requires its own lifecycle admission.','Itemgroup arbitration is retained byseparatebootproof; full EquipmentManager activation/removal isnotjointlyexecuted.','No manaeffect orunknownbootstat enabled.','No universalruntimeTotal/finaldamage equality claimed.'])
 out=ROOT/'public/reference/native-equipment/flat-pierce.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(proof=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
