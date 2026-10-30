"""Original ordinary IncomeRule getter and reward arithmetic. Lookup is a prepared table86 row endpoint."""
import struct
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def fixture(baseGold,baseXp,xpCoefficient,goldCoefficient,kind,missing=False,actorType=1):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in [0x26b0000,0x260c000,0x4a4e000,0x4a73000,0x4b83000,0x11000000,0x8000000]+list(range(0x10000000,0x1000a000,4096)):u.mem_map(p,4096)
 for a,n in [(0x26b08f4,0x130),(0x260c5a4,0x48),(0x260c5ec,0x88)]:u.mem_write(a,data(a,n))
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 q(0x4a73c28,0x260c5a4);q(0x4a73c38,0x260c5ec);q(0x4b83a58,0x10006000);q(0x10006000,0x10007000);q(0x100073b8,0x10008000);q(0x100080e8,0x10009000)
 q(0x10001000,0x10002000);w(0x10001008,7);w(0x1000200c,7);w(0x10002058,actorType);w(0x1000205c,321);q(0x100020c8,0x10003000)
 w(0x10003080,baseXp);w(0x10003084,baseGold);w(0x10003088,0);w(0x10003098,17);w(0x1000309c,4)
 w(0x10005028,xpCoefficient);u.mem_write(0x1000503c,struct.pack('<H',goldCoefficient))
 slots={};calls=[]
 for i,(slot,name)in enumerate([(0x4a4ea50,'profile'),(0x4a4e9c8,'invalid-kind'),(0x4a73cf8,'dynamic-lookup')]):
  a=0x11000000+i*4;q(slot,a);slots[a]=name;u.mem_write(a,bytes.fromhex('c0035fd6'))
 def hook(uc,a,n,d):
  if a in slots and slots[a]=='dynamic-lookup':
   calls.append(dict(dynamicId=uc.reg_read(UC_ARM64_REG_W1),lookupKind=uc.reg_read(UC_ARM64_REG_W2),remapActorId=uc.reg_read(UC_ARM64_REG_W3)))
   uc.reg_write(UC_ARM64_REG_X0,0 if missing else 0x10005000)
 u.hook_add(UC_HOOK_CODE,hook);u.reg_write(UC_ARM64_REG_SP,0x8000f00);u.reg_write(UC_ARM64_REG_X0,0x10000000);u.reg_write(UC_ARM64_REG_X1,0x10001000);u.reg_write(UC_ARM64_REG_W2,kind);u.reg_write(UC_ARM64_REG_X30,0x11000ff0)
 u.emu_start(0x26b08f4,0x11000ff0,count=500)
 result=ucword=u.reg_read(UC_ARM64_REG_W0);result=result-(1<<32)if result&(1<<31)else result
 expected=baseXp if kind==0 else baseGold
 if kind not in [0,1]:expected=0
 elif not missing:
  prod=(expected*(xpCoefficient if kind==0 else goldCoefficient))&0xffffffff;prod=prod-(1<<32)if prod&(1<<31)else prod
  expected=abs(prod)//10000*(-1 if prod<0 else 1)
  if kind==1:expected=max(0,expected)
 assert result==expected,(result,expected)
 if kind in[0,1]:assert calls==[dict(dynamicId=17,lookupKind=1,remapActorId=321)]
 else:assert not calls
 return dict(baseGold=baseGold,baseXp=baseXp,xpCoefficient=xpCoefficient,goldCoefficient=goldCoefficient,kind=kind,missingRow=missing,actorType=actorType,result=result,lookupCalls=calls,ordinaryGetterOriginal=True,rewardArithmeticOriginal=True,dynamicLookupPrepared=True,targetCalls=0,payoutCommitted=False)
