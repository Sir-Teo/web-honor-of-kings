"""Original current-member functor invoke contract; target payloads are recorders."""
import struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def fixture(adjustor,virtual):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x3bc1000,0x10000000,0x10001000,0x10002000,0x11000000]:u.mem_map(p,4096)
 u.mem_write(0x3bc19e4,data(0x3bc19e4,28))
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 q(0x10000020,0x10001000);q(0x10000050,0x138 if virtual else 0x11000000);q(0x10000058,adjustor)
 expected=0x10001000+(adjustor>>1)
 if virtual:q(expected,0x10002000);q(0x10002138,0x11000000)
 u.mem_write(0x11000000,bytes.fromhex('c0035fd6'));calls=[]
 def hook(uc,a,n,d):
  if a==0x11000000:calls.append(dict(receiver=hex(uc.reg_read(UC_ARM64_REG_X0)),payload=hex(uc.reg_read(UC_ARM64_REG_X1))))
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_X1,0x10000300);u.reg_write(UC_ARM64_REG_X30,0x11000ff0)
 u.emu_start(0x3bc19e4,0x11000ff0,count=30)
 assert calls==[dict(receiver=hex(expected),payload='0x10000300')]
 return dict(adjustor=adjustor,virtual=virtual,expectedReceiver=hex(expected),calls=calls,originalInstructions=28,targetCalls=0)

def fixtures():return[fixture(0,False),fixture(32,False),fixture(1,True)]
if __name__=='__main__':
 import json
 print(json.dumps(fixtures(),indent=2))
