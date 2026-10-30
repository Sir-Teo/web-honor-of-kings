"""Original Slot+selected Monster prefix+readiness+gates+Time, request endpoint only."""
import struct
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
RANGES=[(0x2faab84,0x18c),(0x2fa8114,0xd0),(0x2fa942c,0x68),(0x2c4a670,0x74),(0x2c4d9f4,0x44),(0x2f455ac,0xf8),(0x2f37810,0x144),(0x2f38274,0x9c),(0x2f38384,0x40)]
def fixture(steps,timer20=0,paused88=False,enabled10=False,initialCount=0,initialElapsed=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n=4096):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in RANGES:M(a,n);u.mem_write(a,data(a,n))
 for a in [0x4a4e000,0x4ae9000,0x4ae3000,0x100000,0x200000,0x201000,0x202000,0x203000,0x204000,0x205000,0x206000,0x207000,0x208000,0x209000,0x20a000,0x20b000,0x20c000,0x300000]:M(a)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));I=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 pairs=[(0x4a4e9c8,0x100010),(0x4ae9b38,0x2fa942c),(0x4ae9ab8,0x2fa8114),(0x4ae9ac8,0x2fa8194),(0x4ae3ed8,0x2f38384),(0x4ae3e58,0x2f38274),(0x2000b0,0x201000),(0x201170,0x202000),(0x200128,0x203000),(0x203000,0x204000),(0x2040a8,0x205000),(0x204090,0x206000),(0x206000,0x207000),(0x206038,0x205000),(0x2070a0,0x2f455ac),(0x207068,0x2f37810),(0x207070,0x100030),(0x2000f8,0x208000),(0x208000,0x209000),(0x209068,0x2c4a670),(0x208018,0x200000),(0x200150,0x20a000),(0x20a000,0x20b000),(0x20b070,0x2c4d9f4),(0x2000e0,0x20c000)]
 for a,v in pairs:Q(a,v)
 for a,v in [(0x2000b8,7),(0x20100c,7),(0x201178,8),(0x20200c,8),(0x2000a8,1),(0x200144,1),(0x20500c,0),(0x204098,9),(0x20600c,9),(0x200100,10),(0x20800c,10),(0x200158,11),(0x20a00c,11),(0x2000e8,12),(0x20c00c,12),(0x2060c4,1),(0x2060a0,0x8000),(0x20a020,timer20)]:W(a,v)
 u.mem_write(0x200035,b'\1');u.mem_write(0x20a088,bytes([paused88]));u.mem_write(0x20a010,bytes([enabled10]));W(0x2060cc,initialCount);W(0x2060d0,initialElapsed)
 for a in [0x100010,0x100030]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 requests=[];eventDeltas=[]
 def hook(c,a,n,_):
  if a==0x100030:requests.append(dict(passiveId=50028,elapsedAtRequest=I(0x2060d0)))
  if a==0x2f455ac:eventDeltas.append(c.reg_read(UC_ARM64_REG_W1))
 u.hook_add(UC_HOOK_CODE,hook);samples=[]
 for step in steps:
  requests.clear();eventDeltas.clear();delta=step['delta'];W(0x2022f8,step.get('counter',0))
  for reg,v in [(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,delta),(UC_ARM64_REG_SP,0x300ff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(reg,v)
  u.emu_start(0x2faab84,0x100000,count=4000)
  samples.append(dict(**step,eventDeltas=list(eventDeltas),requests=list(requests),timer20=I(0x20a020),countCC=I(0x2060cc),elapsedD0=I(0x2060d0)))
 return dict(initialTimer20=timer20,prefixPaused88=paused88,prefixEnabled10=enabled10,initialCount=initialCount,initialElapsed=initialElapsed,samples=samples)
if __name__=='__main__':
 import json
 print(json.dumps([fixture([dict(delta=0),dict(delta=66)]),fixture([dict(delta=66,counter=1),dict(delta=16)]),fixture([dict(delta=66)],20),fixture([dict(delta=66)],20,True)],indent=2))
