"""Original UI combo consumer/smoothing fixtures; no process access."""
import sys,struct
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/basic-input-route')
from core_il2cpp import data
def machine():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for pg in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if pg not in pages:u.mem_map(pg,4096);pages.add(pg)
  u.mem_write(a,b)
 def q(a,v):put(a,struct.pack('<Q',v))
 def w(a,v):put(a,struct.pack('<I',v&0xffffffff))
 put(0x100000,bytes(0x10000));put(0x200000,bytes(0x10000));put(0x300000,bytes(256))
 u.reg_write(UC_ARM64_REG_SP,0x20f000);u.reg_write(UC_ARM64_REG_LR,0x400000)
 return u,put,q,w
def update_fixture(slot=3,left=3300,total=3300,offset=0,found=True,unityNull=False,enabled=False):
 u,put,q,w=machine();put(0x62ead84,data(0x62ead84,0x138));put(0xf721a84,b'\1');q(0xed59e20,0x105000);w(0x1050e0,1)
 w(0x1001ec,offset);q(0x101018,0x102000)
 pairs=[(0xe9f6ae0,'getButton'),(0xec335b0,'unityNull'),(0xe9f71d8,'dealTimer'),(0xe9f6e10,'isEnabled'),(0xe9f6e00,'enable')];targets={}
 for i,(cell,name)in enumerate(pairs):
  dest=0x300000+i*16;put(dest,bytes.fromhex('c0035fd6'));q(cell,dest);targets[dest]=name
 calls=[]
 def hook(c,a,n,_):
  name=targets.get(a)
  if name=='getButton':c.reg_write(UC_ARM64_REG_X0,0x101000 if found else 0);calls.append(dict(kind=name,slot=c.reg_read(UC_ARM64_REG_W1)))
  elif name=='unityNull':c.reg_write(UC_ARM64_REG_W0,int(unityNull))
  elif name=='dealTimer':calls.append(dict(kind=name,left=struct.unpack('<i',struct.pack('<I',c.reg_read(UC_ARM64_REG_W1)))[0],total=struct.unpack('<i',struct.pack('<I',c.reg_read(UC_ARM64_REG_W2)))[0]))
  elif name=='isEnabled':c.reg_write(UC_ARM64_REG_W0,int(enabled))
  elif name=='enable':calls.append(dict(kind=name,enabled=bool(c.reg_read(UC_ARM64_REG_W2))))
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,value in [(UC_ARM64_REG_X0,0x100000),(UC_ARM64_REG_W1,slot),(UC_ARM64_REG_W2,left),(UC_ARM64_REG_W3,total)]:u.reg_write(reg,value)
 u.emu_start(0x62ead84,0x400000,count=2000)
 return dict(input=dict(slot=slot,left=left,total=total,offset=offset,found=found,unityNull=unityNull,enabled=enabled),calls=calls)
def smooth_fixture(left,total,deltaSeconds):
 u,put,q,w=machine();put(0x62f771c,data(0x62f771c,0x90));w(0x100130,left);w(0x10012c,total);q(0x100028,0x101000)
 for cell,dest in [(0xec34338,0x300000),(0xe9c8630,0x300010)]:q(cell,dest);put(dest,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(c,a,n,_):
  if a==0x300000:c.reg_write(UC_ARM64_REG_S0,struct.unpack('<I',struct.pack('<f',deltaSeconds))[0])
  elif a==0x300010:calls.append(dict(kind='CustomFillAmount',fill=struct.unpack('<f',struct.pack('<I',c.reg_read(UC_ARM64_REG_S0)))[0],image=hex(c.reg_read(UC_ARM64_REG_X0))))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,0x100000);u.emu_start(0x62f771c,0x400000,count=1000)
 return dict(input=dict(left=left,total=total,deltaSeconds=deltaSeconds),remaining=struct.unpack('<i',u.mem_read(0x100130,4))[0],calls=calls)
def deal_fixture(left,total,timerId=-1,oldLeft=2000,oldTotal=3300):
 u,put,q,w=machine();put(0x62f7510,data(0x62f7510,0x20c));put(0xf721a88,b'\1');w(0x100134,timerId);w(0x100130,oldLeft);w(0x10012c,oldTotal)
 q(0xf201f98,0x102000);q(0xed5e7f0,0x103000);q(0xf2579c8,0x104000)
 targets={}
 for i,(cell,name)in enumerate([(0xecf9f58,'timerManager'),(0xea5d6c8,'RemoveTimer'),(0xea5d5c8,'handlerConstructor'),(0xea5d698,'AddTimer')]):
  dest=0x300000+i*16;put(dest,bytes.fromhex('c0035fd6'));q(cell,dest);targets[dest]=name
 put(0xb46f9e8,bytes.fromhex('c0035fd6'));targets[0xb46f9e8]='allocate'
 calls=[]
 def hook(c,a,n,_):
  name=targets.get(a)
  if name=='timerManager':c.reg_write(UC_ARM64_REG_X0,0x105000)
  elif name=='allocate':c.reg_write(UC_ARM64_REG_X0,0x106000)
  elif name=='RemoveTimer':calls.append(dict(kind=name,timerId=struct.unpack('<i',struct.pack('<I',c.reg_read(UC_ARM64_REG_W1)))[0]))
  elif name=='handlerConstructor':calls.append(dict(kind=name,owner=hex(c.reg_read(UC_ARM64_REG_X1)),methodInfo=hex(c.reg_read(UC_ARM64_REG_X2))))
  elif name=='AddTimer':calls.append(dict(kind=name,w1=c.reg_read(UC_ARM64_REG_W1),w2=c.reg_read(UC_ARM64_REG_W2),handler=hex(c.reg_read(UC_ARM64_REG_X3))));c.reg_write(UC_ARM64_REG_W0,9)
 u.hook_add(UC_HOOK_CODE,hook)
 for reg,value in [(UC_ARM64_REG_X0,0x100000),(UC_ARM64_REG_W1,left),(UC_ARM64_REG_W2,total)]:u.reg_write(reg,value)
 u.emu_start(0x62f7510,0x400000,count=3000)
 rd=lambda off:struct.unpack('<i',u.mem_read(0x100000+off,4))[0]
 return dict(input=dict(left=left,total=total,timerId=timerId,oldLeft=oldLeft,oldTotal=oldTotal),after=dict(left=rd(0x130),total=rd(0x12c),timerId=rd(0x134)),calls=calls)
