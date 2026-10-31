#!/usr/bin/env python3
"""Original MoveActor constructor and Flash type2 pre-projection initializer."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REF/'angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
source_path=ROOT/'public/reference/native-combat/flash-source.json';source=json.loads(source_path.read_bytes())
schema=next(s for s in source['usedSchemas']if s['eventClass']=='AGE::MoveActorDuration')
program=next(p for p in source['programs']if p['key']==source['roots'][0]['rootProgramKey'])
tracks=[t for t in program['tracks']if t['eventClass']=='AGE::MoveActorDuration'];assert len(tracks)==2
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
def template(track):
 m=Memory();u=m.u;T=0x200000;m.put(T,bytes([0xa5])*4096);m.put(0x300000,bytes(4096));m.put(0x100000,bytes.fromhex('c0035fd6')*2)
 m.put(0x35e5378,data(0x35e5378,0xf4));m.put(0x102ca00,data(0x102ca00,16));m.put(0x1f6be8c,bytes.fromhex('c0035fd6'))
 for r,v in [(UC_ARM64_REG_X0,T),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_X30,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x35e5378,0x100000,count=1000)
 defaults=bytes(u.mem_read(T,0x180));assert defaults[0x16a]==0 and struct.unpack_from('<i',defaults,0x138)[0]==0
 assert struct.unpack_from('<4i',defaults,0xa0)==(-1,-1,0,-1)
 for p in track['events'][0]['properties']:
  f=schema['properties'][p['propertyIndex']];assert f['name']==p['name'];assert p['rawHex'].startswith('00')
  payload=bytes.fromhex(p['rawHex'])[1:];assert len(payload)==(1 if f['nativeValueTypeName']=='bool'else 4)
  m.put(T+f['nativeFieldOffset'],payload)
 return defaults,bytes(u.mem_read(T,0x180))
defaults,ordinary=template(tracks[0]);_,keep=template(tracks[1])
assert ordinary[0x150]==ordinary[0x153]==ordinary[0x169]==ordinary[0x16a]==1
assert ordinary[0x152]==0 and keep[0x152]==1
assert ordinary[:0x152]==keep[:0x152] and ordinary[0x153:]==keep[0x153:]
def fixture(current,direction,found=True,forward=(0,0,1000)):
 m=Memory();u=m.u
 for a,n in [(0x3814998,0x2400),(0x4334f84,0xd8),(0x434f9f0,0x4c)]:m.put(a,data(a,n))
 for a in [0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x207000,0x208000,0x300000]:m.put(a,bytes(4096))
 C,T,actor,physical,position,execution,selfHandle,nullHandle,out=range(0x200000,0x209000,0x1000)
 m.put(T,ordinary);m.q(C,T);m.q(C+0xe8,actor);m.w(C+0xf0,7);m.w(actor+0xc,7);m.w(actor+8,1)
 m.q(actor+0x250,physical);m.q(actor+0x2f0,physical);m.put(physical+0xf4,b'\1');m.point(position,current);m.point(physical+0x90,forward)
 m.q(execution,actor);m.q(selfHandle,actor);m.w(selfHandle+8,7)
 m.w(C+0x38,4000);m.w(C+0x28,1000000)
 for slot,target in [(0x4b523f8,0x100004),(0x4acfff8,0x100008),(0x4ad03f0,0x10000c),(0x4bf0328,0x4334f84),(0x4bf13a0,0x434f9f0)]:m.q(slot,target)
 m.q(0x49b0bf8,0x209000);m.q(0x209000,0x20a000)
 calls=[]
 def hook(uc,pc,size,user):
  if pc==0x38153ec:uc.emu_stop();return
  if not 0x100004<=pc<=0x10000c:return
  if pc==0x100004:uc.reg_write(UC_ARM64_REG_X0,position)
  if pc==0x100008:
   calls.append(dict(kind='skill-direction-fetch',key=hex(uc.reg_read(UC_ARM64_REG_X1)),found=found))
   if found:m.put(uc.reg_read(UC_ARM64_REG_X2),struct.pack('<3i',*direction))
   uc.reg_write(UC_ARM64_REG_W0,int(found))
  if pc==0x10000c:uc.reg_write(UC_ARM64_REG_X0,selfHandle if uc.reg_read(UC_ARM64_REG_W1)==0 else nullHandle)
  uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,C),(UC_ARM64_REG_X1,execution),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_X3,out),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_X30,0x100000)]:u.reg_write(r,v)
 try:u.emu_start(0x3814998,0x38156fc,count=10000)
 except Exception:print('pc',hex(u.reg_read(UC_ARM64_REG_PC)));raise
 stopped=u.reg_read(UC_ARM64_REG_PC);assert stopped in [0x38156fc,0x38153ec]
 return dict(current=current,skillDirection=direction,skillDirectionFound=found,forward=forward,
  retainedDirection58=m.xyz(C+0x58),distance38=struct.unpack('<i',u.mem_read(C+0x38,4))[0],requestedDestination94=m.xyz(C+0x94)if stopped==0x38156fc else None,stoppedAt=hex(stopped),calls=calls)
fixtures=[fixture(c,d)for c in [(0,0,0),(-20000,70,-20000),(2147483000,-50,-2147483000)]for d in [(1000,0,0),(-1000,0,0),(0,0,1000),(1000,0,1000),(1000,777,-1000),(0,0,0)]]
fixtures.extend(fixture((1000,70,2000),(777,111,555),False,f)for f in [(0,0,1000),(-500,99,700),(0,0,0)])
fixtures.extend(fixture((1000,70,2000),d)for d in [(1,0,0),(0,777,0),(1,0,1),(-1,0,-1)])
assert fixtures[0]['requestedDestination94']==[4000,0,0] and fixtures[1]['requestedDestination94']==[-4000,0,0]
assert fixtures[3]['requestedDestination94']==[2828,0,2828]
assert fixtures[4]['retainedDirection58']==[1000,0,-1000]
ranges=[('original template constructor',0x35e5378,0xf4),('complete destination initializer',0x3814998,0x2400),('original direction rescaler',0x4334f84,0xd8),('original integer square root',0x434f9f0,0x4c)]
proof=dict(schemaVersion=1,authority='Original ARM64 constructor and initializer prefix in offline host Unicorn; target functions are never invoked.',
 dependencies=[dict(path=str(source_path.relative_to(ROOT)),sha256=sha(source_path.read_bytes()))],
 nativeSource=dict(path=str(REF/'gamecore-live-executable/libGameCore-live-code.so'),sha256=sha((REF/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())),
 constructor=dict(rva='0x35e5378',observerStub='0x1f6be8c',initialMemoryByte=165,constant=dict(rva='0x102ca00',bytesHex=data(0x102ca00,16).hex()),defaultBytesHex=defaults.hex(),ordinaryFlashBytesHex=ordinary.hex(),keepYFlashBytesHex=keep.hex()),
 code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l))for n,a,l in ranges],
 fixtures=fixtures,contract=dict(mode='Context type0 with literal template moveType2; actual self and initialized common physical frame supplied.',
  direction='bUseSkillDir obtains the typed vector; missing key falls back to physical forward. The common path clears directionY before normalization.',
  displacement='With physicalF4 enabled and bCheckNoMovefalse, horizontal squared direction<=1 reaches the abort request before destination production. Otherwise original4334f84 normalizes directly to4000, then native ADDW adds currentXYZ.',
  defaults='Original constructor sets optSearchRaidus0, bIgnoreAreaLimitfalse, bAdjustDirWhenFlushfalse, bIgnoreYDirfalse and all reference bitsfalse. Source fields are applied by registered schema offsets.',
  boundary='Stop38156fc after destination94 stores; no projection, actor command, estimated duration or final teleport commit executed.'),
 limits=['Typed skill-direction lookup and actor/point resolution are prepared stubs; native key identity and command producer are separate.',
  'Frame0 initialized packets only; conversions and special coordinate-frame paths are not admitted.',
  'The initial request is not a final destination: Flash optimizer, postprocessor, ground, keepY and physical commit follow separate consumers.',
  'Full template reflection/decoder allocation, callback mutations and actual slot admission remain unobserved.'],
 generator=dict(path='tools/extraction/build_native_flash_initial_target.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-initial-target.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),fixtures=len(fixtures),sha256=sha(out.read_bytes()))))
profile=ROOT/'src/native-flash-initial-target-profile.ts'
profile.write_text('// Generated by tools/extraction/build_native_flash_initial_target.py.\nexport const NATIVE_FLASH_INITIAL_TARGET_SOURCE = '+json.dumps(dict(url='/reference/native-combat/flash-initial-target.json',sha256=sha(out.read_bytes())),indent=2)+' as const;\n')
