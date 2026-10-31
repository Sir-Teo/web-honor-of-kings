#!/usr/bin/env python3
"""Flash MoveActor Leave gate and complete typed final-position worker."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REF/'angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
initial_path=ROOT/'public/reference/native-combat/flash-initial-target.json';initial=json.loads(initial_path.read_bytes())
class Memory:
 def __init__(self):self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set()
 def put(self,a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in self.pages:self.u.mem_map(p,4096);self.pages.add(p)
  self.u.mem_write(a,b)
 def q(self,a,v):self.put(a,struct.pack('<Q',v))
 def w(self,a,v):self.put(a,struct.pack('<I',v&0xffffffff))
 def point(self,a,v):self.put(a,struct.pack('<iiiBBH',*v,0,1,0))
 def xyz(self,a):return list(struct.unpack('<iii',self.u.mem_read(a,12)))
def gate(c5,flag1a7,flag1a6,controller274):
 m=Memory();u=m.u;C,A,K=0x200000,0x201000,0x202000
 for a in [C,A,K,0x100000,0x300000]:m.put(a,bytes(4096))
 m.put(0x380f06c,data(0x380f06c,0x438));m.q(C+0xe8,A);m.q(A+0x158,K);m.w(K+0x274,controller274)
 for off,v in [(0xc5,c5),(0x1a7,flag1a7),(0x1a6,flag1a6)]:m.put(C+off,bytes([v]))
 m.q(0x4b4af28,0x100004);calls=[]
 def hook(uc,pc,size,user):
  if pc in [0x380f090,0x380f2ec]:uc.emu_stop()
  if pc==0x100004:calls.append('381221c');uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X20,C);u.reg_write(UC_ARM64_REG_X19,C+0xe8);u.reg_write(UC_ARM64_REG_SP,0x300f00)
 u.emu_start(0x380f06c,0x100000,count=1000)
 expected=c5!=0 and flag1a7==0 and controller274<=0
 assert len(calls)==int(expected and not flag1a6)
 return dict(input=dict(c5=c5,flag1a7=flag1a7,flag1a6=flag1a6,controller274=controller274),requests=calls,stoppedAt=hex(u.reg_read(UC_ARM64_REG_PC)))
def worker(completed,pointAccepted,recoverySuccess):
 m=Memory();u=m.u
 C,T,A,P,POS,ROOTOBJ,ROOTVT,ROOTSVC,HANDLE,PHYS=range(0x200000,0x20a000,0x1000)
 for a in [C,T,A,P,POS,ROOTOBJ,ROOTVT,ROOTSVC,HANDLE,PHYS,0x300000,0x100000]:m.put(a,bytes(4096))
 m.put(T,bytes.fromhex(initial['constructor']['ordinaryFlashBytesHex']));m.q(C,T);m.q(C+0xe8,A)
 m.put(C+0x1a4,bytes([completed]));m.w(C+0x28,1000000);m.w(C+0x38,4000)
 origin=[1000,70,1000];initialPoint=[5000,70,1000];current=[3500,400,900];recovered=[4700,800,1100]
 m.point(C+0x84,origin);m.point(C+0x94,initialPoint);m.point(C+0x120,origin);m.point(C+0x58,[1000,0,0]);m.point(POS,current)
 m.q(A+0x250,P);m.q(A+0x2f0,PHYS);m.q(PHYS,0x20a000);m.put(0x20a000,bytes(4096))
 m.q(0x20a000+0x1e0,0);m.q(0x49afff0,0x20b000);m.q(0x20b000,0x20c000);m.q(0x20c000,ROOTOBJ);m.q(ROOTOBJ+0x298,ROOTSVC);m.q(ROOTSVC,ROOTVT);m.q(ROOTVT+0x228,0x100028)
 m.q(HANDLE,0x20d000);m.put(0x20d000,bytes(4096))
 m.put(0x381221c,data(0x381221c,0xe18));m.put(0x380d0ac,data(0x380d0ac,0x5c));m.put(0x380ea0c,data(0x380ea0c,0x78))
 # Whole final-position worker; these external providers are deliberately explicit.
 slots={0x4a4e9c8:0x100004,0x4a43a88:0x100008,0x4b3bd80:0x10000c,0x4b2cd40:0x100010,
  0x4a54b08:0x100014,0x4a54c00:0x100018,0x4bddf18:0x10001c,0x4a54cd8:0x100020,0x4a54ce8:0x100024,
  0x4b5b320:0x10002c,0x4a54c20:0x100030}
 for slot,target in slots.items():m.q(slot,target)
 for address in [0x22428ec,0x2283534,0x2de303c,0x257f3a8]:m.put(address,bytes.fromhex('c0035fd6'))
 calls=[]
 def result(uc,v):
  uc.reg_write(UC_ARM64_REG_X0,(v[0]&0xffffffff)|((v[1]&0xffffffff)<<32))
  uc.reg_write(UC_ARM64_REG_X1,(v[2]&0xffffffff)|(1<<40))
 def hook(uc,pc,size,user):
  handled=True
  if pc==0x100004:pass
  elif pc==0x100008:uc.reg_write(UC_ARM64_REG_X0,0x20e000)
  elif pc==0x10000c:uc.reg_write(UC_ARM64_REG_X0,HANDLE)
  elif pc==0x100010:uc.reg_write(UC_ARM64_REG_W0,0)
  elif pc==0x100014:
   calls.append(dict(kind='point-validation',point=m.xyz(uc.reg_read(UC_ARM64_REG_X1))))
   uc.reg_write(UC_ARM64_REG_W0,int(pointAccepted))
  elif pc==0x100018:
   calls.append(dict(kind='height',point=m.xyz(uc.reg_read(UC_ARM64_REG_X1))))
   m.w(uc.reg_read(UC_ARM64_REG_X3),300);uc.reg_write(UC_ARM64_REG_W0,1)
  elif pc==0x10001c:
   v=m.xyz(uc.reg_read(UC_ARM64_REG_X1));calls.append(dict(kind='postprocess',point=v))
   m.put(uc.reg_read(UC_ARM64_REG_X2),b'\0');result(uc,v)
  elif pc in [0x100020,0x100024]:
   calls.append(dict(kind='recovery',provider='initial-forward'if pc==0x100020 else'current-forward'))
   flag=uc.reg_read(UC_ARM64_REG_X4 if pc==0x100020 else UC_ARM64_REG_X3);m.put(flag,bytes([recoverySuccess]));result(uc,recovered)
  elif pc==0x100028:pass
  elif pc==0x10002c:uc.reg_write(UC_ARM64_REG_W0,0)
  elif pc==0x100030:
   calls.append(dict(kind='height',point=m.xyz(uc.reg_read(UC_ARM64_REG_X0))))
   m.w(uc.reg_read(UC_ARM64_REG_X1),300);uc.reg_write(UC_ARM64_REG_W0,1)
  elif pc==0x22428ec:uc.reg_write(UC_ARM64_REG_X0,POS)
  elif pc==0x2283534:uc.reg_write(UC_ARM64_REG_W0,0)
  elif pc==0x2de303c:calls.append(dict(kind='frame-request',frame=uc.reg_read(UC_ARM64_REG_W1)))
  elif pc==0x257f3a8:calls.append(dict(kind='physical-request',point=m.xyz(uc.reg_read(UC_ARM64_REG_X1)),argument2=uc.reg_read(UC_ARM64_REG_W2)))
  else:handled=False
  if handled:uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,C),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_X30,0x100000)]:u.reg_write(r,v)
 try:u.emu_start(0x381221c,0x100000,count=20000)
 except Exception:print('pc',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 assert u.reg_read(UC_ARM64_REG_PC)==0x100000
 return dict(input=dict(completed=completed,pointAccepted=pointAccepted,recoverySuccess=recoverySuccess),origin=origin,initialPoint=initialPoint,current=current,recoveredProviderPoint=recovered,groundProviderHeight=300,calls=calls)
fixtures=[worker(c,p,r)for c,p,r in [(False,True,False),(True,True,False),(False,False,True),(False,False,False),(True,False,True),(True,False,False)]]
expectedPoints=[[5000,300,1000],[3500,400,900],[4700,300,1100],[1000,300,1000],[4700,300,1100],[5000,70,1000]]
for f,point in zip(fixtures,expectedPoints):
 assert [c for c in f['calls']if c['kind']=='physical-request']==[dict(kind='physical-request',point=point,argument2=0)]
gateFixtures=[gate(c5,a7,a6,k)for c5 in [False,True]for a7 in [False,True]for a6 in [False,True]for k in [-1,0,1]]
links={0x4b4af28:0x381221c,0x4a54b08:0x237f228,0x4bddf18:0x41017d0,0x4a54c00:0x2384940,0x4a54c20:0x2384f1c,0x4a54cd8:0x2389050,0x4a54ce8:0x23893f0,0x4b5b320:0x392e3f4}
assert all(rel[k]==v for k,v in links.items())
ranges=[('Leave outer correction gate',0x380f06c,0x94),('Leave1a6 branch',0x380f2e4,0x28),('Leave final-position call',0x380f490,0x14),('complete final-position worker',0x381221c,0xe18),('literal MoveActor type getter',0x380d0ac,0x5c),('literal area-limit getter',0x380ea0c,0x78),('teleport worker completion call',0x38105e4,0x24),('fresh reset clears1a5..1a8',0x3813390,0x28)]
proof=dict(schemaVersion=1,authority='Original ARM64 Leave gate and whole final-position worker with explicit host providers; no native process operations.',
 dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in [initial_path,ROOT/'public/reference/native-combat/flash-lifecycle.json']],
 nativeSource=dict(path=str(REF/'gamecore-live-executable/libGameCore-live-code.so'),sha256=sha((REF/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())),
 pointerFixups={hex(k):hex(v)for k,v in links.items()},code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l))for n,a,l in ranges],
 gateFixtures=gateFixtures,workerFixtures=fixtures,
 providers=dict(earlyDimensionPredicate=False,pointValidation='explicit selected boolean',forwardRecovery='explicit selected XYZ and success byte',groundHeight=300,postprocessor='identity provider; output flag0',physicalCommit='request recorder only',frameAndNotifications='neutral recorders',actorPoint='explicit current physical packet'),
 contract=dict(gate='CachedC5true,1a7false,controller274<=0 selects default1a6false call381221c. C5false skips this early call; other cleanup is not executed by gate fixtures.',
  completed='For literal MoveType2, completion1a4true selects current-position validation at3812c64. A valid current point is postprocessed and re-requested; initial94 is not blindly restored.',
  incomplete='Completionfalse selects initial94 validation at38127cc; valid initial point obtains ground height, updates rawB0 for a null transform parent and postprocesses before physical request.',
  recovery='Rejected initial/current points use separate forward recovery entry points. Supplied success chooses recovered point; supplied failure uses separately retained fallback/postprocessing paths.',
  timing='Teleport worker requests completiontrue after its position/notification work. A normal cross100 Leave therefore has a completion-dependent path. Late first132 Enter+Leave may still have completionfalse and can issue initial-point correction.',
  flags='Fresh reset clears1a5..1a8. Other callbacks can change flags. IgnoreCollision/C5 producer does not here bind Entity rawE4/E5 semantics.'),
 limits=['Point, recovery, height and postprocess results are explicit host providers, not reconstructed geometry or native runtime observations.',
  'Physical request257f3a8 is recorded; actual transform storage and notifications are not executed.',
  'Current/initial points, generations, null transform parent, common initialized frame and neutral callbacks are prepared inputs.',
  'C5false gate skip does not prove every subsequent Leave cleanup is position-neutral.',
  'No unconditional native late-entry teleport, zero-motion guarantee, active skill slot, or paired native cast trace is claimed.'],
 generator=dict(path='tools/extraction/build_native_flash_leave.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-leave.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),gateCases=len(gateFixtures),workerCases=len(fixtures),sha256=sha(out.read_bytes()))))
