"""Original ordinary active-slot abort mask through SkillStop and controller readiness.

Offline original-instruction fixtures; no target process or REA execution.
"""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[('complete component filtered abort',0x3686a00,0x120),('complete active Slot abort',0x2faa734,0x1a8),
 ('Slot mask query',0x2fac28c,0x10),('mask query',0x22c3084,0x4c),('mask write',0x22c3024,0x1c),
 ('complete Forbid abort helper',0x2e81f08,0x5f0),('selected Forbid leave restore prefix',0x2e807bc,0x50),
 ('controller abort-before-readiness branch',0x358f6b8,0x1d0),('controller return',0x358f640,0x58),('controller not-ready report',0x358fa1c,0x54),
 ('complete readiness chain',0x3685dd8,0xe0),('Slot ready predicate',0x2faad1c,0x7c),
 ('Skill stop thunk',0x2d292fc,0xc),('complete Skill stop',0x2d29268,0x94),('complete ActionStop',0x2d26068,0x544),
 ('complete ChangeUnit abort guard',0x2c4ce90,0x4c),('manager handle helper',0x2399cf0,0x48)]
joins={a:rel[a] for a in [0x4b35b88,0x4ae9d68,0x4ae9e98,0x4a49ea0,0x4a49e80,0x4ad05c8,0x4ad0370,0x4ac65c8,0x4a58680,0x4b35a88,0x4ae9dc8]}
assert [joins[a] for a in [0x4b35b88,0x4ae9d68,0x4ae9e98,0x4a49ea0,0x4a49e80]]==[0x3686a00,0x2faa734,0x2fac28c,0x22c3084,0x22c3024]
def fixture(phase,reason,controller=False,ready=False,invalid=None):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
  u.mem_write(a,b)
 def q(a,v):put(a,struct.pack('<Q',v))
 def w(a,v):put(a,struct.pack('<I',v&0xffffffff))
 def byte(a,v):put(a,bytes([int(v)]))
 def rq(a):return struct.unpack('<Q',u.mem_read(a,8))[0]
 SLOT,SKILL,ACTION,UNIT,UVT,GLOB,HOLDER,ROOTOBJ,MANAGER,COMP,ACTOR,MASK,EVENT,TEMPLATE,CTRL,PARAM,NEW_SLOT,NEW_SKILL,ROW=range(0x100000,0x113000,0x1000)
 STACK=0x20f000;END=0x400000;CALL=0x300000
 put(SLOT,bytes(0x20000));put(0x200000,bytes(0x10000));put(CALL,bytes(0x100))
 for _,a,n in regions:put(a,data(a,n))
 for a,v in joins.items():q(a,v)
 # Explicit profiling/queue/recovery endpoints, as in retained context-stop proof.
 for off in [0,0x20,0x30,0x40,0x50]:put(CALL+off,bytes.fromhex('00008052c0035fd6'))
 for a in [0x4a4e9c8,0x4a4ea50,0x4a4e9e8,0x4ab5ed8]:q(a,CALL)
 for a,v in [(0x4b240a0,CALL+0x20),(0x4bdc848,CALL+0x40),(0x4b24090,CALL+0x50)]:q(a,v)
 for a in [SLOT,SKILL,ACTION,COMP,ACTOR,MASK,NEW_SLOT,NEW_SKILL]:w(a+0xc,7);w(a+8,100)
 q(COMP+0x10,ACTOR);q(COMP+0x90,SLOT);w(COMP+0x98,7);byte(COMP+0xad,1)
 q(SLOT+0xe0,SKILL);w(SLOT+0xe8,7);q(SKILL+0x28,ACTION);w(SKILL+0x30,7);w(SKILL+0x10,14210)
 q(SLOT+0x168,MASK);w(SLOT+0x170,7);q(SKILL,0x473c798);q(0x473c810,0x2d292fc);byte(ACTION+0x23a,1)
 q(SLOT+0x150,UNIT);q(UNIT,UVT);byte(UNIT+0x8a,1);byte(UNIT+0x10,1);q(UVT+0x68,CALL+0x30)
 q(0x49afff0,GLOB);q(GLOB,HOLDER);q(HOLDER,ROOTOBJ);q(ROOTOBJ+0x460,MANAGER);w(ROOTOBJ+0x468,7);w(MANAGER+0xc,7);w(MANAGER+8,100)
 q(EVENT+0x10,TEMPLATE);byte(TEMPLATE+0xb8,1)
 for off,obj in [(0x38,ACTOR),(0x50,COMP),(0x68,SLOT)]:q(EVENT+off,obj);w(EVENT+off+8,7)
 # Initial all-enabled prepared mask; execute original entry then leave prefix.
 put(MASK+0x11,bytes([1])*15)
 calls=[];stage='mask';boundary=False
 def hook(c,a,n,_):
  nonlocal boundary
  if a==0x2fac28c and stage=='request':calls.append(dict(kind='native-mask-query',reason=c.reg_read(UC_ARM64_REG_W1)))
  elif a==0x2d26068:calls.append(dict(kind='native-ActionStop',forced=c.reg_read(UC_ARM64_REG_W1),reason=c.reg_read(UC_ARM64_REG_W2)))
  elif a==CALL+0x20:calls.append(dict(kind='queue-append-endpoint',action=rq(c.reg_read(UC_ARM64_REG_X1))))
  elif a==0x2c4ce90:calls.append(dict(kind='native-ChangeUnit-abort',incomingReason=c.reg_read(UC_ARM64_REG_W1)))
  elif a==CALL+0x30:calls.append(dict(kind='recovery-endpoint'));byte(UNIT+0x10,0)
  elif a==0x3685dd8:calls.append(dict(kind='native-requested-slot-ready',ready=ready))
  elif a==0x2faad98:c.reg_write(UC_ARM64_REG_W0,1);c.reg_write(UC_ARM64_REG_PC,c.reg_read(UC_ARM64_REG_LR));calls.append(dict(kind='admitted-request-owner-readiness'))
  elif a==0x358f848:boundary=True;c.emu_stop();calls.append(dict(kind='later-prohibition-boundary'))
 u.hook_add(UC_HOOK_CODE,hook)
 def run(a,end=END):
  u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,END)
  try:u.emu_start(a,end,count=10000)
  except Exception as error:raise RuntimeError(dict(phase=phase,reason=reason,controller=controller,ready=ready,pc=hex(u.reg_read(UC_ARM64_REG_PC)),calls=calls)) from error
 u.reg_write(UC_ARM64_REG_X0,EVENT);run(0x2e81f08)
 assert bytes(u.mem_read(MASK+0x11,16))==bytes(16)
 if phase=='left':
  u.reg_write(UC_ARM64_REG_X20,EVENT);u.reg_write(UC_ARM64_REG_X3,TEMPLATE+0xb8);run(0x2e807bc,0x2e8080c)
  assert bytes(u.mem_read(MASK+0x11,16))==bytes([1])*15+b'\0'
 if invalid=='current-generation':w(COMP+0x98,8)
 if invalid=='action-generation':w(SKILL+0x30,8)
 stage='request'
 if controller:
  # Requested slot2; active ordinary slot1 is distinct. Requested-slot owner
  # readiness remains an explicit endpoint; later prohibitions are not executed.
  assert reason==2
  q(CTRL+0x10,ACTOR);q(CTRL+0x178,PARAM);q(ACTOR+0x170,COMP);w(PARAM+0x54,reason)
  q(0x49b0400,0x11f000)
  q(COMP+0xc0+reason*24,NEW_SLOT);w(COMP+0xc8+reason*24,7);w(NEW_SLOT+0x10,reason);byte(NEW_SLOT+0x35,ready)
  q(NEW_SLOT+0xe0,NEW_SKILL);w(NEW_SLOT+0xe8,7);q(NEW_SKILL+0x88,ROW);w(ROW,14220);w(STACK+0x68,7);q(STACK+0xa0,END)
  for reg,value in [(UC_ARM64_REG_X19,NEW_SKILL),(UC_ARM64_REG_X20,reason),(UC_ARM64_REG_X21,CTRL+0x10),(UC_ARM64_REG_X22,CTRL+0x178),(UC_ARM64_REG_X23,CTRL),(UC_ARM64_REG_X24,NEW_SKILL)]:u.reg_write(reg,value)
  run(0x358f6b8)
 else:
  u.reg_write(UC_ARM64_REG_X0,COMP);u.reg_write(UC_ARM64_REG_W1,reason);run(0x3686a00)
 after=dict(resultW0=None if boundary else u.reg_read(UC_ARM64_REG_W0),queued=bool(u.mem_read(ACTION+0x231,1)[0]),skillActionHandle=rq(SKILL+0x28),delayAD=bool(u.mem_read(COMP+0xad,1)[0]),pendingAC=bool(u.mem_read(COMP+0xac,1)[0]))
 stops=[c for c in calls if c['kind']=='native-ActionStop']
 expectStop=phase=='left' and not invalid
 assert bool(stops)==expectStop,(phase,reason,invalid,calls)
 if expectStop:assert stops==[dict(kind='native-ActionStop',forced=0,reason=0)] and after['queued'] and after['skillActionHandle']==0
 assert after['delayAD'] and not after['pendingAC']
 if controller:
  assert any(c['kind']=='native-requested-slot-ready' for c in calls)==(phase=='left')
  assert boundary==(phase=='left' and ready)
 return dict(input=dict(phase=phase,incomingReason=reason,controllerBranch=controller,requestedSlotReady=ready,invalid=invalid),calls=calls,after=after)
fixtures=[fixture(phase,reason) for phase in ['forbid','left'] for reason in [0,1,2,3,6]]
fixtures += [fixture(phase,2,True,ready) for phase in ['forbid','left'] for ready in [False,True]]
fixtures += [fixture(phase,2,invalid=invalid) for phase in ['forbid','left'] for invalid in ['current-generation','action-generation']]
names=['angela-s1-root','angela-s2-root','angela-r-context-stop','recall-interruptions','angela-r-abort-windows','child-action-startup']
profile=dict(supportedRoots=[14210,14220],incomingReasons=[0,1,2,3,6],forbidEndsMs={'14210':350,'14220':300})
doc=dict(schemaVersion=1,authority='Original ARM64 whole component/Slot/mask/SkillStop/ActionStop executions with explicit endpoint adapters; selected controller abort-before-readiness branch. Offline host fixtures, no target calls or REA/live capture.',
 nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),
 dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((ROOT/'public/reference/native-combat'/f'{n}.json').read_bytes())) for n in names],
 profile=profile,pointerJoins={hex(a):hex(v) for a,v in joins.items()},code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n)) for name,a,n in regions],fixtures=fixtures,
 contract=['Both exact ordinary Angela roots author forbidSkillAborttrue with no per-reason positive exceptions. After original Forbid helper enters, mask bytes11..20 are zero. Matching selected Leave prefix calls original bulk write1, restoring reasons0..14 while reason15 remainsfalse.',
 'Whole component3686a00 resolves its supplied active Slot90 with generation guards and calls whole2faa734. With valid active Skill/Action, its actual2fac28c→22c3084 maskfalse returnsfalse before SkillStop. delayADtrue does not turn this voluntary denial into pendingAC.',
 'When the mask allows, oldSlot calls actual Skill virtual78(0,0), inherited SkillStop and ActionStop(forcedfalse,reason0), queues the Action request, clears its own Action handle, then invokes ChangeUnit abort with the original incoming reason. It does not defer throughAD.',
 'Selected controller branch calls the actual component abort before requested-slot readiness. Denied mask returnsfalse without querying readiness. Allowed abort stops the old Action even when the requested slot then reports not-ready. Readytrue reaches a declared later-prohibition boundary, not full command acceptance.',
 'Game selects current same-life ordinary14210/14220 after positive entry, no external mask writers, incoming skill slots1/2/3, basic0 and prepared Flash slot6. This closes the active-window decision and queued stop, not native controller publication or input-cache production.'],
 limits=['Prepared current component/slot/Action generation and class binding; owner has no recursive attached-unit targets. Queue append, recovery and profiling endpoints are declared. No native process execution, current instance capture or mobile benchmark.',
 'The Forbid leave fixture executes exactly its selected mask-restore prefix, stopping before unrelated control suffixes. Full duration Leave and manager drain remain retained independent proofs.',
 'Pre-first-Action mask installation/reset, dynamic fields, shared masks, current-context publication, command prerequisites and cross-family order remain unjoined. Game preserves its earlier pre-entry input policy rather than claiming this positive-window proof covers it.',
 'Source SkillInputCache and SkillUseCacheTick13/11 can produce/replay commands. Empty/no independent replay is the selected direct-command profile here; no cache insertion, expiry, preference or automatic replay is inferred. Existing Game replay recipes record actual explicit inputs.',
 'Selected basic/Flash caller-to-reason mapping is a prepared Game bridge; Flash native summoner selection/slot remains unobserved. General damage/move/death, ordinary-basic masks, other heroes and full Android parity are outside this adapter.'])
encoded=(json.dumps(doc,indent=2)+'\n').encode();out=ROOT/'public/reference/native-combat/angela-voluntary-abort.json'
changed=not out.exists() or out.read_bytes()!=encoded
if changed:out.write_bytes(encoded)
dest=ROOT/'src/native-angela-voluntary-abort-profile.ts';source='export const NATIVE_ANGELA_VOLUNTARY_ABORT_SOURCE='+json.dumps(dict(url='/reference/native-combat/angela-voluntary-abort.json',sha256=sha(encoded)),separators=(',',':'))+' as const;\n'
profileChanged=not dest.exists() or dest.read_text()!=source
if profileChanged:dest.write_text(source)
print(json.dumps(dict(bytes=len(encoded),sha256=sha(encoded),fixtures=len(fixtures),written=int(changed)+int(profileChanged))))
