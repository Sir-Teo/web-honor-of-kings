#!/usr/bin/env python3
"""Flash MoveActor bind, duration callbacks and selected teleport dispatch."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REF/'angela-s3-particle-transform'));sys.path.insert(0,str(ROOT/'tools/extraction'))
from core_code import data,dis,rel
from native_arthur_a4_query_fixtures import window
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
 def read(self,a,n):return bytes(self.u.mem_read(a,n))
 def word(self,a):return struct.unpack('<i',self.read(a,4))[0]
def bind_fixture(height_variant):
 m=Memory();u=m.u;C,T,E=0x200000,0x201000,0x202000
 for a in [C,T,E,0x300000,0x100000]:m.put(a,bytes(4096))
 m.put(T,bytes.fromhex(initial['constructor']['keepYFlashBytesHex'if height_variant else'ordinaryFlashBytesHex']))
 m.put(0x381a62c,data(0x381a62c,0x2ac));m.q(C+0x10,E);m.w(C+0x18,7);m.w(E+0xc,7);m.put(C+0xc4,b'\xa5\xa5')
 for r,v in [(UC_ARM64_REG_X0,C),(UC_ARM64_REG_X1,T),(UC_ARM64_REG_W2,0),(UC_ARM64_REG_X3,E),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_X30,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x381a62c,0x100000,count=1000)
 result=dict(keepY=height_variant,speed28=m.word(C+0x28),distance38=m.word(C+0x38),stayCurrentC4=m.read(C+0xc4,1)[0],ignoreCollisionC5=m.read(C+0xc5,1)[0])
 assert result==dict(keepY=height_variant,speed28=1000000,distance38=4000,stayCurrentC4=0,ignoreCollisionC5=1)
 return result
def wrapper_fixture(relative):
 m=Memory();u=m.u;E,A=0x200000,0x201000
 for a in [E,A,0x300000,0x100000]:m.put(a,bytes(4096))
 m.put(0x381f8b4,data(0x381f8b4,0x60))
 for slot,target in [(0x4a4e9c8,0x100004),(0x4b4ae68,0x100008),(0x4ab5260,0x10000c)]:m.q(slot,target)
 calls=[]
 def hook(uc,pc,size,user):
  if 0x100004<=pc<=0x10000c:
   if pc==0x100008:calls.append(dict(kind='MoveActor context Update',context=hex(uc.reg_read(UC_ARM64_REG_X0)),action=hex(uc.reg_read(UC_ARM64_REG_X1)),relativeMs=uc.reg_read(UC_ARM64_REG_W2)))
   if pc==0x10000c:calls.append(dict(kind='base Duration Update',relativeMs=uc.reg_read(UC_ARM64_REG_W2)))
   uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,E),(UC_ARM64_REG_X1,A),(UC_ARM64_REG_W2,relative),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_X30,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x381f8b4,0x100000,count=1000)
 assert calls==[dict(kind='MoveActor context Update',context=hex(E+0x38),action=hex(A),relativeMs=relative),dict(kind='base Duration Update',relativeMs=relative)]
 return dict(relativeMs=relative,calls=calls)
def teleport_route(teleport):
 m=Memory();u=m.u;C,T=0x200000,0x201000
 for a in [C,T,0x100000]:m.put(a,bytes(4096))
 m.put(0x380daf8,data(0x380daf8,0x170));m.q(C,T);m.put(T+0x150,bytes([teleport]));m.q(0x4b4ae98,0x100004)
 calls=[]
 def hook(uc,pc,size,user):
  if pc==0x380db00:uc.emu_stop()
  if pc==0x100004:
   calls.append(dict(kind='teleport worker',context=hex(uc.reg_read(UC_ARM64_REG_X0))))
   uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X19,C)
 u.emu_start(0x380daf8,0x380dc64,count=300)
 assert len(calls)==int(teleport)
 return dict(contextMode=0,literalTeleport=teleport,requests=calls,stoppedAt=hex(u.reg_read(UC_ARM64_REG_PC)),boundary='earlier context Update guards admitted; teleport worker itself recorded only')
links={0x4b4b158:0x381a62c,0x4b4ae58:0x380b874,0x4b4ae68:0x380d390,0x4b4ae78:0x380ebc0,0x4b4ae98:0x380fbb0,0x4b4af28:0x381221c}
assert all(rel[k]==v for k,v in links.items())
ranges=[('event bind wrapper',0x381fa6c,0x50),('whole context binder',0x381a62c,0x2ac),('event Enter wrapper',0x381f850,0x58),('event NORMALUpdate wrapper',0x381f8b4,0x60),('event Leave wrapper',0x381f920,0x54),('context Update live/completion guards',0x380d390,0xe4),('context Update teleport dispatch',0x380daf8,0x170),('Enter bNotMoveInActorSlot admission',0x380bdc4,0x84),('Enter beginning resets local clocks',0x380b874,0x9c),('Leave correction gate',0x380f06c,0x94),('Leave default1a6 branch',0x380f2e4,0x28),('Leave forced worker call',0x380f490,0x14),('Leave completion request',0x380f194,0x30),('final correction worker prefix',0x381221c,0x2c0)]
proof=dict(schemaVersion=1,authority='Original native source and bounded offline host fixtures; no target calls, native cast or live actor phase observed.',
 dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in [initial_path,ROOT/'public/reference/native-combat/arthur-a4-query.json',ROOT/'public/reference/native-combat/arthur-s1-dash-completion.json',ROOT/'public/reference/native-combat/arthur-s1-commit-branch-addendum.json',ROOT/'tools/extraction/native_arthur_a4_query_fixtures.py']],
 nativeSource=dict(path=str(REF/'gamecore-live-executable/libGameCore-live-code.so'),sha256=sha((REF/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())),pointerFixups={hex(k):hex(v)for k,v in links.items()},
 code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l))for n,a,l in ranges],
 bindFixtures=[bind_fixture(k)for k in [False,True]],wrapperFixtures=[wrapper_fixture(t)for t in [0,1,66,100,132]],teleportDispatchFixtures=[teleport_route(t)for t in [False,True]],
 durationFixtures=[window(*x,0,100)for x in [(0,0,False),(1,0,False),(66,0,False),(100,66,True),(101,100,True),(132,0,False),(200,0,False)]],
 contract=dict(binding='Event381fa6c binds embedded Context+38 with mode0. Original binder381a62c reads literal speed1000000/distance4000 and IgnoreCollisiontrue intoC5; neither keepY variant changes C5.',
  ordinaryUpdate='Event NORMALUpdate381f8b4 forwards event-relativeW2 directly to context380d390, then base Duration Update. Ordinary mode0 plus literal teleporttrue selects380fbb0 during that same Update invocation. No separate Actor-tick ownership is established or required by this callchain.',
  notMoveInActorSlot='Template16f/property89 is inspected in Enter380bdc4; false skips an additional actor+108 handle/slot check. Its name does not establish movement tick ownership.',
  clock='Original duration runner start0/end100: first positive66 enters and calls NORMALUpdate66; exact100 stays active; crossing101 leaves before ordinary Update. Fresh first132 enters then leaves without NORMALUpdate.',
  late='Missing ordinary Update does not establish no motion: admitted C5true/1a7false/controller274<=0/1a6false Leave can call final-correction worker381221c before completion. That worker has its own point/world/physical routing.',
  postBind='Initial destination projection and other callbacks can clear or change cachedC5 after the proved bind stage. C5=1 at bind is not an unconditional postEnter/live-context guarantee.'),
 limits=['Enter initial-target/world validation, registration callbacks, actor/controller state and physical commit remain separate from the callback route.',
  'Teleport worker recorded only by route fixtures; geometry/height/physical outputs are not supplied as successful cast observations.',
  'Late-entry Leave381221c must not be replaced by a zero-motion assumption or an unconditional destination commit.',
  'Generic duration fixtures record callbacks; their stubs do not execute the MoveActor callbacks or global service subscribers.',
  'No actual native clock phase, interleaving, repetition or native active slot was observed.'],generator=dict(path='tools/extraction/build_native_flash_lifecycle.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-lifecycle.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
