"""Original passive interval/tick and per-actor worker with prepared maps/award endpoints."""
import struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data
RET=bytes.fromhex('c0035fd6')
def base():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x260c000,4096),(0x2fd0000,4096),(0x4a4e000,4096),(0x4a73000,4096),(0x4acc000,4096),(0x4aeb000,4096),(0x49af000,4096),(0x4b83000,4096),(0x10000000,0x20000),(0x11000000,4096)]:u.mem_map(a,n)
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 for a,n in[(0x260cc54,0xc8),(0x260cd1c,0x14c),(0x260c9b8,0x290),(0x2fd08ec,16)]:u.mem_write(a,data(a,n))
 for a in range(0x11000000,0x11000020,4):u.mem_write(a,RET)
 q(0x4a4e9c8,0x11000008)
 for a,v in[(0x4b83a58,0x10007200),(0x49afff0,0x10007100),(0x10007100,0x10007200),(0x10007200,0x10008000),(0x100083b8,0x10009000),(0x100083a0,0x1000a000)]:q(a,v)
 return u,q,w

def clock(rows,last,elapsed,now,dt=0,paused=False,enabled=True):
 u,q,w=base();c=0x10000000;entry=0x10003000;pointers=0x10005000;raws=0x10006000
 q(c,0x10001000);q(0x10001068,0x11000004);q(c+0x80,entry);q(c+0x58,last);w(c+0x50,1);w(c+0xf0,0);u.mem_write(c+0xf8,bytes([paused]));w(entry+8,elapsed);q(entry+0x10,pointers);w(entry+0x2c,len(rows))
 for i,r in enumerate(rows):q(pointers+8*i,raws+76*i);u.mem_write(raws+76*i,bytes.fromhex(r['rawHex']))
 q(0x4a73a08,0x11000000);q(0x4a73ce8,0x260cd1c);u.mem_write(0x1000938a,bytes([enabled]));w(0x1000a080,now);calls=[]
 def hook(uc,a,n,d):
  if a==0x11000000:w(uc.reg_read(UC_ARM64_REG_X3),0);uc.reg_write(UC_ARM64_REG_W0,1)
  elif a==0x11000004:calls.append((uc.reg_read(UC_ARM64_REG_X1)-raws)//76)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,c),(UC_ARM64_REG_W1,dt),(UC_ARM64_REG_SP,0x1001ff00),(UC_ARM64_REG_LR,0x11000ff0)]:u.reg_write(r,v)
 u.emu_start(0x260cc54,0x11000ff0,count=10000)
 read=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
 return dict(lastLogicalMs=last,elapsedMs=elapsed,logicalMs=now,incomingDeltaMs=dt,dynamicPausedF8=paused,battleLogic38aEnabled=enabled,nextLastLogicalMs=read(c+0x58),nextElapsedMs=read(entry+8),relativeClockF0=read(c+0xf0),workerRowIndices=calls,originalTickAndInterval=True,mapLookupPrepared=True,workerEndpointRecorded=True)

def actor(rawXp,goldByte,scale=1000,disabled=False,valid=True):
 u,q,w=base();c=0x10000000;row=0x10006000;actorManager=0x1000b000;handle=0x1000c000;actor=0x1000d000;wrapper=0x1000e000
 q(0x10008388,actorManager);q(actorManager+0x78,handle);w(actorManager+0x94,1);q(handle,actor);w(handle+8,7);w(actor+0xc,7 if valid else 8);w(actor+0x5c,169);q(actor+0x188,wrapper);q(wrapper,0x1000f000);q(0x1000f0e8,0x1100000c);u.mem_write(wrapper+0xad,bytes([disabled]));w(row+0x28,rawXp);u.mem_write(row+0x3e,bytes([goldByte]));w(c+0xf4,scale);q(0x49affe0,0x10010000)
 for a,v in[(0x4a73bd8,0x11000000),(0x4accbc0,0x11000010),(0x4accbd0,0x11000010),(0x4aebc38,0x2fd08ec),(0x4aeb9f0,0x11000014)]:q(a,v)
 xp=[];gold=[]
 def hook(uc,a,n,d):
  if a==0x11000000:uc.reg_write(UC_ARM64_REG_W0,0)
  elif a==0x11000010:uc.reg_write(UC_ARM64_REG_W0,uc.reg_read(UC_ARM64_REG_W2))
  elif a==0x1100000c:xp.append(uc.reg_read(UC_ARM64_REG_W1))
  elif a==0x11000014:gold.append(dict(amount=uc.reg_read(UC_ARM64_REG_W1),reasonW4=uc.reg_read(UC_ARM64_REG_W4)))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,c),(UC_ARM64_REG_X1,row),(UC_ARM64_REG_W2,255),(UC_ARM64_REG_SP,0x1001ff00),(UC_ARM64_REG_LR,0x11000ff0)]:u.reg_write(r,v)
 u.emu_start(0x260c9b8,0x11000ff0,count=10000)
 expected=[]if rawXp==0 or disabled or not valid else[dict(amount=((scale*goldByte)&0xffffffff)//1000,reasonW4=6)];assert gold==expected,(gold,expected)
 return dict(rawSoulXp=rawXp,autoGoldByte=goldByte,scaleF4=scale,goldGrowthDisabledAD=disabled,validActor=valid,goldRequests=gold,xpRequests=xp,originalPerActorWorker=True,compensationPreparedUnmodified=True,awardEndpointsRecorded=True,payoutCommitted=False)
