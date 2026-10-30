"""Original state setter→Monster168→computed transition dispatch; no target calls."""
import struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def fixture(old,new):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x358a000,0x358c000,0x35a0000,0x4a4e000,0x4b2a000,0x4b2b000,0x10000000,0x10001000,0x10002000,0x10003000,0x11000000,0x8000000]:u.mem_map(p,4096)
 for a,n in [(0x358aa04,0x2c0),(0x35a0088,0xc0),(0x358c898,0x288)]:u.mem_write(a,data(a,n))
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<I',v))
 q(0x10000000,0x10001000);q(0x10000010,0x10002000);w(0x10002058,1);q(0x10002170,0x10003000);w(0x10000050,old);q(0x10001168,0x35a0088);q(0x4b2a5f0,0x358c898)
 slots={};calls=[]
 for i,(slot,name)in enumerate([(0x4a4ea50,'profile'),(0x4b2b150,'prepared-state-hook'),(0x100012f0,'new-state1-slot2f0'),(0x100012f8,'old1-new0-slot2f8'),(0x10001300,'new1c-slot300')]):
  a=0x11000000+i*4;slots[a]=name;q(slot,a);u.mem_write(a,bytes.fromhex('c0035fd6'))
 def hook(uc,a,n,d):
  if a==0x358c91c:uc.emu_stop();return
  if a in slots:
   name=slots[a]
   if name.startswith(('new','old')):calls.append(dict(kind=name,receiver=hex(uc.reg_read(UC_ARM64_REG_X0)),state50=struct.unpack('<I',uc.mem_read(0x10000050,4))[0]))
   if name=='prepared-state-hook':uc.reg_write(UC_ARM64_REG_X0,0)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x8000f00);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_W1,new);u.reg_write(UC_ARM64_REG_X30,0x11000ff0)
 try:u.emu_start(0x358aa04,0x11000ff0,count=1500)
 except Exception:
  print('failed',old,new,hex(u.reg_read(UC_ARM64_REG_PC)),hex(u.reg_read(UC_ARM64_REG_X30)));raise
 after=struct.unpack('<I',u.mem_read(0x10000050,4))[0]
 expected=[]
 if old!=24 and old!=new:
  if new==1:expected=['new-state1-slot2f0']
  elif new==28:expected=['new1c-slot300']
  elif old==1 and new==0:expected=['old1-new0-slot2f8']
 assert [c['kind']for c in calls]==expected
 assert after==(old if old==24 else new)
 assert all(c['receiver']=='0x10000000'and c['state50']==new for c in calls)
 return dict(oldState=old,requestedState=new,afterState50=after,calls=calls,actorType=1,preparedNonmutatingStateHook=True,stopBeforeBasePostDispatchObservers=True,controllerSlotImplementationsRecorded=True,targetCalls=0)

def fixtures():return[fixture(*v)for v in[(0,1),(2,1),(7,1),(1,1),(24,1),(28,1),(1,0),(0,28),(0,5)]]
if __name__=='__main__':
 import json
 print(json.dumps(fixtures(),indent=2))
