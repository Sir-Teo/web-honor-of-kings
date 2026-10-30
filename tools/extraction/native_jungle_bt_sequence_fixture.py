"""Original native Sequence and selected Loop/LoopUntil kernels, prepared child results."""
import struct,sys
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered')
from angela_death_static import read
from unicorn import *
from unicorn.arm64_const import *
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def W(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 def Q(a,v):W(a,struct.pack('<Q',v))
 def I(a,v):W(a,struct.pack('<I',v&0xffffffff))
 return u,W,Q,I

def decorator(kind,incoming,child):
 u,W,Q,I=machine();task,node,vt=0x10000000,0x10001000,0x10002000
 W(task,bytes(0x100));W(node,bytes(0x100));Q(task,vt);Q(task+0x10,node);I(task+0x7c,-1);W(node+0xbc,b'\1');W(node+0xc8,b'\1'if kind=='until'else b'\0')
 for a,n in[(0x2666378,0x5c),(0x2667d60,0x4c),(0x2668754,0xe4),(0x2668844,0x34)]:W(a,read(a,n))
 Q(vt+0xd0,0x2667d60 if kind=='until'else 0x2668844);Q(0x4a791e0,0x2666378);Q(0x4a78f48,0x10003010);W(0x10003010,bytes.fromhex('c0035fd6'));W(0x10004000,bytes(4096));W(0x10005000,bytes(4096));calls=[]
 def hook(c,a,n,_):
  if a==0x10003010:calls.append('child');c.reg_write(UC_ARM64_REG_W0,child)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,task),(UC_ARM64_REG_X1,0),(UC_ARM64_REG_W2,incoming),(UC_ARM64_REG_SP,0x10004ff0),(UC_ARM64_REG_LR,0x10005000)]:u.reg_write(r,v)
 u.emu_start(0x2666378 if kind=='until'else 0x2668754,0x10005000,count=500)
 return dict(kind=kind,incoming=incoming,child=child,status=u.reg_read(UC_ARM64_REG_W0),childUpdates=len(calls),count=struct.unpack('<i',u.mem_read(task+0x7c,4))[0])

def sequence(index,incoming,children):
 u,W,Q,I=machine();node,vector,data,ip=0x10000000,0x10001000,0x10002000,0x10003000
 W(node,bytes(4096));W(vector,bytes(4096));W(data,bytes(4096));I(ip,index);Q(vector,data);I(vector+0x1c,len(children))
 for i in range(len(children)):Q(data+i*24,0x10004000+i*0x100)
 W(0x26701f4,read(0x26701f4,0xc0));W(0x266e91c,read(0x266e91c,0x30));Q(0x4a7a098,0x266e91c);Q(0x4a78b58,0x10005010);W(0x10005010,bytes.fromhex('c0035fd6'));W(0x10006000,bytes(4096));W(0x10007000,bytes(4096));calls=[]
 def hook(c,a,n,_):
  if a==0x10005010:
   i=(c.reg_read(UC_ARM64_REG_X2)-data)//24;calls.append(i);c.reg_write(UC_ARM64_REG_W0,children[i])
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,node),(UC_ARM64_REG_X1,0),(UC_ARM64_REG_W2,incoming),(UC_ARM64_REG_X3,ip),(UC_ARM64_REG_X4,vector),(UC_ARM64_REG_SP,0x10006ff0),(UC_ARM64_REG_LR,0x10007000)]:u.reg_write(r,v)
 u.emu_start(0x26701f4,0x10007000,count=1000)
 return dict(index=index,incoming=incoming,children=children,output=dict(index=struct.unpack('<I',u.mem_read(ip,4))[0],status=u.reg_read(UC_ARM64_REG_W0),invoked=calls))
