"""Ordinary R config class -> inherited Skill stop -> ActionStop argument/order proof."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
REGIONS=[('Whole old Slot abort',0x2faa734,0x1a8),('Skill class descriptor',0x2d2b490,0x9c),('Skill constructor',0x2d2cc0c,0x58),('Inherited Skill stop thunk',0x2d292fc,0xc),('Whole inherited Skill stop',0x2d29268,0x94),('Whole ActionStop',0x2d26068,0x544),('Whole ChangeUnit abort guard',0x2c4ce90,0x4c),('Skill config factory ordinary branch',0x37286c4,0x268),('Ordinary pool factory',0x39d5384,0xac),('Ordinary placement trampoline',0x3a6f37c,0x20),('Skill end callback',0x2d2c1e0,0x268),('Skill stop-only callback suffix',0x2d263cc,0x1e0)]
SLOTS={k:rel[k]for k in [0x4b3c2a0,0x4b6d388,0x49e3a40,0x4b76708,0x4a01e60,0x473c810,0x4ad05c8,0x4ad0370,0x4ac65c8,0x4b5c8d0]}
assert SLOTS[0x473c810]==0x2d292fc and SLOTS[0x4ad05c8]==0x2d29268 and SLOTS[0x4ad0370]==0x2d26068
def fixture(reason=3,allowed=True,actionValid=True,forceState=False,alreadyQueued=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
  u.mem_write(a,b)
 def q(a,v):put(a,struct.pack('<Q',v))
 def w(a,v):put(a,struct.pack('<I',v&0xffffffff))
 def b(a,v):put(a,bytes([int(v)]))
 def rq(a):return struct.unpack('<Q',u.mem_read(a,8))[0]
 SLOT,SKILL,ACTION,UNIT,UVT,GLOB,HOLDER,ROOTOBJ,MANAGER=range(0x100000,0x109000,0x1000)
 put(SLOT,bytes(0x10000));put(0x200000,bytes(0x10000));put(0x300000,bytes(256))
 for a,n in [(0x2faa734,0x1a8),(0x2d292fc,0xc),(0x2d29268,0x94),(0x2d26068,0x544),(0x2c4ce90,0x4c),(0x2399cf0,0x48)]:put(a,data(a,n))
 q(SLOT+0xe0,SKILL);w(SLOT+0xe8,7);w(SKILL+0xc,7);w(SKILL+8,100);w(SKILL+0x10,14230)
 q(SKILL,0x473c798);q(0x473c810,0x2d292fc);q(SKILL+0x28,ACTION);w(SKILL+0x30,11);w(ACTION+0xc,11 if actionValid else 12);w(ACTION+8,100)
 b(ACTION+0x238,forceState);b(ACTION+0x231,alreadyQueued);b(ACTION+0x237,alreadyQueued);b(ACTION+0x23a,1)
 q(SLOT+0x150,UNIT);q(UNIT,UVT);b(UNIT+0x8a,1);b(UNIT+0x10,1);q(UVT+0x68,0x300030)
 q(0x4ad05c8,0x2d29268);q(0x4ad0370,0x2d26068);q(0x4ac65c8,0x2c4ce90);q(0x4a58680,0x2399cf0)
 q(0x49afff0,GLOB);q(GLOB,HOLDER);q(HOLDER,ROOTOBJ);q(ROOTOBJ+0x460,MANAGER);w(ROOTOBJ+0x468,21);w(MANAGER+0xc,21);w(MANAGER+8,100)
 q(0x4ae9e98,0x300010);q(0x4a4e9c8,0x300000);q(0x4a4e9e8,0x300000);q(0x4b240a0,0x300020);q(0x4bdc848,0x300040);q(0x4ab5ed8,0x300000);q(0x4b24090,0x300050)
 for a in range(0x300000,0x300060,0x10):put(a,bytes.fromhex('00008052c0035fd6'))
 put(0x300010,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(c,a,n,_):
  if a==0x300010:calls.append(dict(kind='admitted-abort-predicate',reason=c.reg_read(UC_ARM64_REG_W1),allowed=allowed));c.reg_write(UC_ARM64_REG_W0,int(allowed))
  elif a==0x2d29268:calls.append(dict(kind='native-SkillStop-entry',forced=c.reg_read(UC_ARM64_REG_W1),reason=c.reg_read(UC_ARM64_REG_W2)))
  elif a==0x2d26068:calls.append(dict(kind='native-ActionStop-entry',forced=c.reg_read(UC_ARM64_REG_W1),reason=c.reg_read(UC_ARM64_REG_W2)))
  elif a==0x300020:calls.append(dict(kind='queue-append-endpoint',action=rq(c.reg_read(UC_ARM64_REG_X1)),stopFlag=bool(u.mem_read(ACTION+0x231,1)[0])))
  elif a==0x2c4ce90:calls.append(dict(kind='native-ChangeUnit-abort-guard',incomingReason=c.reg_read(UC_ARM64_REG_W1)))
  elif a==0x300030:calls.append(dict(kind='recovery-endpoint',skillActionHandle=rq(SKILL+0x28)));b(UNIT+0x10,0)
  elif a==0x300040:calls.append(dict(kind='immediate-stop-functor-endpoint'))
  elif a==0x300050:calls.append(dict(kind='manager-remove-endpoint'))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,SLOT);u.reg_write(UC_ARM64_REG_W1,reason);u.reg_write(UC_ARM64_REG_SP,0x20f000);u.reg_write(UC_ARM64_REG_LR,0x400000)
 u.emu_start(0x2faa734,0x400000,count=6000)
 return dict(input=dict(reason=reason,allowed=allowed,actionValid=actionValid,forceState=forceState,alreadyQueued=alreadyQueued),calls=calls,after=dict(result=u.reg_read(UC_ARM64_REG_W0),skillActionHandle=rq(SKILL+0x28),skillActionGeneration=struct.unpack('<I',u.mem_read(SKILL+0x30,4))[0],queued=bool(u.mem_read(ACTION+0x231,1)[0]),activeUnit=bool(u.mem_read(UNIT+0x10,1)[0]),stopOnlyFlag=bool(u.mem_read(ACTION+0x23a,1)[0])))
fixtures=[fixture(),fixture(reason=1),fixture(reason=16),fixture(allowed=False),fixture(actionValid=False),fixture(forceState=True),fixture(alreadyQueued=True)]
for f in fixtures:
 entries=[x for x in f['calls']if x['kind']=='native-ActionStop-entry']
 if f['input']['allowed']and f['input']['actionValid']:
  assert entries==[dict(kind='native-ActionStop-entry',forced=0,reason=0)]
  assert f['calls'][-1]['kind']=='recovery-endpoint' and f['calls'][-2]==dict(kind='native-ChangeUnit-abort-guard',incomingReason=f['input']['reason'])
  assert f['after']['skillActionHandle']==0 and f['after']['skillActionGeneration']==0 and f['after']['stopOnlyFlag']
 else:assert not entries
rows=json.loads((ROOT/'public/reference/native-combat/angela-r-recast-admission.json').read_text())['sourceRows']
assert all(bytes.fromhex(r['bytesHex'])[0x60]==0 for r in rows)
deps=['public/reference/native-combat/angela-r-recast-admission.json','public/reference/native-combat/basic-attack-cooldown.json','public/reference/native-jungle-combat/ai-action-end.json']
for path in deps:assert (ROOT/path).exists(),path
proof=dict(schemaVersion=1,authority='Exact ordinary R config row/factory/vtable joins and original whole old-Slot, SkillStop, ActionStop and ChangeUnit abort guard executions. Queue/recovery/notification endpoints explicit; no process access.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies={f:sha((ROOT/f).read_bytes())for f in deps},pointerJoins={hex(k):hex(v)for k,v in SLOTS.items()},sourceRows=rows,code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in REGIONS],fixtures=fixtures,contract=dict(identity='Exact14230/14231 rows+60=0 select ordinary Skill factory37286c4→39d5384→pair49e3a40→3a6f390→4b76708→3a6f37c→placement4a01e60→ctor2d2cc0c. Vtable473c798 virtual78→2d292fc→4ad05c8→2d29268.',arguments='OldSlot2faa890 passes literalw1=0,w2=0 to context virtual78. Incoming filtered-abort reason3 is preserved separately inw19, never passed asActionStop reason. Inherited SkillStop masks both inputs&1 and calls ActionStop2d26068 withforcedfalse/reason0.',ordering='Admitted oldSlot abort invokes SkillStop first. Ordinary active Action queues a stop request, SkillStop clears its own Action handle, then oldSlot invokes ChangeUnit2c4ce90 with original reason3. Queued request is not synchronous track leave. Action238true can select immediateStop despiteforcedW1false; alreadyqueued flag231 suppressesduplicate append.',suffix='Immediate ActionStop suffix invokes Action60 functors; ordinary SkillF8 end callback2d2c1e0 emits event22b and owner raw event18 before conditionally clearing matching current Action handle. No direct Slot/ChangeUnit call is present in that callback. Optional Action218 virtual98 and mutable event observers remain separate obligations for natural stop.'),emulation=dict(originalWhole=['2faa734','2d29268','2d26068','2c4ce90'],prepared=['Abort predicate4ae9e98 supplies declared allowed/denied; source500ms/Forbid gates not claimed.','Slot owner null bypasses pre-stop owner notification; action handle/gen validated independently.','Queue append endpoint records request; queue drain worker/invocation order owned by independent proof.','ChangeUnit recovery endpoint records reason/handle and marks inactive; actual recovery/CD calculator separately proven.','Immediate counterfactual has zero tracks and explicit functor/manager-removal endpoints. No natural-stop callback side-effect simulation.']),limits=['No actual current14230 instance, external callback reentry, ordinary root500ms abortfilter or complete newcommand acceptance.','Class/config binding does not infer actual Action238/231/currentroot flags from a name; caller supplies ordinary active state.','Natural ActionStop suffix observer dispatch and Action218 producer/class remain unresolved here; cannot assume natural stop leaves active ChangeUnit unchanged.','No Game or frozen artifacts edited.'])
out=ROOT/'public/reference/native-combat/angela-r-context-stop.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()),len(fixtures))
