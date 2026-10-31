"""Original same-slot controller abort-before-readiness, plus bounded combo subscriber scan."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
A=0x1000000;ACT=A+0x1000;COMP=A+0x2000;PARAM=A+0x3000;SLOT=A+0x4000;CTX=A+0x5000;ROW=A+0x6000;ST=A+0xf000;RET=0x3000000
regions=[(0x358fa1c,0x54),(0x358f640,0x78),(0x358f6b8,0x200),(0x3685dd8,0xe0),(0x2faad1c,0x7c),(0x2faa734,0x1a8),(0x2fa9ff4,0x140),(0x3688be8,0x14),(0x3931dc4,0x14)]
def fixture(abortAllowed,startsCooldown):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for q in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if q not in mapped:u.mem_map(q,4096);mapped.add(q)
  u.mem_write(a,b)
 def w(a,v,fmt='<Q'):put(a,struct.pack(fmt,v))
 for a,n in regions:put(a,data(a,n))
 for a in range(A,A+0x10000,4096):put(a,bytes(4096))
 put(RET,bytes(128));w(A+0x10,ACT);w(A+0x178,PARAM);w(A+0x50,0,'<I');w(ACT+0x170,COMP);w(PARAM+0x54,3,'<I');w(CTX+0x88,ROW);w(ROW,14231,'<I');w(CTX+0xc,7,'<I');w(CTX+8,10,'<I');w(ST+0x68,7,'<I');w(ST+0xa0,RET)
 w(COMP+0xc0+3*24,SLOT);w(COMP+0xc8+3*24,7,'<I');w(SLOT+0xc,7,'<I');w(SLOT+8,10,'<I');w(SLOT+0xe0,CTX);w(SLOT+0xe8,7,'<I');w(SLOT+0x35,1,'<B');w(SLOT+0x10,1,'<I');w(0x49b0400,A+0x7000)
 w(0x4b35b88,RET+4);w(0x4b35a88,0x3685dd8);w(0x4ae9dc8,0x2faad1c)
 trace=[];reachedLater=False
 def hook(u,a,n,_):
  nonlocal reachedLater
  if a==RET:u.emu_stop()
  elif a==RET+4:
   trace.append(dict(kind='admitted-filtered-abort',reason=u.reg_read(UC_ARM64_REG_W1),allowed=abortAllowed,startsCooldown=startsCooldown))
   if abortAllowed and startsCooldown:w(SLOT+0x35,0,'<B')
   u.reg_write(UC_ARM64_REG_W0,int(abortAllowed));u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==0x3685dd8:trace.append(dict(kind='native-readiness-query',ready=bool(u.mem_read(SLOT+0x35,1)[0])))
  elif a==0x2faad98: # Only reached by counterfactual readytrue; downstreamowner checks remain outside fixture.
   trace.append(dict(kind='ready-true-owner-boundary'));u.reg_write(UC_ARM64_REG_W0,1);u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
  elif a==0x358f848:reachedLater=True;trace.append(dict(kind='later-prohibition-boundary'));u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_SP,ST),(UC_ARM64_REG_X19,CTX),(UC_ARM64_REG_X20,3),(UC_ARM64_REG_X21,A+0x10),(UC_ARM64_REG_X22,A+0x178),(UC_ARM64_REG_X23,A),(UC_ARM64_REG_X24,CTX)]:u.reg_write(r,v)
 
 try:u.emu_start(0x358f6b8,RET+0x100,count=10000)
 except UcError:print(hex(u.reg_read(UC_ARM64_REG_PC)),trace);raise
 return dict(abortAllowed=abortAllowed,abortStartsCooldown=startsCooldown,trace=trace,reachesLaterProhibition=reachedLater,resultW0=None if reachedLater else u.reg_read(UC_ARM64_REG_W0))
fixtures=[fixture(a,c)for a in[False,True]for c in[False,True]]
scan=data(0x3930000,0x20000);matches=[s for s in dis(0x3930000,0x20000)if 'mov w1, #0x1fb'in s]
assert matches==['3931dcc: mov w1, #0x1fb']
rows=(REF/'volume-0/d98d347e2b0c0ac5.bin').read_bytes();sourceRows=[]
for i in[341,342]:
 row=rows[152+i*1088:152+(i+1)*1088];sourceRows.append(dict(skillId=struct.unpack_from('<I',row)[0],rowIndex=i,bytesHex=row.hex(),sha256=sha(row),sameSlotBreak=row[657],cmdUseNoAbort=row[691],canAbortBeforeAction=struct.unpack_from('<H',row,102)[0]))
paths=['public/reference/native-combat/angela-r-cooldown-recovery.json','public/reference/native-combat/angela-r-charge-receiver.json','public/reference/native-combat/recall-interruptions.json','public/reference/native-combat/hero-cooldown-trigger-phases.json']
proof=dict(schemaVersion=1,generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies=[dict(path=n,sha256=sha((ROOT/n).read_bytes()))for n in paths],sourceRows=sourceRows,fixtures=fixtures,comboScan=dict(rangeRva='0x3930000',length=len(scan),bytesHex=scan.hex(),sha256=sha(scan),immediateEvent507Matches=matches,qualification='Generatedeventwrapperregiononly. No specializedSubscribe507wrapperfound; notproofgeneric/dynamicobserversabsent.'),code=[dict(rva=hex(a),bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for a,n in regions],contract=['Same-slot controller branch callscomponentfilteredabort reason3 BEFORE readiness query. Declaredadmittedabortendpoint exposeswhetherthis priorstopstartsCD; actualreadinessqueries3685dd8->2faad1cexecuteunchanged.', 'WhenadmittedabortstartsCD(ready35false), originalcontrollerreturnsfalsebeforelaterprohibitionorcomponentexecute. Whenabortdisallowed italso returnsfalsewithoutreadinessquery. No unconditionalU11execution onsecondRpress.', 'Onlyiflaterexecutionisactuallyreached, component3688be8 calls2fa9ff4 tocommitpreferred1e0 into currente0; itclearsalternate, invokesChangeUnitOnStop4ac65b8 andrefreshesCDcache4ac62a0. This is a concrete base-config mutation, not proof it occurs onRcancel.', 'Combo1fb uses mutableGenericEventManager3931570 listenerlists. StaticlackofspecializedSubscribe507cannotadmit emptylisteners; retained489empty snapshotdoesnotcover507.'],limits=['Abortendpoint is declaredprepared result/ready mutation, not whole oldrootActionStop/recovery/CDStartcomposition. Existing independent proofs bind those stages conditionally.','Readytruecounterfactual stopsatowner/prohibitionboundaries, notfullnewskillacceptance. Source500phase transitions, slot/gen/currentcommand andothercontrollergates requirecalleradmission.','Actual507observerheader/subscribers andoriginalslotcurrentcontextvirtual78→ActionStopreasonproducer remainneededforcompleteRroot/recastlifecycle.','NoGame/frozenproofchanges ornativecalls/writes/UI.'])
out=ROOT/'public/reference/native-combat/angela-r-recast-admission.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes())))
