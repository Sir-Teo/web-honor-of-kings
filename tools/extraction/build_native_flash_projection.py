#!/usr/bin/env python3
"""Flash teleport optimizer consumer boundaries and post-provider keepY stores."""
import hashlib,json,struct,sys
from pathlib import Path
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REF/'angela-s3-particle-transform'))
from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[('teleport update dispatch',0x380dbb0,0xb8),('complete teleport worker',0x380fbb0,0xc44),('optimized destination wrapper',0x2388cfc,0x354),('optimized search prefix',0x238096c,0x130),('destination postprocessor',0x41017d0,0x280),('direct virtual138 commit',0x381048c,0x50)]
links={0x4b4ae98:0x380fbb0,0x4bdde48:0x40fe138,0x4bddf10:0x410156c,0x4a54cd0:0x2388cfc,0x4bddf18:0x41017d0,0x4a54b08:0x237f228,0x4a54ba0:0x238096c,0x4a54bb0:0x23822c0,0x4a54c68:0x2385b30,0x4a54c40:0x23854ec}
assert all(rel[k]==v for k,v in links.items())
schema=json.loads((REF.parent/'android-runtime/age-damage-schemas/schemas.json').read_text());schema=next(c for c in schema['classes']if c['eventClass']=='AGE::MoveActorDuration');fields={p['name']:p['nativeFieldOffset']for p in schema['properties']}
assert {k:fields[k]for k in ['teleport','keepY','IgnoreCollision','bUseFlushMoveOptimization']}==dict(teleport=0x150,keepY=0x152,IgnoreCollision=0x153,bUseFlushMoveOptimization=0x16a)
def fixture(keepY,current,candidate,postCandidate):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def write(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 def q(a,v):write(a,struct.pack('<Q',v))
 def w(a,v):write(a,struct.pack('<I',v))
 def point(v):return struct.pack('<iiiBBH',*v,1,1,0)
 def unpack(a):return list(struct.unpack('<iii',u.mem_read(a,12)))
 write(0x380fbb0,data(0x380fbb0,0xc44))
 write(0x100000,bytes.fromhex('c0035fd6')*8)
 for a in [0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x300000]:write(a,bytes(0x1000))
 context,template,actor,transform,cur,vt=range(0x200000,0x206000,0x1000);stack=0x300800
 q(context,template);q(context+0xe8,actor);q(actor+0x250,transform);q(transform,vt);q(vt+0x138,0x10000c)
 write(template+0x16a,b'\1');write(template+0x152,bytes([keepY]));w(template+0x138,777)
 write(cur,point(current));write(stack+0x48,point([4000,0,0]));write(stack+0x5c,b'\1')
 for slot,target in [(0x4b523f8,0x100000),(0x4a54cd0,0x100004),(0x4bddf18,0x100008)]:q(slot,target)
 calls=[]
 def retPoint(v):
  raw=point(v);u.reg_write(UC_ARM64_REG_X0,int.from_bytes(raw[:8],'little'));u.reg_write(UC_ARM64_REG_X1,int.from_bytes(raw[8:],'little'))
 def hook(uc,a,n,user):
  if a==0x100000:u.reg_write(UC_ARM64_REG_X0,cur)
  elif a==0x100004:
   calls.append(dict(provider='optimized resolver stub',owner=u.reg_read(UC_ARM64_REG_X0)==actor+0x2f0,displacement=unpack(u.reg_read(UC_ARM64_REG_X1)),current=unpack(u.reg_read(UC_ARM64_REG_X2)),optimization=u.reg_read(UC_ARM64_REG_W4),searchRadius=u.reg_read(UC_ARM64_REG_W5),arg6=u.reg_read(UC_ARM64_REG_W6)));retPoint(candidate)
  elif a==0x100008:
   calls.append(dict(provider='postprocessor stub',input=unpack(u.reg_read(UC_ARM64_REG_X1)),current=unpack(u.reg_read(UC_ARM64_REG_X3)),ignoreAreaLimit=u.reg_read(UC_ARM64_REG_W4)));retPoint(postCandidate)
  elif a==0x10000c:
   calls.append(dict(provider='physical virtual138 recorder',candidate=unpack(u.reg_read(UC_ARM64_REG_X1)),arg2=u.reg_read(UC_ARM64_REG_W2)));u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,value in [(UC_ARM64_REG_X19,context),(UC_ARM64_REG_X20,context+0xe8),(UC_ARM64_REG_X25,0x4b52000),(UC_ARM64_REG_X26,0x4bdd000),(UC_ARM64_REG_SP,stack)]:u.reg_write(reg,value)
 u.emu_start(0x3810078,0x38102f0,count=800)
 got=unpack(stack+0x38);expected=[postCandidate[0],current[1]if keepY else postCandidate[1],postCandidate[2]];assert got==expected,(got,expected)
 assert [x['provider']for x in calls]==['optimized resolver stub','postprocessor stub']
 assert calls[0]['optimization']==1 and calls[0]['searchRadius']==777 and calls[0]['arg6']==0
 assert calls[1]['input']==candidate and calls[1]['ignoreAreaLimit']==0
 u.reg_write(UC_ARM64_REG_X22,actor)
 u.emu_start(0x381048c,0x38104dc,count=100)
 assert calls[-1]['candidate']==expected and calls[-1]['arg2']==0
 return dict(keepY=bool(keepY),current=current,resolverOutput=candidate,postprocessorOutput=postCandidate,finalCandidate=got,calls=calls)
fs=[fixture(k,[100,70,200],[4100,900,200],[3990,850,180])for k in [0,1]]
proof=dict(schemaVersion=1,authority='Retained native MoveActor teleport/optimization consumers; host execution only after caller/provider admission. No live Flash or navigation execution.',source=dict(path=str(REF/'gamecore-live-executable/libGameCore-live-code.so'),sha256=sha((REF/'gamecore-live-executable/libGameCore-live-code.so').read_bytes())),schemaFields={k:hex(fields[k])for k in ['teleport','keepY','IgnoreCollision','bUseFlushMoveOptimization']},pointerFixups={hex(k):hex(v)for k,v in links.items()},code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l))for n,a,l in regions],fixtures=fs,fixtureBoundary=dict(originalInstructions=True,targetInvocations=0,explicitStubs=['current transform getter','optimized resolver','postprocessor','physical virtual138 recorder'],entireTeleportWorkerExecuted=False,physicalStorageExecuted=False,navGeometryExecuted=False,executedSegments=[['0x3810078','0x38102f0'],['0x381048c','0x38104dc']],bridge='Commit fragment receives the same actor in X22, as supplied by the skipped intervening diagnostics/frame bookkeeping; those instructions and callbacks are not executed.'),limits=['Teleport dispatch still requires actual accepted event/context initialization and update.','The requested displacement/direction producer, frame conversion and slot/cooldown are separate proofs.','Optimized resolver2388cfc is distinct from ordinary post-step2383d24; no navigation-result identity fallback is admitted.','Whole search238096c, destination acceptance237f228/40fe138, fallback and height services remain external.','keepY changes candidate after postprocessing and does not prove candidate remained world-valid.','Direct virtual138 installed receiver, callbacks and MoveActor leave correction remain unadmitted.'],generator=dict(path='tools/extraction/build_native_flash_projection.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-projection.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
