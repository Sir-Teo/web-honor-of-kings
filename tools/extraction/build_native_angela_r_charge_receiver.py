"""ChargeSkillSlot class, policy gate and finite recovery-notification FSM dispatch."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
A=0x1000000;ACT=A+0x1000;PAY=A+0x2000;STATE=A+0x3000;CARRIER=A+0x4000;END=0x3000000
vtables=[0x4621a48,0x4621950,0x4621850,0x4621750,0x4621458,0x4621360,0x4621268,0x4621170,0x4621650]
regions=[(0x35d51c8,0x78),(0x35d524c,0x80),(0x35d513c,0x80),(0x35d52cc,0xc),(0x35d51bc,0xc),(0x2c4d3d8,0x7c),(0x2c4ce68,0x14),(0x2a91768,0x44),(0x28e3124,4),(0x26b7bb4,0x10),(0x26b8b8c,0x3c),(0x26b8ebc,0x70),(0x35d3464,0xb8),(0x35d65f8,0x118),(0x35d355c,0x1c0),(0x35d37a4,0x900),(0x35d33b0,0x9c),(0x35d4180,0x2c),(0x39434ac,0x100),(0x3931db0,0x14),(0x35d4b24,0xc8),(0x35d6238,0x14c),(0x35d6384,0x194),(0x35d5df0,0x4c0)]
for i in range(9):regions.append((rel[0x4a02d00+16*i],0x90))
def fixture(state,de,payloadFlag,refresh,stage,ownerValid=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 for a,n in regions:put(a,data(a,n))
 for a in range(A,A+0x10000,4096):put(a,bytes(4096))
 put(END,bytes(256));w(A+0x10,ACT);w(A+0x18,7,'<I');w(A+0x28,CARRIER);w(A+0xc4,3,'<I');w(A+0xc8,1,'<B');w(A+0xde,de,'<B');w(PAY,ACT);w(PAY+8,7 if ownerValid else 8,'<I');w(PAY+0x18,3,'<I');w(PAY+0x20,refresh,'<B');w(PAY+0x21,payloadFlag,'<B');
 if stage=='activate':
  w(PAY+0x10,ACT);w(PAY+0x18,7 if ownerValid else 8,'<I');w(PAY+0xc,3,'<I');w(PAY+0x2e,refresh,'<B');w(PAY+0x2f,payloadFlag,'<B')
 w(STATE,vtables[state]);w(STATE+0x18,A);w(CARRIER,STATE)
 b0=rel[vtables[state]+0xb0];put(vtables[state]+0xb0,struct.pack('<Q',b0))
 links={0x4b2dde8:END+4,0x4b2e290:END+8,0x4b2ddd8:END+12,0x4a7e828:0x26b7bb4,0x4a7eae0:0x26b8ebc,0x4a7ea78:0x26b8b8c}
 for got,v in links.items():w(got,v)
 trace=[]
 def hook(u,a,n,_):
  if a==END:u.emu_stop()
  elif a==END+4:u.reg_write(UC_ARM64_REG_X0,CARRIER);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a in[END+8,END+12]:trace.append(dict(kind='charge-flags'if a==END+8 else'manager-transition',value=u.reg_read(UC_ARM64_REG_W1)));u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,A);u.reg_write(UC_ARM64_REG_X1,PAY);u.reg_write(UC_ARM64_REG_SP,A+0xfff0);u.reg_write(UC_ARM64_REG_LR,END);u.emu_start(0x35d524c if stage=='recover'else 0x35d513c,END+0x100,count=10000)
 return dict(stateId=state,de=de,payloadFlag=payloadFlag,refreshButtonDown=refresh,stage=stage,ownerValid=ownerValid,b0Thunk=hex(b0),c8After=u.mem_read(A+0xc8,1)[0],dfAfter=u.mem_read(A+0xdf,1)[0],trace=trace)
fixtures=[fixture(i,de,f,r,stage)for i in range(9)for de in[0,1]for f in[0,1]for r in[0,1]for stage in['activate','recover']]+[fixture(2,1,0,1,'recover',False)]
namesPath=REF/'recovered/native-class-name-index/names.json';named=next(x for x in json.loads(namesPath.read_bytes())['classes']if x['name']=='SGCore::ChargeSkillSlot');literal=data(0x104933e,len(b'SGCore::ChargeSkillSlot\0'));assert literal==b'SGCore::ChargeSkillSlot\0'
assert rel[0x49f1930]==0x35d52cc and rel[0x4b2e330]==0x35d524c
assert rel[0x49f1910]==0x35d51bc and rel[0x4b2e310]==0x35d513c
cycle=json.loads((ROOT/'public/reference/native-combat/basic-attack-cycle.json').read_bytes())
refreshField=next(f for f in cycle['schema']['properties']if f['name']=='bRefreshButtonDown');assert refreshField['propertyIndex']==34 and refreshField['nativeFieldOffset']==0xb7 and cycle['defaults']['bRefreshButtonDown']is False
phase=json.loads((ROOT/'public/reference/native-combat/hero-cooldown-trigger-phases.json').read_bytes())['angelaRExcluded']
changeEvents=[t['events'][0]for t in phase['changeSkillTracks']]+[t['events'][0]for t in phase['recastProgram']['tracks']if t['eventClass']=='AGE::ChangeSkillTriggerTick']
assert all(not any(p['name']=='bRefreshButtonDown'for p in ev['properties'])for ev in changeEvents)
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=n,sha256=sha((ROOT/n).read_bytes()))for n in['public/reference/native-combat/angela-r-cooldown-recovery.json','public/reference/native-combat/basic-attack-cycle.json','public/reference/native-combat/hero-cooldown-trigger-phases.json']],sourceRefreshField=refreshField,selectedChangeEvents=changeEvents,classBinding=dict(registeredClass=named,indexSha256=sha(namesPath.read_bytes()),literalRva='0x104933e',literalHex=literal.hex(),constructor='0x35d3464',vtable='0x48b1038',classInfo='vtable18->35d3458->4b2e170->35d33b0 constructs classinfo using exactliteral,sizee8; factoryplacement4a02d90->35d3464'),gate=dict(reset='Ctor calls4b2e3d0->35d65f8;35d66f4 clearsC8;35d66fc STURXZR atDC clearsDE.',initialization='35d355c overwritesDE at35d36d8 fromdictionaryRoot358+788 key126 (six-byte records), defaultTRUE onmissingkey; foundvalueushort+4 nonzero→true. No initializedDEfalse defaultclaim.'),states=[dict(stateId=i,factoryGot=hex(0x4b6d8f0+i*8),factory=hex(rel[0x4b6d8f0+i*8]),placementData=hex(0x4a02d00+i*16),constructor=hex(rel[0x4a02d00+i*16]),vtable=hex(vtables[i]),b0Thunk=hex(rel[vtables[i]+0xb0]))for i in range(9)],fixtures=fixtures,notification=dict(eventId=506,hexId='0x1fa',producer='2c4d450->4b5b770->3931db0 emits1fa',registration='35d4180..1a8 ->4b5e070/39434ac registers1fa withpair49f1930',callback='49f1930->35d52cc->4b2e330->35d524c; requiresownerhandle+slotC4 match, thenpayload20(RefreshButtonDown)nonzero. Writespayload21(InheritChargeProgress)intoDF; onlythenreadsDE andmayclearC8/callB0.',activation='1f8 uses49f1910->35d51bc->4b2e310->35d513c, sameguardatpayload2e,inherit2f.',priorAnalysisCorrection='35d51c8 is a different neighboring callback; itmustnotbesubstitutedfor1fa typedregistration.'),contract=['SourceRrootandU11omitbRefreshButtonDown(property34/templateB7). NativeconstructorSTRXZR atB4 clearsB7; event2a91768..70 transfersB7→request2d;unit2c4ce68..6c transfersrequest2d→9a;recoverypayload20 andactivationpayload2e readunit9a. BothselectedcallbacksreturnbeforeDE/currentstate.','Finite installedstates0/1/5/6/7 B0→RET;state4→managertransition0;states2/3/8→flags2ifpayloadDFtrue else6, thenmanagertransition0. Actualnativecallbacks/thunks/threeB0bodiesexecutein145fixtures; refreshtruecasesarecounterfactualsourceoverride, notselectedR.','Charge-flags35d4b24 andmanagertransition35cbe78 are explicit endpoint boundaries. Flags2/6 canreachcontext/event construction35d5df0 andsubsequentmanagercallbacks; these arenotclassifiedUI-only or provenunabletostoproot.'],code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],limits=['Actualinitializedsetting126/currentFSMstate remainsunobserved; selectedRefreshButtonDownfalse guardsbothcallbacksindependentlyofthoseinputs. Counterfactualrefreshtrue transitionsdonotdescribeconfiguredR.','Currentstategetterendpoint suppliesdeclaredoneofnineconstructedstates; wholemanagerqueue,flagprocessor/messagehandlers andcurrentinstalledinputmanager notexecuted.','No final3300/3750Rtermination/duplicateCDrequest claim, noGameorfrozenproofchange.'])
out=ROOT/'public/reference/native-combat/angela-r-charge-receiver.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures)))
