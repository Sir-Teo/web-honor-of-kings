"""Bounded original recorded-direction consumer, offline ARM64 only."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
REGIONS=[('Recorded direction consumer',0x2e44b4c,0x1ac),('SetAttackDir enter tail',0x2e4490c,0x18),('SetAttackDir leave',0x2e449a8,0x94),('SetAttackDir update',0x2e44a48,0x40),('Controller decrement',0x358e2b0,0x6c),('Controller increment',0x358e244,0x6c),('Movement direction request',0x38017cc,0x78),('Direction application admission',0x3800d58,0x1c0)]
SLOTS={k:rel[k] for k in [0x49b0bb0,0x4a584e8,0x4adae40,0x4b2a760,0x4b2a750,0x4b4a668,0x4b4a638]}
assert SLOTS[0x49b0bb0]==0x4a584e8 and SLOTS[0x4a584e8]==0x4d5ca70
def fixture(enabled=True,found=True,actor_valid=True,context_valid=True,counter=1,vector=(0,0,1000)):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
  u.mem_write(a,b)
 def q(a,v):put(a,struct.pack('<Q',v))
 def w(a,v):put(a,struct.pack('<I',v&0xffffffff))
 def rd(a):return struct.unpack('<i',u.mem_read(a,4))[0]
 E,T,A,SC,H,C,B,CTRL,MOVE,Z=range(0x100000,0x10a000,0x1000)
 put(E,bytes(0xb000));put(0x200000,bytes(0x10000));q(E+0x10,T);put(T+0x51,bytes([int(enabled)]))
 q(E+0x38,A);w(E+0x40,7);w(A+0xc,7 if actor_valid else 8)
 q(A+0x170,SC);w(A+0x178,3);w(SC+0xc,3);w(SC+0x44,1);q(SC+0x28,H)
 q(H,C);w(H+8,11);w(C+0xc,11 if context_valid else 12);q(C+0x10,B);w(C+0x18,13);w(B+0xc,13)
 q(A+0x158,CTRL);q(A+0x140,MOVE);w(CTRL+0x250,counter)
 q(0x49b0020,Z);q(Z,Z+0x100);q(0x49b0bb0,0x4a584e8);q(0x4a584e8,0x4d5ca70)
 for a,n in [(0x2e44b4c,0x1ac),(0x358e244,0xd8)]:put(a,data(a,n))
 q(0x4b2a760,0x358e2b0);q(0x4b2a750,0x358e244)
 calls=[];endpoints={}
 for i,(slot,name) in enumerate([(0x4a49ac8,'typedRead'),(0x4b4a668,'directionRequest'),(0x4bd9c48,'find'),(0x4bd9bc8,'remove'),(0x4a4ea60,'trace'),(0x4b2a800,'controllerNotify')]):
  dest=0x300000+i*16;put(dest,bytes.fromhex('c0035fd6'));q(slot,dest);endpoints[dest]=name
 def hook(c,a,n,_):
  name=endpoints.get(a)
  if name=='typedRead':
   assert c.reg_read(UC_ARM64_REG_X0)==B and c.reg_read(UC_ARM64_REG_X1)==0x4d5ca70
   if found:c.mem_write(c.reg_read(UC_ARM64_REG_X2),struct.pack('<iii',*vector))
   c.reg_write(UC_ARM64_REG_W0,int(found));calls.append(dict(kind=name,found=found))
  elif name=='directionRequest':
   calls.append(dict(kind=name,counter5=rd(CTRL+0x250),vector=list(struct.unpack('<iii',c.mem_read(c.reg_read(UC_ARM64_REG_X1),12))),w2=c.reg_read(UC_ARM64_REG_W2),w3=c.reg_read(UC_ARM64_REG_W3)))
  elif name=='find':
   c.mem_write(c.reg_read(UC_ARM64_REG_X3),struct.pack('<i',4));c.reg_write(UC_ARM64_REG_W0,1);calls.append(dict(kind=name))
  elif name=='remove':calls.append(dict(kind=name,index=c.reg_read(UC_ARM64_REG_W1)))
  elif name=='controllerNotify':calls.append(dict(kind=name,index=c.reg_read(UC_ARM64_REG_W1),enabled=c.reg_read(UC_ARM64_REG_W2),counter5=rd(CTRL+0x250)))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x20f000);u.reg_write(UC_ARM64_REG_X0,E);u.reg_write(UC_ARM64_REG_LR,0x400000)
 u.emu_start(0x2e44b4c,0x400000,count=2000)
 requests=[c for c in calls if c['kind']=='directionRequest'];expected=enabled and found and actor_valid and context_valid
 assert bool(requests)==expected and rd(CTRL+0x250)==counter
 if expected:assert requests[0]['counter5']==counter-1 and requests[0]['vector']==list(vector) and calls[-1]['kind']=='remove'
 return dict(input=dict(enabled=enabled,found=found,actorValid=actor_valid,contextValid=context_valid,counter5=counter,vector=list(vector)),calls=calls,finalCounter5=rd(CTRL+0x250))
fixtures=[fixture(),fixture(vector=(-600,50,800)),fixture(counter=2),fixture(counter=0),fixture(enabled=False),fixture(found=False),fixture(actor_valid=False),fixture(context_valid=False)]
graph=json.loads((ROOT/'public/reference/native-combat/skill-damage-types.json').read_text());program=next(x for x in graph['programs']if x['key']=='f095c06a024f39f9')
proof=dict(schemaVersion=1,authority='Original retained ARM64 consumer and counter methods executed offline with explicit dictionary/read/direction-request endpoints. No native process access.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies={f:sha((ROOT/f).read_bytes())for f in ['public/reference/native-combat/flash-direction.json','public/reference/native-combat/angela-s3-geometry.json','public/reference/native-combat/skill-damage-types.json']},pointerJoins={hex(k):hex(v)for k,v in SLOTS.items()},code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in REGIONS],sourceTracks=[t for t in program['tracks']if t['index']in [7,8]],fixtures=fixtures,contract=dict(flag='Template+51 bChangeRotateByFlash gates this consumer; its omitted template default is not admitted here.',lifecycle='4adae40 calls2e44b4c from SetAttackDir Enter, Update and Leave. S3 source track7 exists0..150ms; this is not a continuously active300..3300ms beam consumer.',request='Validated actor/SkillComponent/current-context/bag; typed key read. Success decrements controller counter5 at+250, submits recorded vector withw2=1,w3=0 to38017cc, increments counter5, then finds/removes key. Counts restore even if direction endpoint would reject.',movementGate='38017cc calls3800d58. Its nonzero-vector/w3false branch rejects when current actor controller+250>=1. Hence originalcounter2 remains1 during request and can still deny; temporary release is not unconditional force.',ongoing='S3 RotateActor ordinary unchanged defaults do not select recordPos. Its move-command provider and bounded-turn consumer are established separately by angela-s3-geometry; no direct recorded-key read is established in this event.'),limits=['Direction-request fixture endpoint records arguments and does not pretend to apply native movement/physical-forward/beam pose. Dictionary operations and type getter are prepared endpoints.', 'No active native Flash/S3 interleaving, command acceptance, actor2 follow, current frame scheduling or beam-direction mutation observed.', 'Consumer flag default, all indirect key users, and cross-action update ordering remain separate obligations. Do not set browser channel direction from this key on the basis of these fixtures.'])
out=ROOT/'public/reference/native-combat/flash-recorded-direction-consumer.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()),len(fixtures))
