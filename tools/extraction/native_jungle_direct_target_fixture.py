"""Original target-handle copy and normal Skill virtual80 getter; host only."""
import struct
from native_jungle_bt_sequence_fixture import machine
from angela_death_static import read
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
def target_fixture(kind):
 u,W,Q,I=machine();ex,suc,h,target,old,ret,reference=0x15000000,0x15001000,0x15002000,0x15003000,0x15004000,0x15005000,0x15006000
 for a in[ex,suc,h,target,old,ret,reference]:W(a,bytes(4096))
 Q(h,suc);Q(suc+0x60,target if kind!='null'else 0);Q(suc+0x68,7);Q(suc+0x70,0xabc);I(target+8,10);I(target+0xc,7 if kind=='valid'else 8)
 W(0x2f8eeb4,read(0x2f8eeb4,0x80))
 for r,v in[(UC_ARM64_REG_X20,ex),(UC_ARM64_REG_X19,h),(UC_ARM64_REG_X0,0)]:u.reg_write(r,v)
 u.emu_start(0x2f8eeb4,0x2f8ef34,count=100)
 copied=bytes(u.mem_read(ex+0x118,24));I(ex+0xc,9);Q(reference,ex);I(reference+8,9);Q(0x4ad0628,ret+16);W(ret+16,bytes.fromhex('c0035fd6'));W(0x2d2a670,read(0x2d2a670,0x44))
 def hook(c,a,n,_):
  if a==ret+16:c.reg_write(UC_ARM64_REG_X0,reference)
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,0),(UC_ARM64_REG_SP,ret+0xff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 u.emu_start(0x2d2a670,ret,count=100)
 assert u.reg_read(UC_ARM64_REG_X0)==ex+0x118
 return dict(kind=kind,sourceTargetPointerPresent=kind!='null',sourceTargetGeneration=7,copiedPointerPresent=bool(struct.unpack_from('<Q',copied)[0]),copiedGeneration=struct.unpack_from('<I',copied,8)[0],copiedTag=struct.unpack_from('<Q',copied,16)[0],virtual80ReturnsCopiedTargetHandle=True,targetValidityCheckedLater=True)
