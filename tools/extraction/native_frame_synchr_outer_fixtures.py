"""Original caller fragments/export/wrapper/selector; scheduler is a recorder."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def outer(caller, alternate=False, force=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in mapped:u.mem_map(p,4096);mapped.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v));B=lambda a,v:put(a,bytes([v]))
 for a,n in [(0x3e93e3c,0x28),(0x3ff0a78,0x18),(0x39b463c,0x60),(0x3a9a31c,0x28),(0x3a99b64,0x17c)]:put(a,data(a,n))
 R=0x200000;A=0x210000;C=0x220000;F=0x230000;RET=0x100000;NO=RET+16;WALL=RET+32;DRAIN=RET+48;ALT=RET+64
 for a in [RET,NO,WALL,DRAIN,ALT]:put(a,bytes.fromhex('c0035fd6'))
 # Prepared alias chains and valid root/component/frame storage; scheduler body excluded.
 Q(0x49b03e8,0x240000);Q(0x240000,0x241000);Q(0x241000,R)
 Q(0x4b83a58,0x242000);Q(0x242000,R);Q(0x49afff0,0x243000);Q(0x243000,0x242000)
 Q(R+0x2c8,A);Q(A+0xa8,C);Q(R+0x340,0x250000);W(0x250010,0);Q(R+0x3a0,F);Q(R+0x2f8,0);W(F+0x5c,0)
 B(R+0x315,int(alternate));B(R+0x322,int(force));B(R+0x321,int(force));Q(0x49b0378,0x251000)
 if force:Q(R+0x2f8,0x252000);W(0x252030,1);B(0x252050,0)
 for slot,target in [(0x4b6bd38,0x39b463c),(0x4bab190,NO),(0x4b83bc8,0x3a9a31c),(0x4b83b18,0x3a99b64),(0x4b83b08,ALT),(0x4b27190,WALL),(0x4b271a0,DRAIN),(0x4bb2d00,NO),(0x4bd6980,NO)]:Q(slot,target)
 put(0x30e000,bytes(8192));events=[]
 def hook(c,a,n,d):
  if a==NO:c.reg_write(UC_ARM64_REG_W0,0)
  elif a in [WALL,DRAIN,ALT]:
   events.append(dict(route='wall-paced'if a==WALL else'drain-received'if a==DRAIN else'alternate-root315',arg1=c.reg_read(UC_ARM64_REG_W1),arg2=c.reg_read(UC_ARM64_REG_W2)));c.reg_write(UC_ARM64_REG_W0,1)
 u.hook_add(UC_HOOK_CODE,hook)
 start,end=(0x3e93e3c,0x3e93e64)if caller=='main-state0'else(0x3ff0a78,0x3ff0a90)
 for reg,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET),(UC_ARM64_REG_X28,0x241000),(UC_ARM64_REG_X27,0x4b6b000)]:u.reg_write(reg,v)
 u.emu_start(start,end,count=1000)
 return dict(caller=caller,alternateRoot315=alternate,forceImmediatePrepared=force,events=events)
if __name__=='__main__':
 for c in ['main-state0','worker-state2']:
  for f in [False,True]:print(outer(c,False,f))

def run_transition(running,requested,pending,now,logical,origin):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x3543000,0x2000),(0x4b27000,4096),(0x4bde000,4096),(0x4bf1000,4096),(0x200000,4096),(0x300000,0x10000),(0x100000,4096)]:u.mem_map(a,n)
 for a,n in [(0x354374c,0x50),(0x3544280,0x74),(0x3544bdc,0x30)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v));B=lambda a,v:u.mem_write(a,bytes([v]));F=0x200000;RET=0x100000;TIME=RET+16;MICRO=RET+32;NO=RET+48
 for a in [RET,TIME,MICRO,NO]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for slot,target in [(0x4b272b0,0x3544bdc),(0x4b27230,0x3544280),(0x4bdef60,TIME),(0x4b272a0,MICRO),(0x4bf1698,NO)]:Q(slot,target)
 B(F+0x48,int(running));B(F+0x4a,int(pending));W(F+0x4c,66);W(F+0x80,logical);Q(F+0x98,origin);Q(F+0x70,1);Q(F+0x78,1);events=[]
 def hook(c,a,n,d):
  if a==TIME:c.reg_write(UC_ARM64_REG_X0,now);events.append(dict(kind='timestamp',runningAtCall=bool(u.mem_read(F+0x48,1)[0])))
  elif a==MICRO:events.append(dict(kind='micro',runningAtCall=bool(u.mem_read(F+0x48,1)[0]),delta=c.reg_read(UC_ARM64_REG_W1)))
  elif a==NO:c.reg_write(UC_ARM64_REG_W0,0)
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET),(UC_ARM64_REG_X0,F),(UC_ARM64_REG_W1,int(requested))]:u.reg_write(reg,v)
 u.emu_start(0x354374c,RET,count=300)
 return dict(input=dict(running=running,requested=requested,pending=pending,now=now,logical=logical,origin=origin),events=events,runningAfter=bool(u.mem_read(F+0x48,1)[0]),pendingAfter=bool(u.mem_read(F+0x4a,1)[0]),originAfter=str(struct.unpack('<Q',u.mem_read(F+0x98,8))[0]),logicalAfter=struct.unpack('<I',u.mem_read(F+0x80,4))[0])
