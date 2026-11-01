"""Bounded rotation successor: original ARM64, explicit angle/command providers."""
from pathlib import Path
import sys,struct,json,hashlib
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
sha=lambda b:hashlib.sha256(b).hexdigest()
RANGES=[('ForbidAbility template defaults',0x36a1010,0xd8),('event Enter',0x2e4ae3c,0x5a0),('event Update',0x2e4b8e0,0x750),('bounded rotation',0x2e4c19c,0x584),('apply result',0x2e4c720,0x134),('movement command selector',0x379f584,0x120),('movement application gate',0x3800d58,0x1c0),('rational comparison',0x432757c,0x50),('vector turn trig consumer',0x433505c,0xc8),('sin cos rational lookup',0x434fc04,0x60)]
def fixture(current=(0,0,1000),desired=(1000,0,0),previous=0,now=66,command=True,valid=True,conversion=(1,180),remaining=(1,1)):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
  u.mem_write(a,b)
 def q(a,v):put(a,struct.pack('<Q',v))
 def w(a,v):put(a,struct.pack('<I',v&0xffffffff))
 def vec(a,v):put(a,struct.pack('<3iBBxx',*v,0,1))
 E=0x200000;T=0x201000;A=0x202000;P=0x203000;C=0x204000;H=0x205000;RET=0x100000;STUB=0x101000
 put(E,bytes(0x7000));put(0x300000,bytes(0x10000));put(RET,bytes.fromhex('c0035fd6'))
 for a,n in [(0x2e4b8e0,0x750),(0x2e4c19c,0x584),(0x432757c,0x50)]:put(a,data(a,n))
 trace=[];callbacks={};idx=0
 def bind(slot,name,fn):
  nonlocal idx
  a=STUB+idx*4;idx+=1;put(a,bytes.fromhex('c0035fd6'));q(slot,a);callbacks[a]=(name,fn)
 def ret0():u.reg_write(UC_ARM64_REG_X0,0)
 def heading():
  trace.append(dict(kind='commandHeading',heading=u.reg_read(UC_ARM64_REG_W1)));u.reg_write(UC_ARM64_REG_X0,(desired[0]&0xffffffff)|((desired[1]&0xffffffff)<<32));u.reg_write(UC_ARM64_REG_X1,desired[2]&0xffffffff)
 def angle():
  put(u.reg_read(UC_ARM64_REG_X8),struct.pack('<2q',*remaining))
 def rotated():
  angle=struct.unpack('<2q',u.mem_read(u.reg_read(UC_ARM64_REG_X1),16));trace.append(dict(kind='rotate',angle=list(angle)));u.reg_write(UC_ARM64_REG_X0,0);u.reg_write(UC_ARM64_REG_X1,1000)
 def apply():
  trace.append(dict(kind='apply',vector=list(struct.unpack('<3i',u.mem_read(u.reg_read(UC_ARM64_REG_X1),12))),speed=struct.unpack('<i',struct.pack('<I',u.reg_read(UC_ARM64_REG_W2)))[0]))
 bind(0x4a4e9c8,'profiling',ret0);bind(0x4b43068,'commandProvider',lambda:u.reg_write(UC_ARM64_REG_X0,H));bind(0x4bf0348,'commandHeadingProvider',heading);bind(0x4ab2af8,'baseUpdate',ret0);bind(0x4bf03a0,'remainingAngleProvider',angle);bind(0x4bf0338,'rotationProvider',rotated);bind(0x4adb0d8,'applicationBoundary',apply)
 q(0x4adb0c8,0x2e4c19c);q(0x4befce0,0x432757c);q(0x49b0080,H+0x100);q(H+0x100,0)
 q(E+0x10,T);q(E+0x38,A);w(A+0xc,7);w(E+0x40,7 if valid else 8);q(E+0x68,A);w(E+0x70,7);q(A+0x250,P);q(H,C if command else 0);w(C+0xc,9);w(H+8,9);put(C+0x1a,struct.pack('<h',123));vec(P+0x90,current);w(E+0xa4,previous);w(T+0x50,45);put(0x4c011c8,struct.pack('<2q',*conversion))
 def hook(uc,a,n,user):
  if a in callbacks:callbacks[a][1]()
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_LR,RET);u.reg_write(UC_ARM64_REG_X0,E);u.reg_write(UC_ARM64_REG_X1,0);u.reg_write(UC_ARM64_REG_W2,now);u.emu_start(0x2e4b8e0,RET,count=30000)
 return dict(input=dict(current=list(current),desired=list(desired),previous=previous,now=now,command=command,actorValid=valid,preparedConversion=list(conversion),preparedRemainingAngle=list(remaining)),lastTime=struct.unpack('<i',u.mem_read(E+0xa4,4))[0],storedDesired=list(struct.unpack('<3i',u.mem_read(E+0x80,12))),speed=struct.unpack('<i',u.mem_read(E+0xa0,4))[0],rotating=bool(u.mem_read(E+0xa8,1)[0]),reached=bool(u.mem_read(E+0xa9,1)[0]),trace=trace)
fixtures=[]
for now in [0,1,66,300,366,1000]:
 for desired in [(1000,0,0),(-1000,0,0),(0,0,-1000),(0,0,1000)]:fixtures.append(fixture(now=now,desired=desired))
fixtures += [fixture(previous=300,now=366),fixture(command=False),fixture(valid=False),fixture(remaining=(1,1000)),fixture(conversion=(2,180))]
for f in fixtures:
 i=f['input'];assert f['lastTime']==(i['now']if i['actorValid']else i['previous'])
 for t in f['trace']:
  if t['kind']=='rotate':assert t['angle']==[f['speed']*(i['now']-i['previous'])*i['preparedConversion'][0],i['preparedConversion'][1]*1000]
 assert len([t for t in f['trace']if t['kind']=='apply'])<=1
def commandFixture(queued,current,selectorFlag,count):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
  u.mem_write(a,b)
 def q(a,v):put(a,struct.pack('<Q',v))
 def w(a,v):put(a,struct.pack('<I',v))
 H,A,C,Q,V,P,PV,N=range(0x200000,0x208000,0x1000)
 put(H,bytes(0x8000));put(0x300000,bytes(4096));put(0x379f584,data(0x379f584,0x120))
 for a in [0x100000,0x100004,0x100008,0x10000c]:put(a,bytes.fromhex('c0035fd6'))
 q(H,A);w(H+8,7);w(A+0xc,7);q(A+0x158,C);w(A+0x160,8);w(C+0xc,8);w(C+0x328,count)
 for off,obj,present in [(0x128,Q,queued),(0x108,Q+0x100,current)]:
  q(C+off,obj if present else 0);w(C+off+8,9);w(obj+0xc,9);put(obj+0x18,b'\x83');q(obj,V)
 q(V+0x18,0x100004);q(P,PV);q(PV+0xb8,0x10000c);q(0x4a462d8,0x100008);q(0x4a6b650,N)
 def hook(uc,a,n,user):
  if a==0x100004:uc.reg_write(UC_ARM64_REG_X0,P)
  elif a==0x100008:uc.reg_write(UC_ARM64_REG_X0,0)
  elif a==0x10000c:uc.reg_write(UC_ARM64_REG_X0,1)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x300ff0);u.reg_write(UC_ARM64_REG_LR,0x100000);u.reg_write(UC_ARM64_REG_X0,H);u.reg_write(UC_ARM64_REG_W1,int(selectorFlag));u.emu_start(0x379f584,0x100000,count=1000)
 result=u.reg_read(UC_ARM64_REG_X0);selection='queued'if result==C+0x128 else'current'if result==C+0x108 else'missing'if result==N else'UNKNOWN'
 expected='queued'if queued else'current'if current and(not selectorFlag or count==0)else'missing';assert selection==expected
 return dict(queued=queued,current=current,selectorFlag=selectorFlag,controller328=count,selection=selection)
commandFixtures=[commandFixture(q,c,f,n)for q in [False,True]for c in [False,True]for f in [False,True]for n in [0,1]]
# Original default ctor: source root9 omits move-rotation flag C8.
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a,n in [(0x3600000,0xb0000),(0x1f6b000,0x1000),(0x100000,0x1000),(0x200000,0x1000),(0x300000,0x1000)]:u.mem_map(a,n)
u.mem_write(0x36a1010,data(0x36a1010,0xd8));u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));u.mem_write(0x200000,bytes([0xa5])*4096);u.reg_write(UC_ARM64_REG_SP,0x300ff0);u.reg_write(UC_ARM64_REG_LR,0x100000);u.reg_write(UC_ARM64_REG_X0,0x200000);u.emu_start(0x36a1010,0x100000,count=1000)
ctor=bytes(u.mem_read(0x200000,0x100));assert ctor[0xa4]==ctor[0xc8]==0
root=next(x for x in json.loads((ROOT/'public/reference/native-combat/skill-damage-types.json').read_bytes())['programs']if x['key']=='f095c06a024f39f9')
root9=next(t for t in root['tracks']if t['index']==9);assert not any(p['name']=='forbidMoveRotate'for p in root9['events'][0]['properties'])
selectedForbid=dict(track=root9,originalConstructorBytesHex=ctor.hex(),forbidMoveDefault=ctor[0xa4],forbidMoveRotateDefault=ctor[0xc8],contribution='Root9 authors forbidMove=true counter1. Omitted forbidMoveRotate C8 remainsfalse, so this track doesnotadd counter5. Other active effects remainseparate.')
out=ROOT/'public/reference/native-combat/angela-s3-rotation.json';deps=['public/reference/native-combat/angela-s3-geometry.json','public/reference/native-combat/set-attack-dir-defaults.json','public/reference/native-combat/angela-s2-initial-control.json']
proof=dict(schemaVersion=1,authority='Retained original ARM64 Update and bounded rotation; host-only explicit prepared command, remaining-angle, conversion-global, trig and apply providers. No live runtime state or exact degrees/radian admission.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeImage=dict(path=str(p),sha256=sha(p.read_bytes())),dependencies={x:sha((ROOT/x).read_bytes())for x in deps},code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in RANGES],pointerJoins={hex(k):hex(rel[k])for k in [0x4adb0a8,0x4adb0c8,0x4adb0d8,0x4b43068,0x4bf0348,0x4bf03a0,0x4bf0338,0x4befce0,0x4b4a668]},fixtures=fixtures,commandFixtures=commandFixtures,selectedForbid=selectedForbid,contract=dict(time='Enter clears event A4. Update stores relative action-time W2 and uses signed32 current−previous. This is not wall-clock delta; first eligible Update has no implicit start300 subtraction.',desired='Ordinary source defaults choose command route. Enter resolves moveCmdHostId−1 through context; invalid resolved host falls back to target actor38. Command selector379f584 validates actor/controller and queued/current kind83 command. Signed short command+1a feeds4335124. Physical frame conversion precedes storage80. Missing command copies current forward and skips application.',turn='For same-frame horizontal vectors, cross=currentZ*desiredX−currentX*desiredZ selects signed source45; opposite-collinear chooses positive45. Same vector and collinear nonnegative dot skip. Remaining-angle comparison snaps desired when remaining<=absolute step, else invokes433505c.',step='Signed rational numerator=signedSpeed*relativeDelta*global4c011c8.numerator; denominator=1000*global4c011c8.denominator. Conversion global is BSS and its selected initializer/value remains unresolved. Fixture1/180 is explicitly prepared, not an observed native degrees conversion.',controller='Apply2e4c720 passes W2=1 W3=0 into38017cc. Its3800d58 rejects nonzero vectors when controller+250>=1. RotateActor does not decrement/reincrement this counter around apply. Default checkCmdHostCanRotatefalse skips35943a4; selected ignoreForbiddenMoveStatefalse passesW1=0 andskips current-command +328 gate; W1bit0true enables it. Queued validated type83 command isselected beforethatgate.'),emulation=dict(fixtureCount=len(fixtures),targetInvocations=0,executed=['whole2e4b8e0','whole2e4c19c','original432757c'],providers=['profiling/baseUpdate no-op','379f584 replacement provides prepared validated command handle (selector itself retained static)','4335124 replacement provides prepared heading vector; heading123 is trace-only','43355b8 replacement provides prepared remaining-angle rational','BSS4c011c8 explicitly prepared rational','433505c replacement records exact rational and returns prepared forward; no trig output claim','2e4c720 replacement records apply; actual controller path retained static','Separate16fixtures executewhole379f584 with explicit commandvirtualtype providers; initializedvalidhandles/type83; retainedsingleton fallback prepared']),limits=['No degrees/second, radians/second or native trig quantization inferred from source45.','No selected current command or input-command producer observed; no pointer aim claim.','Whole Enter not executed; host fallback is retained instruction evidence.','Application fixtures stop at prepared boundary; exact selected R controller counter and acceptance require separate positive admission.','Do not replace browser steering with this prepared fixture profile as native behavior.'])
out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()),len(fixtures))
