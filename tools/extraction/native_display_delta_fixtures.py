"""Original display-delta producer3e9426c; explicit timestamp/scale/flag inputs."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def display_delta(previous,now,scale,override,fallback,step,threshold):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v));D=lambda a,v:put(a,struct.pack('<d',v));F=lambda a,v:put(a,struct.pack('<f',v))
 put(0x3e9426c,data(0x3e9426c,0xe0));RET=0x100000;TIME=RET+16;put(RET,bytes.fromhex('c0035fd6'));put(TIME,bytes.fromhex('c0035fd6'));Q(0x4bdef68,TIME)
 W(0x4d5e5c8,fallback);D(0x10f3e78,threshold);Q(0x49b17e0,0x200100);Q(0x200100,0x200200);put(0x200200,bytes([int(override)]));F(0x4dc1c90,scale);D(0x4dc1ca0,-12345.0)
 Q(0x49afff0,0x201000);Q(0x201000,0x202000);Q(0x202000,0x203000);Q(0x203000+0x3a0,0x204000);W(0x204058,step);D(0x205000,previous);put(0x30e000,bytes(8192));calls=[]
 def hook(c,a,n,d):
  if a==TIME:c.reg_write(UC_ARM64_REG_D0,struct.unpack('<Q',struct.pack('<d',now))[0]);calls.append('prepared-timestamp')
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,0x205000),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
 try:u.emu_start(0x3e9426c,RET,count=200)
 except UcError as e:raise RuntimeError(hex(u.reg_read(UC_ARM64_REG_PC)))from e
 return dict(input=dict(previous=previous,now=now,scale=struct.unpack('<f',struct.pack('<f',scale))[0],override=override,fallback=fallback,step=step,threshold=threshold),delta=u.reg_read(UC_ARM64_REG_W0),previousAfter=struct.unpack('<d',u.mem_read(0x205000,8))[0],rawElapsedAfter=struct.unpack('<d',u.mem_read(0x4dc1ca0,8))[0],timestampCalls=len(calls))

def timestamp(seconds,microseconds,baseMs):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x4110000,4096),(0x4546000,4096),(0x4bde000,4096),(0x4c01000,4096),(0x100000,4096),(0x300000,0x10000)]:u.mem_map(a,n)
 u.mem_write(0x4110358,data(0x4110358,0x44));u.mem_write(0x4110450,data(0x4110450,0x38));u.mem_write(0x4bdef38,struct.pack('<Q',0x4110358));u.mem_write(0x4c01780,struct.pack('<d',baseMs));u.mem_write(0x4546850,bytes.fromhex('c0035fd6'));u.mem_write(0x100000,bytes.fromhex('c0035fd6'));calls=[]
 def hook(c,a,n,d):
  if a==0x4546850:
   p=c.reg_read(UC_ARM64_REG_X0);c.mem_write(p,struct.pack('<qq',seconds,microseconds));c.reg_write(UC_ARM64_REG_W0,0);calls.append('prepared-gettimeofday')
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x4110450,0x100000,count=100)
 b=u.reg_read(UC_ARM64_REG_D0)
 return dict(seconds=seconds,microseconds=microseconds,baseMs=baseMs,timestampMs=struct.unpack('<d',struct.pack('<Q',b))[0],timestampBits=hex(b),gettimeofdayCalls=len(calls))
