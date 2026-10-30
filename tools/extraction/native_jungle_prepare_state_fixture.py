"""Original message12 conditional numeric-state fixture; no runtime invocation."""
import sys,struct
sys.path.insert(0,str(__import__('pathlib').Path(__file__).resolve().parent))
from build_native_hou_yi_s2_slow import data,REF
from unicorn import *
from unicorn.arm64_const import *
def fixture(value,oldState=3,component=True,generation=True):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in [(0x3900f40,0x1930),(0x3905d28,0x30),(0x2dcd2d4,0x30),(0x410fa80,0x28)]:M(a,n);u.mem_write(a,data(a,n))
 for a in [0x10fa000,0x4b59000,0x4ad7000,0x4bde000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x300000]:M(a,4096)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v))
 table=(REF/'recovered/arthur-solo/current-actor-message-table-1029-dw/actor-message-jump-table10fae60.bin').read_bytes();assert len(table)==108;u.mem_write(0x10fae60,table)
 for a,v in [(0x4b594b8,0x3905d28),(0x4ad7310,0x2dcd2d4),(0x4bdedc8,0x410fa80),(0x200028,0x201000 if component else 0),(0x201028,0x202000),(0x202000,0x203000),(0x203028,0x100010)]:Q(a,v)
 W(0x200030,7);W(0x20100c,7 if generation else 8)
 u.mem_write(0x202009,bytes([oldState]));u.mem_write(0x204000,bytes([value]));u.mem_write(0x100010,bytes.fromhex('c0035fd6'));calls=[]
 def h(c,a,n,_):
  if a==0x100010:calls.append(dict(old=c.reg_read(UC_ARM64_REG_W1),new=c.reg_read(UC_ARM64_REG_W2)))
 u.hook_add(UC_HOOK_CODE,h)
 for r,v in [(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,12),(UC_ARM64_REG_X2,0x204000),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x3900f40,0x100000,count=1000)
 return dict(value=value,oldState=oldState,component=component,generationMatches=generation,newState=u.mem_read(0x202009,1)[0],callbacks=calls)
if __name__=='__main__':
 import json
 print(json.dumps([fixture(*a)for a in [(1,3),(1,2),(0,2),(0,3),(1,3,False),(1,3,True,False)]],indent=2))
