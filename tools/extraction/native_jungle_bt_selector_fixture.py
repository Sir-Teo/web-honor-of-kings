"""Whole original SelectorLoop update with original two child getters; prepared execution."""
import struct
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
def selector(active,incoming,preconditions,actions):
 u,W,Q,I=machine();task,data,base=0x11000000,0x11001000,0x11002000
 W(task,bytes(4096));W(data,bytes(4096));W(base,bytes(4096));Q(task+0x60,data);I(task+0x7c,len(actions));I(task+0x80,active)
 for i in range(len(actions)):
  obj=base+i*0x100;vec=obj+0x80;Q(data+i*24,obj);Q(obj+0x60,vec);Q(vec,0x12000000+i*0x100);Q(vec+24,0x12000008+i*0x100)
 for a,n in [(0x266a328,0x1b4),(0x266a09c,8),(0x266a0a4,12)]:W(a,read(a,n))
 for cell,dest in [(0x4a79818,0x266a09c),(0x4a79828,0x266a0a4),(0x4a78b58,0x11004000),(0x4a78b78,0x11004010)]:Q(cell,dest)
 W(0x11004000,bytes.fromhex('c0035fd6'));W(0x11004010,bytes.fromhex('c0035fd6'));W(0x11005000,bytes(4096));W(0x11006000,bytes(4096));calls=[]
 def hook(c,a,n,_):
  if a==0x11004000:
   obj=c.reg_read(UC_ARM64_REG_X0);i=(obj-0x12000000)//0x100;kind='action'if(obj-0x12000000)%0x100 else'precondition';calls.append(dict(kind=kind,index=i));c.reg_write(UC_ARM64_REG_W0,(actions if kind=='action'else preconditions)[i])
  elif a==0x11004010:calls.append(dict(kind='abort',index=(c.reg_read(UC_ARM64_REG_X0)-base)//0x100))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,task),(UC_ARM64_REG_X1,0),(UC_ARM64_REG_W2,incoming),(UC_ARM64_REG_SP,0x11005ff0),(UC_ARM64_REG_LR,0x11006000)]:u.reg_write(r,v)
 u.emu_start(0x266a328,0x11006000,count=2000)
 return dict(active=active,incoming=incoming,preconditions=preconditions,actions=actions,output=dict(status=u.reg_read(UC_ARM64_REG_W0),active=struct.unpack('<i',u.mem_read(task+0x80,4))[0],calls=calls,branchStatuses=[u.mem_read(base+i*0x100+0x40,1)[0]for i in range(len(actions))]))
