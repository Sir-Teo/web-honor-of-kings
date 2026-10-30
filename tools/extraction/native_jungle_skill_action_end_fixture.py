"""Whole original Skill F8 callback, prepared no-owner-notification branch; no target calls."""
import sys,struct
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read
from unicorn import *
from unicorn.arm64_const import *
def fixture(same=True,currentValid=True,currentPresent=True,endedGeneration=7,dispatchDepth=0,memberPresent=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def W(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 def Q(a,v):W(a,struct.pack('<Q',v))
 def I(a,v):W(a,struct.pack('<I',v&0xffffffff))
 skill,act,other,arg=0x10000000,0x10001000,0x10002000,0x10003000
 for a in[skill,act,other,arg,0x10004000,0x10005000,0x10006000]:W(a,bytes(4096))
 for a in[act,other]:I(a+8,10);I(a+0xc,7)
 Q(skill+0x28,act if currentPresent else 0);I(skill+0x30,7 if currentValid else 8);Q(arg,act if same else other);I(arg+8,endedGeneration);I((act if same else other)+0x98,dispatchDepth)
 W(0x3adadcc,read(0x3adadcc,0x1c));W(0x2d2c468,read(0x2d2c468,12));Q(0x4ad07b0,0x2d2c1e0);Q(skill,0x10007000);Q(0x10007000+0xf8,0x2d2c468);Q(0x10008000+0x20,skill);W(0x10008000+0x50,struct.pack('<QQ',0xf8,1));W(0x2d2c1e0,read(0x2d2c1e0,0x268));W(0x2399cf0,read(0x2399cf0,0x48));Q(0x4a58680,0x2399cf0);W(0x49f8a40,struct.pack('<QQ',0xf8,1));calls=[]
 cells=[0x4a4e9c8,0x4bdc878,0x4bd9fc8,0x4bdc708]
 for i,c in enumerate(cells):Q(c,0x10004010+i*16);W(0x10004010+i*16,bytes.fromhex('c0035fd6'))
 def hook(c,a,n,_):
  if a==0x10004020:c.reg_write(UC_ARM64_REG_W0,0 if memberPresent else 0xffffffff);calls.append('find')
  if a==0x10004030:calls.append('remove')
  if a==0x10004040:calls.append('deferRemove')
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,0x10008000),(UC_ARM64_REG_X1,arg),(UC_ARM64_REG_SP,0x10005ff0),(UC_ARM64_REG_LR,0x10006000)]:u.reg_write(r,v)
 u.emu_start(0x3adadcc,0x10006000,count=1000)
 ptr,gen=struct.unpack('<QI',u.mem_read(skill+0x28,12));return dict(input=dict(currentPointer=hex(act if currentPresent else 0),currentGeneration=7 if currentValid else 8,currentObjectGeneration=7,endedPointer=hex(act if same else other),endedGeneration=endedGeneration,dispatchDepth=dispatchDepth,memberPresent=memberPresent),output=dict(pointer=hex(ptr),generation=gen),membershipCalls=calls)
