import sys,struct,json
from build_native_hou_yi_s2_slow import data
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
def fixture(countdown,delta,enabled=True,invalid=0,elapsed=0,operation="timer",pending=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x36b2000,0x36b3000,0x36b6000,0x36b7000,0x36b9000,0x4bc1000,0x4b38000,0x4a4e000,0x4b30000,0x4a58000,0x4b65000,0x49af000,0x10000000,0x10001000,0x10002000,0x10003000,0x10004000,0x10005000,0x10006000,0x11000000,0x8000000]:u.mem_map(p,4096)
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<i',v))
 def byte(a,v):u.mem_write(a,bytes([v]))
 for a,n in[(0x36b6e60,0x2c),(0x36b6e98,0x830),(0x36b9c78,0x30),(0x36b7bc0,0x194),(0x36b911c,0x710),(0x36b2fb8,0x128)]:u.mem_write(a,data(a,n))
 slots={};i=0
 def stub(slot,name):
  nonlocal i
  a=0x11000000+i*4;i+=1;u.mem_write(a,bytes.fromhex('c0035fd6'));q(slot,a);slots[a]=name
 for slot,name in[(0x4b381b8,'base-update'),(0x4a4e9c8,'debug'),(0x4b38610,'broadcast'),(0x4a58680,'handle-copy'),(0x4b656b0,'spawn-notification'),(0x4b656c0,'count-notification'),(0x4b652e8,'unused'),(0x4b382e8,'member-selection'),(0x4b38620,'data-prep'),(0x4b656d0,'state-notification'),(0x4b381f8,'point-spawn'),(0x4b384d0,'countdown-gate'),(0x4b38460,'total-member-count'),(0x4b384c0,'selected-member-count'),(0x4b30658,'vector-copy'),(0x4b656a0,'invalid-notification'),(0x4b385e0,'invalid-stop'),(0x4a4e9c0,'debug-input'),(0x4b38580,'last-member-hook'),(0x4b65710,'last-member-notification'),(0x4bc1d70,'minimap-notification')]:stub(slot,name)
 q(0x4b38288,0x36b2fb8);q(0x4b38600,0x36b9c78);q(0x10000000,0x10001000);q(0x10001000+0xe0,0x36b6e60);q(0x10000000+0x10,0x10002000);q(0x10002000+0x18,0x10003000);byte(0x10003000+0x29,1)
 # global root singleton
 q(0x49afff0,0x10004000);q(0x10004000,0x10005000);q(0x10005000,0x10006000);q(0x10006000+0x3e8,0x10001000)
 w(0x10000078,pending);w(0x10000008,100);w(0x10002008,100);byte(0x10000034,1);byte(0x10000258,enabled);w(0x10000240,countdown);w(0x100001e4,70000);w(0x100001f4,invalid);w(0x1000023c,elapsed)
 calls=[]
 def hook(uc,a,n,unused):
  if a in slots:
   name=slots[a];calls.append(name)
   if name=='handle-copy':uc.mem_write(uc.reg_read(UC_ARM64_REG_X0),bytes(24))
   if name=='countdown-gate':byte(0x10000258,uc.reg_read(UC_ARM64_REG_W1)&1)
   uc.reg_write(UC_ARM64_REG_X0,0)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x8000f00);u.reg_write(UC_ARM64_REG_X30,0x11000ff0);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_X1,delta);u.reg_write(UC_ARM64_REG_X2,0)
 try:u.emu_start(0x36b6e98 if operation=="timer" else 0x36b911c,0x11000ff0,count=3000)
 except Exception:
  print('FAILPC',hex(u.reg_read(UC_ARM64_REG_PC)),'LR',hex(u.reg_read(UC_ARM64_REG_X30)),calls);raise
 def r(a):return struct.unpack('<i',u.mem_read(a,4))[0]
 result={'countdown':countdown,'delta':delta,'enabled':enabled,'invalid':invalid,'elapsed':elapsed,'nextCountdown':r(0x10000240),'nextElapsed':r(0x1000023c),'nextEnabled':bool(u.mem_read(0x10000258,1)[0]),'spawnCount':r(0x10000254),'calls':calls}
 if operation!='timer':result.update(operation=operation,pendingBefore=pending,pendingAfter=r(0x10000078))
 return result
if __name__=='__main__':
 for x in[(10,9),(10,10),(10,11),(10,0),(10,9,False)]:print(json.dumps(fixture(*x)))
