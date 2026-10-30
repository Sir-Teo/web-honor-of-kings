import struct,json
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
f=open('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so','rb');e=ELFFile(f);ss=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];rs={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()}
def read(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(n)
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a,n in[(0x2ef2000,0xa000),(0x22cd000,0x1000),(0x4334000,0x2000),(0x434f000,0x1000),(0x4a4a000,0x6000),(0x4ae0000,0x2000),(0x4b52000,0x1000),(0x4bf0000,0x14000),(0x49af000,0x3000),(0x4b83000,0x1000),(0x4a58000,0x1000),(0x100000,0x10000),(0x200000,0x20000),(0x300000,0x10000)]:u.mem_map(a,n)
for a,n in[(0x2ef2b2c,0x1830),(0x2eef7ac,0x100),(0x2ef944c,0x24),(0x2ef91e4,0x268),(0x2ef7b00,0x29c),(0x2efb104,0x74),(0x2efb178,0x150),(0x2ef79a0,0x160),(0x2efc68c,0x18),(0x22cd64c,0x28),(0x22cd560,0x20),(0x4334f84,0x1b8),(0x434f9f0,0x214)]:
 try:u.mem_write(a,read(a,n))
 except UcError:
  u.mem_map(a&~4095,0x2000);u.mem_write(a,read(a,n))
COMP=0x200000;ACTOR=0x202000;TRANS=0x203000;POS=0x204000;T=0x205000;OWNER=0x206000;ENTITY=0x207000;VT=0x208000;ZERO=0x209000;ROOT_HOLDER=0x20a000;ROOT=0x20b000;MAN=0x20c000;ENV=0x20d000;RET=0x100000;stubNames={};nextstub=RET+0x10
Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v))
W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff))
def packet(a,p):u.mem_write(a,struct.pack('<3iBB',*p,0,1))
u.mem_write(RET,bytes.fromhex('c0035fd6'))
def stub(slot,name):
 global nextstub
 a=nextstub;nextstub+=16;u.mem_write(a,bytes.fromhex('c0035fd6'));Q(slot,a);stubNames[a]=name;return a
for a,t in rs.items():
 if any(lo<=a<hi for lo,hi in[(0x4ae0000,0x4ae2000),(0x4a4a000,0x4a50000),(0x4bf0000,0x4bf1400)]):Q(a,t)
for slot,name in [(0x4a4e9c8,'log'),(0x4a4e9f8,'log'),(0x4a4e9e8,'debugfalse'),(0x4ae0398,'environmentTrue'),(0x4b523f8,'position'),(0x4ae0338,'extraZero'),(0x4ae0388,'publishNoObserver'),(0x4a58680,'handlecopy')]:stub(slot,name)
Q(0x4bf8178,ZERO);stub(VT+0x148,'setdirection');SET=stub(VT+0x138,'setposition');EV=stub(VT+0xb0,'eventNoObserver')
Q(49 if False else 0x49b0038,ZERO+0x100);Q(ZERO+0x100,ZERO);packet(ZERO,[0,0,0]);Q(0x49afff0,0x4b83a58);Q(0x4b83a58,ROOT_HOLDER);Q(ROOT_HOLDER,ROOT);Q(ROOT+0x298,MAN);Q(MAN,VT);Q(0x49b0020,ZERO+0x100)
Q(COMP+0x20,ACTOR);W(COMP+0x28,1);W(ACTOR+0xc,1);Q(ACTOR+0x250,TRANS);Q(TRANS,VT);Q(ACTOR+0x2f0,ENTITY);W(COMP+0x108,3);Q(COMP+0x100,T);W(T+0xc4,2);u.mem_write(T+0x117,b'\1');u.mem_write(T+0x10f,b'\1');W(COMP+0x1ec,14500)

log=[]
def hook(uc,a,n,user):
 if a in stubNames:
  name=stubNames[a];log.append((name,hex(a)))
  if name=='position':uc.reg_write(UC_ARM64_REG_X0,POS)
  elif name=='setposition':ptr=uc.reg_read(UC_ARM64_REG_X1);uc.mem_write(POS,bytes(uc.mem_read(ptr,14)))
  elif name=='environmentTrue':uc.reg_write(UC_ARM64_REG_X0,1)
  elif name in ['debugfalse','optionalFalse']:uc.reg_write(UC_ARM64_REG_X0,0)
  elif name=='extraZero':uc.reg_write(UC_ARM64_REG_X0,0);uc.reg_write(UC_ARM64_REG_X1,0x10000000000)
  elif name=='handlecopy':Q(uc.reg_read(UC_ARM64_REG_X0),uc.reg_read(UC_ARM64_REG_X1))
 # record every actual call target to diagnose only

u.hook_add(UC_HOOK_CODE,hook)
fixtures=[]
for direction in [(0,0,10000),(6000,0,8000),(-6000,0,8000)]:
 for dt,near in [(0,False),(1,False),(15,False),(30,False),(15,True),(30,True),(100,True),(0,2),(2,3)]:
  goal=direction;position=(0,1000,0) if not near else (goal[0]-60,1000,goal[2]-80)
  goal=(goal[0],1000,goal[2]);position=goal if near==2 else ((goal[0],1000,goal[2]-29) if near==3 else position);u.mem_write(COMP+0x190,bytes(4));u.mem_write(COMP+0x1c0,bytes(8));u.mem_write(COMP+0x1e5,bytes(2));packet(COMP+0x48,goal);packet(COMP+0xe8,direction);packet(POS,position);log.clear()
  u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X0,COMP);u.reg_write(UC_ARM64_REG_X1,ENV);u.reg_write(UC_ARM64_REG_W2,dt);u.reg_write(UC_ARM64_REG_LR,RET);u.emu_start(0x2ef2b2c,RET,count=200000)
  fixtures.append({'input':{'position':dict(zip('xyz',position)),'destination':dict(zip('xyz',goal)),'storedDirection':dict(zip('xyz',direction)),'deltaMs':dt},'position':dict(zip('xyz',struct.unpack('<3i',u.mem_read(POS,12)))),'movementStopped':bool(u.mem_read(COMP+0x1e5,1)[0]),'travelAccountedRaw':struct.unpack('<i',u.mem_read(COMP+0x190,4))[0]})
import hashlib
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);ranges=[]
for label,a,n in [('MoveType2 selector and direction-key read',0x2ef4a24,0x110),('direction fallback and overrides',0x2ef5f24,0x560),('effective distance destination and direction',0x2ef6484,0x2d0),('destination Y alignment',0x389ac10,0x100),('effective distance modifiers',0x2ef7218,0x3a0),('full motion core',0x2ef2b2c,0x1830),('remaining distance and inclusive reach',0x2ef91e4,0x28c),('relative destination helper',0x2ef7b00,0x29c),('completion setter',0x2efb104,0x74),('direction orientation only',0x2ef79a0,0x160),('Bullet defaults',0x2893890,0x8c)]:
 b=read(a,n);ranges.append({'label':label,'rva':hex(a),'length':n,'sha256':hashlib.sha256(b).hexdigest(),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,a)]})
proof={'schemaVersion':1,'authority':'Retained derived GameCore instruction ranges and host Unicorn execution. No target execution or live calls. Static selected branch, not observed installed actor state.','nativeImage':{'derivedSha256':hashlib.sha256(Path(f.name).read_bytes()).hexdigest()},'code':ranges,'pointerFixups':{hex(a):hex(rs[a])for a in [0x4ae0408,0x4ae02e8,0x4ae0428,0x4bf0328,0x4b524b8]},'admission':['Already entered original BulletTrigger layout3 MoveType2, selected S2 ordinary template.','Unchanged effective distance1f4=10000 and effective velocity1ec=14500; acceleration/gravity0; adjustSpeed false; ReachDestStop true. Configured values alone do not establish effective fields.','Caller supplies resolved _BulletUseDir or fallback direction, origin snapshot and current entry position; native input kind remains external.','Same normalized coordinate tag/frame; flat nonzero direction and initial currentY=originY; no relative movement1e9, dynamicFlushActor, homing or direction/distance override.','Valid moving actor generation and physical transform accepts the requested position unchanged; no observer/event/debug mutation, environment failure, special deferred1c2 branch or external stop.','Caller owns already-entered event clock, wrapper midpoint split, hit arbitration, and pool dependency scheduling. No assumed frame cadence.'],'destination':{'path':'2ef4a24 MoveType2 →2ef4ab4 bBulletUseDir → _BulletUseDir action-data key (49b0c10); missing key falls back at2ef5f24 to physical forward.','formula':'Q=origin+4334f84(resolvedDirection,effectiveDistance1f4); for gravity>=0 selected0,389ac10 replaces Q.y with currentY; store component48; componente8=Q−current at finalize.','keyInitializer':'234e77c: literal10caa3b _BulletUseDir. _BulletDir at10dd64b is a different key.','modifiers':'2ef6484→2efb2c8→2ef7218 may change distance even if bAtkRangeExtAddValue false. Effective10000 is an explicit admission.'},'step':{'scalar':'22cd560: signed32 MUL wrap(v*delta), signed division toward zero by1000.','reach':'2ef944c uses inclusive signed64 step²>=remainingXZ² from2ef91e4.','notReached':'Scale fixed component e8 by scalar through4334f84, add current position; zero extra offset and no gravity. virtual138 accepts candidate; account scalar.','reached':'2ef3750→2ef3ab0→2ef3d04 virtual138 accepts Q. Account floor sqrt remainingXZ².2ef3d88→2efb104 sets1e5=1 for layout3.','deferred':'If movingactor valid1d0 object has byte6c nonzero AND valid owner8 has valid158 object whose2c0>=1, sets1c2 instead of immediate1e5. Excluded; next core entry consumes1c2.','ordering':'Endpoint sets1e5 inside movement core before wrapper midpoint hit call/stopgate. Endpoint completion can satisfy dependency3 without accepted hit; wrapper proof remains separate.'},'emulation':{'engine':'Unicorn ARM64 host only','fixtures':len(fixtures),'targetInvocations':0,'actual':'Full motion core, scalar, vector scale, sqrt, remaining-distance/reach, relative goal, orientation helper, completion setter.','stubs':['Physical position getter/setter backed by same host packet','Physical direction setter no observer side effects','Logger/debug disabled','Environment gate admitted true','Extra dynamic-flush offset zero','Handle copying used only by no-observer event','Manager event and context publication no observers']},'fixtures':fixtures,'limits':['Conditional single-substep arithmetic only, no complete flight/pool compositor.','Entry chosen direction and native input/root frame still supplied; no installed runtime shape claim.','No native frame scheduling, callback arbitration, external stops, condition-track rebasing or pool absolute start derivation.']}
root=Path(__file__).resolve().parents[2];manifest=json.loads(Path('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/manifest.json').read_text());assert proof['nativeImage']['derivedSha256']==manifest['derivedSha256'];proof['nativeImage']['sourceSha256']=manifest['sourceSha256'];proof['dependencies']={name:hashlib.sha256((root/'public/reference/native-combat'/name).read_bytes()).hexdigest() for name in ['angela-s2-movement-order.json','angela-s2-lifecycle.json']};p=root/'public/reference/native-combat/angela-s2-ordinary-motion.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(hashlib.sha256(p.read_bytes()).hexdigest(),len(fixtures))
