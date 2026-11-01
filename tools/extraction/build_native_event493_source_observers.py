"""Bounded native493 payload/order and positive static observer families; offline only."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
A=0x1000000;ACT=A;TARGET=A+0x1000;COMP=A+0x2000;CTX=A+0x3000;HANDLE=A+0x4000;ROOTOBJ=A+0x5000;CELL=A+0x6000;ALIAS=A+0x7000;MANAGER=A+0x8000;OBJ=A+0x9000;OWNER=A+0xa000;VT=A+0xb000;PAY=A+0xc000;STACK=A+0xf000;RET=0x3000000

def machine(regions):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 for a in range(A,A+0x10000,4096):put(a,bytes(4096))
 for a,n in regions:put(a,data(a,n))
 put(RET,bytes(64));return u,put,w

def producer(mutate,executeResult):
 u,put,w=machine([(0x36864c4,0x190),(0x2f94820,0x1dc),(0x39377b8,0x14)])
 for a,v in [(COMP+0x10,ACT),(HANDLE,CTX),(CTX+0x60,TARGET),(0x49afff0,ALIAS),(ALIAS,CELL),(CELL,ROOTOBJ),(ROOTOBJ+0x3e8,MANAGER),(0x4a4ea10,RET+4),(0x4b5c910,0x39377b8),(0x4b5b660,RET+8),(0x4b35e88,RET+12)]:w(a,v)
 for a,v in [(ACT+8,10),(ACT+0xc,7),(COMP+0x18,7),(CTX+8,10),(CTX+0xc,9),(HANDLE+8,9),(CTX+0x54,3),(TARGET+8,10),(TARGET+0xc,8),(CTX+0x68,8)]:w(a,v,'<I')
 put(0x4d6c5d8,bytes(24));trace=[];payloads=[]
 def hook(u,a,n,_):
  if a==RET:u.emu_stop()
  elif a==RET+4:u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==RET+8:
   payload=u.reg_read(UC_ARM64_REG_X2);raw=bytes(u.mem_read(payload,0x60));payloads.append(raw.hex());trace.append(dict(kind='declared-event-dispatch',eventId=u.reg_read(UC_ARM64_REG_W1),slot=struct.unpack_from('<I',raw)[0]))
   if mutate:w(payload,99,'<I');w(payload+0x5c,1,'<B')
   u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==RET+12:
   h=u.reg_read(UC_ARM64_REG_X1);ctx=struct.unpack('<Q',u.mem_read(h,8))[0];trace.append(dict(kind='declared-component-execute',originalContextHandle=h==HANDLE,contextSlot54=struct.unpack('<I',u.mem_read(ctx+0x54,4))[0]));u.reg_write(UC_ARM64_REG_W0,int(executeResult));u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_X0,COMP);u.reg_write(UC_ARM64_REG_X1,HANDLE);u.reg_write(UC_ARM64_REG_W2,0);u.reg_write(UC_ARM64_REG_LR,RET)
 try:u.emu_start(0x36864c4,RET+64,count=10000)
 except Exception:print('FAULT',hex(u.reg_read(UC_ARM64_REG_PC)),trace);raise
 raw=bytes.fromhex(payloads[0]);assert struct.unpack_from('<I',raw)[0]==3 and struct.unpack_from('<Q',raw,8)[0]==ACT and struct.unpack_from('<Q',raw,0x20)[0]==TARGET
 assert raw[0x50:0x60]==bytes(16)
 return dict(mutatePayloadSlotAnd5c=mutate,suppliedExecuteResult=executeResult,trace=trace,payloadBytesHex=raw.hex(),returnW0=u.reg_read(UC_ARM64_REG_W0))

def slotObserver(ownerValid,actorValid,slotMatches,mode50):
 u,put,w=machine([(0x2da32c8,0x50),(0x2da23a4,0xc),(0x2da237c,0x28)])
 for a,v in [(OBJ,VT),(VT+0x68,0x2da23a4),(0x4ad4a88,0x2da237c),(0x4ad24d8,RET+4),(0x4ad24f8,RET+8),(OBJ+0x10,OWNER),(OBJ+0x28,ACT)]:w(a,v)
 for a,v in [(OWNER+0xc,7),(OBJ+0x18,7 if ownerValid else 8),(ACT+0xc,9),(OBJ+0x30,9 if actorValid else 8),(OBJ+0x40,3),(PAY,3 if slotMatches else 1)]:w(a,v,'<I')
 w(OBJ+0x50,mode50,'<B');trace=[]
 def hook(u,a,n,_):
  if a==RET:u.emu_stop()
  elif a in [RET+4,RET+8]:trace.append(dict(kind='declared-state-operation-boundary',sourceRva='0x2d6bbac'if a==RET+4 else'0x2d6bd24',receiver=hex(u.reg_read(UC_ARM64_REG_X0))));u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_X0,OBJ);u.reg_write(UC_ARM64_REG_X1,PAY);u.reg_write(UC_ARM64_REG_LR,RET)
 u.emu_start(0x2da32c8,RET+64,count=1000);assert bool(trace)==(ownerValid and actorValid and slotMatches)
 return dict(ownerHandleValid=ownerValid,actorHandleValid=actorValid,slotMatches=slotMatches,mode50=mode50,trace=trace)
producerFixtures=[producer(m,r)for m in [False,True]for r in [False,True]]
observerFixtures=[slotObserver(o,a,s,m)for o in [False,True]for a in [False,True]for s in [False,True]for m in [0,1]]
regions=[('whole execute wrapper',0x36864c4,0x190),('whole payload builder',0x2f94820,0x1dc),('event493 notifier',0x39377b8,0x14),('familyA subscription',0x2f068ec,0x110),('familyA registration wrapper',0x3944e90,0x7c),('familyA member thunk',0x2f075c8,0xc),('familyA alias thunk',0x2f075bc,0xc),('familyA callback',0x2f074e0,0xdc),('familyA list worker prefix',0x2f07004,0xa8),('familyB subscription',0x3d37e48,0xf4),('familyB registration wrapper',0x396d49c,0x7c),('familyB member thunk',0x3d3836c,0xc),('familyB callback',0x3d38128,0x244),('familyB child worker prefix',0x2f38274,0x90),('familyC subscription',0x2da31a0,0x80),('familyC registration wrapper',0x3975090,0x7c),('familyC member thunk',0x2da3318,0xc),('familyC callback',0x2da32c8,0x50),('familyC virtual68 thunk',0x2da23a4,0xc),('familyC virtual68 body',0x2da237c,0x28),('familyC state operation prefix',0x2d6bbac,0xe0),('familyC increment worker',0x2d6bd24,0x24)]
slotlist=[0x4b5c910,0x4b5b660,0x4b35e88,0x4b5e480,0x4b63280,0x4b64010,0x49f1ba0,0x4ae0950,0x4ae0940,0x4ae08f0,0x49f5fe0,0x4bae6c8,0x4ae3f18,0x4ae3e58,0x49f66f0,0x4ad4c00,0x4749820,0x4ad4a88,0x4ad24d8,0x4ad24f8]
dep='public/reference/native-combat/skill-prechange-routing.json'
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=dep,sha256=sha((ROOT/dep).read_bytes()))],sourcePointerBindings=[dict(slot=hex(a),target=hex(rel[a]))for a in slotlist],code=[dict(label=l,rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for l,a,n in regions],payload=dict(length=96,fields=[dict(offset=0,value='SkillUseContext.slot54'),dict(offset=8,value='actor handle copied24B from component+10'),dict(offset=32,value='target handle copied24B from SkillUseContext+60'),dict(offset=56,value='default handle4d6c5d8'),dict(offset=80,value='w3 zero'),dict(offset=84,value='w5 false'),dict(offset=88,value='w6 zero'),dict(offset=92,value='false; writable notification field')]),producerFixtures=producerFixtures,observerFixtures=observerFixtures,registrations=[dict(family='A',caller='0x2f068ec',wrapper='0x3944e90',memberPair='0x49f1ba0',member='0x2f075c8',resolvedSourceBody='0x2f074e0',scope='owned actor handle'),dict(family='B',caller='0x3d37e48',wrapper='0x396d49c',memberPair='0x49f5fe0',member='0x3d3836c',resolvedSourceBody='0x3d38128',scope='incoming actor handle'),dict(family='C',caller='0x2da31a0',wrapper='0x3975090',memberPair='0x49f66f0',member='0x2da3318',resolvedSourceBody='0x2da32c8',scope='receiver+28 actor handle')],contract=['Positive source event493 typed registrations exist in three retained families; genericdynamic listener lists must not be inferred empty from missing immediateSubscribe wrappers or unrelatedcaptures.', 'Wrapper36864c4 builds96B payload through2f94820 and synchronously dispatches493 before calling Execute3688b1c. It does not inspect payloadslot or5c to veto execute; four originalwrapper fixtures mutate those fields at dispatch and still pass original contextslot3 to execute.', 'FamilyC exactcallback validates two receiverhandles and compares payloadslot with receiver40, then invokesvirtual68. Source familyvtable47497b8+68→2da23a4→2da237c selects stateoperation2d6bbac or increment2d6bd24 byreceiver50. Sixteen originalslotguard fixtures expose this mutable operation boundary.', 'FamilyB exactcallback filters slot/target/chance/count and virtual68 predicate, then maywrite ownstate/targethandle, invokevirtual70 and genericchild worker2f38274. FamilyA invokes owned actor/controller command logic via2f074e0. Neither is labeled universallynonmutating.', 'No evidence here identifies which of these or otherdynamic subscribers are active in prepared AngelaR state. Positive source registrations and callbacks do not close full ordinaryRsecondpress state/prepromotion.'],limits=['No live493 observerheader/list/receiverinstances were captured; previous507 or489 counts are not reused.', 'Producerfixtures record genericdispatch and componentexecute endpoints; they prove notification/payload/control order, not downstreamsubscriber effects or fullnativepromotion.', 'FamilyC fixtures execute originalcallback/virtual68 adapter but stop at declaredmutable stateoperation entry. FamilyA/B callback code is retained/static, not wholeoriginalexecution.', 'Sourcepointerbinding uses retainednativeELF relocation joins; no freshruntimefunction-pointer equality is asserted.', 'Other source/default/dynamic registration paths remain open. No Game/frozenproof edits, runtime reads, targetcalls, UI, hooks or launch.'])
out=ROOT/'public/reference/native-combat/event493-source-observers.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),producerFixtures=len(producerFixtures),observerFixtures=len(observerFixtures))))
