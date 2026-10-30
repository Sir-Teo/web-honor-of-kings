"""Original placement initialization and generic null/non-null initialization dispatch."""
import struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def placement():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x3a71000,0x1f6b000,0x4a03000,0x4546000,0x10000000,0x11000000,0x8000000]:u.mem_map(p,4096)
 for a,n in [(0x3a71498,0x14),(0x1f6bea0,0x4c)]:u.mem_write(a,data(a,n))
 u.mem_write(0x10000000,bytes([0xa5])*0x2a8);u.mem_write(0x4a03050,struct.pack('<Q',0x11000000));u.mem_write(0x11000000,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(uc,a,n,d):
  if a==0x4546930:
   dst=uc.reg_read(UC_ARM64_REG_X0);value=uc.reg_read(UC_ARM64_REG_W1);size=uc.reg_read(UC_ARM64_REG_X2);assert value==0 and size==0x2a8
   uc.mem_write(dst,bytes(size));calls.append(dict(kind='memset',size=size));uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
  elif a==0x11000000:
   b=bytes(uc.mem_read(uc.reg_read(UC_ARM64_REG_X0),0x2a8));assert b==bytes(0x2a8);calls.append(dict(kind='constructor-entry-recorder',pending78=struct.unpack_from('<i',b,0x78)[0],allSize2A8Zero=True))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x8000f00);u.reg_write(UC_ARM64_REG_X1,0x10000000);u.reg_write(UC_ARM64_REG_X30,0x11000ff0)
 u.emu_start(0x3a71498,0x11000ff0,count=200)
 assert[c['kind']for c in calls]==['memset','constructor-entry-recorder']
 return dict(originalEntry='0x3a71498',originalWrapper='0x1f6bea0',initialByte=165,calls=calls,constructorExecuted=False,targetCalls=0)

def init_dispatch(nonnull):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x451b000,0x10000000,0x10001000,0x11000000,0x8000000]:u.mem_map(p,4096)
 u.mem_write(0x451b514,data(0x451b514,0x58));u.mem_write(0x10000000,struct.pack('<Q',0x10001000));slots={};calls=[]
 for i,(off,name)in enumerate([(0x28,'reset28'),(0x30,'nonnull30'),(0x48,'after48')]):
  a=0x11000000+i*4;slots[a]=name;u.mem_write(0x10001000+off,struct.pack('<Q',a));u.mem_write(a,bytes.fromhex('c0035fd6'))
 def hook(uc,a,n,d):
  if a in slots:calls.append(slots[a])
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x8000f00);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_X1,0x10000200 if nonnull else 0);u.reg_write(UC_ARM64_REG_X30,0x11000ff0)
 u.emu_start(0x451b514,0x11000ff0,count=100)
 assert calls==(['nonnull30','after48']if nonnull else['reset28','after48'])
 return dict(nonnullInitializationInput=nonnull,calls=calls,originalEntry='0x451b514',virtualEndpointsPrepared=True,targetCalls=0)

def fixtures():return[placement(),init_dispatch(False),init_dispatch(True)]
if __name__=='__main__':
 import json
 print(json.dumps(fixtures(),indent=2))
