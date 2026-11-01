"""Whole retained kind3 control predicate and original Buff admission caller."""
import sys,struct
from unicorn import *
from unicorn.arm64_const import *
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data
RANGES=[(0x2e8ed2c,0x298),(0x2e8ec7c,0x58),(0x43077d4,0x70),(0x43078a0,0x20),(0x2281154,0x2b4),(0x3597f9c,0x70),(0x36ab640,0x220),(0x2399cf0,0x48)]
def fixture(effectType=2,controlType=1,subType=0,ignoreMask=0,kind3Count=1,casterExempt=False,invalid=None,sourceRow=None):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
  u.mem_write(a,b)
 def q(a,v):put(a,struct.pack('<Q',v))
 def w(a,v):put(a,struct.pack('<I',v&0xffffffff))
 HOLDER,CTX,USE,ROW,ACT,CTRL,LIST,SC,SOURCE,SOURCECTRL,HANDLE,GLOB,GLOB2,ROOT,ZERO=range(0x100000,0x10f000,0x1000)
 put(HOLDER,bytes(0x10000));put(0x200000,bytes(0x10000));put(0x300000,bytes(256))
 for a,n in RANGES:put(a,data(a,n))
 for ptr,gen in [(CTX,7),(USE,8),(ACT,9),(CTRL,10),(HOLDER,11),(SC,12),(SOURCE,13),(SOURCECTRL,14)]:w(ptr+8,100);w(ptr+0xc,gen)
 q(CTX+0x48,USE);w(CTX+0x50,8);q(CTX+0xb0,ROW);q(HANDLE,CTX);w(HANDLE+8,7)
 q(USE+0x118,ACT);w(USE+0x120,9);q(USE+0x130,SOURCE);w(USE+0x138,13)
 q(ACT+0x158,CTRL);w(ACT+0x160,10);q(ACT+0x170,SC);w(ACT+0x178,12)
 q(SOURCE+0x158,SOURCECTRL);w(SOURCE+0x160,14);q(CTRL+0x28,LIST);w(CTRL+0x44,7);q(LIST+0x90,HOLDER);w(LIST+0x98,11)
 if sourceRow is not None:put(ROW,sourceRow)
 else:put(ROW+0x74,bytes([effectType,subType,controlType]));w(ROW+0x410,ignoreMask);w(ROW+0xa0,1000)
 w(HOLDER+0x8c,kind3Count)
 q(0x49afff0,GLOB);q(GLOB,GLOB2);q(GLOB2,ROOT);q(ROOT+0x3e8,0x10f000);q(0x49b0050,ZERO);q(ZERO,ZERO+0x100)
 slots={0x4add0f0:0x2e8ec7c,0x4bedfe8:0x43077d4,0x4bedff8:0x43078a0,0x4a464e8:0x2281154,0x4b2b050:0x3597f9c,0x4add110:0x2e8ed2c,0x4a58680:0x2399cf0}
 for a,v in slots.items():q(a,v)
 endpoints={}
 for i,(slot,name)in enumerate([(0x4a4e9c0,'debug'),(0x4a4e9c8,'debug'),(0x4b2a790,'casterExemption'),(0x4b38040,'duration'),(0x4b5ba70,'immuneNotification'),(0x4add1d0,'otherPolicy'),(0x4b35ef8,'admissionRejectedNotification')]):
  dest=0x300000+i*16;put(dest,bytes.fromhex('c0035fd6'));q(slot,dest);endpoints[dest]=name
 if invalid=='contextGeneration':w(CTX+0xc,17)
 elif invalid=='useGeneration':w(CTX+0x50,18)
 elif invalid=='rowNull':q(CTX+0xb0,0)
 elif invalid=='holderGeneration':w(LIST+0x98,21)
 elif invalid=='holderMissing':q(LIST+0x90,0)
 elif invalid=='sourceGeneration':w(USE+0x138,23)
 calls=[];continuation=False
 def hook(c,a,n,_):
  nonlocal continuation
  name=endpoints.get(a)
  if name=='casterExemption':calls.append(dict(kind=name,key=c.reg_read(UC_ARM64_REG_W1),result=casterExempt));c.reg_write(UC_ARM64_REG_W0,int(casterExempt))
  elif name=='duration':c.reg_write(UC_ARM64_REG_W0,1000)
  elif name=='immuneNotification':calls.append(dict(kind=name,controlType=struct.unpack('<I',c.mem_read(c.reg_read(UC_ARM64_REG_X2)+0x30,4))[0]));c.reg_write(UC_ARM64_REG_W0,0)
  elif name=='admissionRejectedNotification':calls.append(dict(kind=name,effectType=c.reg_read(UC_ARM64_REG_W1)))
  elif name:c.reg_write(UC_ARM64_REG_W0,0)
  if a==0x36ab734:continuation=True;c.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 def run(pc,x0,x1):
  u.reg_write(UC_ARM64_REG_X0,x0);u.reg_write(UC_ARM64_REG_X1,x1);u.reg_write(UC_ARM64_REG_SP,0x20f000);u.reg_write(UC_ARM64_REG_LR,0x400000);u.emu_start(pc,0x400000,count=10000)
 # Isolate context and holder validity using the actual controller predicate first.
 run(0x3597f9c,CTRL,HANDLE);immune=bool(u.reg_read(UC_ARM64_REG_W0));predicateCalls=list(calls);calls.clear()
 # Invalid input contexts are not offered to the outer caller, which assumes their validity.
 if invalid in ['contextGeneration','useGeneration','rowNull']:admission=None
 else:
  q(0x10f000,USE);run(0x36ab640,CTX,0x10f000)
  admission=dict(rejectedHere=not continuation and u.reg_read(UC_ARM64_REG_W0)==0,reachedLaterChecks=continuation,calls=list(calls))
 return dict(input=dict(effectType=effectType,controlType=controlType,subType=subType,ignoreMask=ignoreMask,kind3Count=kind3Count,casterExempt=casterExempt,invalid=invalid),immune=immune,predicateCalls=predicateCalls,admission=admission)
