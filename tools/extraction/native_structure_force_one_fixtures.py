"""Whole original ForbidTowerWarmer node literal branch→counter flag consumer."""
import struct
from native_structure_counter_fixtures import vm,read,UC_HOOK_CODE,UC_ARM64_REG_X0,UC_ARM64_REG_X20,UC_ARM64_REG_X22,UC_ARM64_REG_W8,UC_ARM64_REG_W0

def fixture(byte,validHandle,resetAfterNode=False):
 u,Q,W,B,c,root,ctx,clock,target,use,stubs=vm()
 u.mem_map(0x3378000,4096);u.mem_write(0x3378074,read(0x3378074,0xe4))
 manager=0x20016000;node=0x20017000;prop=0x20018000;Q(root+0x3b8,manager);W(root+0x3c0,11 if validHandle else 12);W(manager+0xc,11);B(manager+0x3a0,0xaa)
 Q(0x4b83a58,0x20010100)
 Q(node+0x1c,prop);W(prop+0x34,0xffffffff);B(prop+0x30,byte)
 stub=0x10000280;u.mem_write(stub,bytes.fromhex('c0035fd6'));Q(0x4b498b8,stub)
 u.reg_write(UC_ARM64_REG_X0,node);u.emu_start(0x3378074,0x10000000,count=2000)
 nodeStored=u.mem_read(manager+0x3a0,1)[0]
 if resetAfterNode:
  u.mem_map(0x3e0c000,4096);u.mem_write(0x3e0c408,read(0x3e0c408,4));u.reg_write(UC_ARM64_REG_X19,manager);u.emu_start(0x3e0c408,0x3e0c40c,count=2)
 W(c+0x654,5);u.reg_write(UC_ARM64_REG_X20,c);u.reg_write(UC_ARM64_REG_X22,0x20010100);u.reg_write(UC_ARM64_REG_W8,5)
 u.emu_start(0x3dd0674,0x3dd06a0,count=100)
 return dict(resolvedLiteralByte=byte,root3b8HandleGenerationValid=validHandle,resetAfterNode=resetAfterNode,nodeStoredByte=nodeStored,finalBattleLogic3a0=u.mem_read(manager+0x3a0,1)[0],candidateCount=5,counterOutputW8=u.reg_read(UC_ARM64_REG_W8),counterStored654=struct.unpack('<i',u.mem_read(c+0x654,4))[0])
# Import explicitly: this register belongs to the isolated source reset instruction.
from unicorn.arm64_const import UC_ARM64_REG_X19
