"""Host-only exact ARM64 reflection/linker store fixtures, with explicit synthetic state."""
import json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
path=Path('/Users/teodev/Developer/hok-reference/recovered/libunity-valid.so');raw=path.read_bytes()
with path.open('rb')as f:segments=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a and a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return raw[o:o+n]
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
BASE=0x10000000

def probe(i):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x120c000,0x2000);u.mem_write(0x120c000,data(0x120c000,0x2000));u.mem_map(BASE,0x20000)
 local=BASE;result=BASE+0x2000;info=BASE+0x4000;node=BASE+0x6000;anchor=BASE+0x7000
 def q(a,v):u.mem_write(a,struct.pack('<Q',v))
 def w(a,v):u.mem_write(a,struct.pack('<I',v))
 q(local+0xd8,result);q(local+0x158,node);q(local+0xd0,anchor);q(anchor,node);w(node+0x1c,37);w(node+0x20,11)
 w(result+0x110+i*0x18,37);q(result+0x118+i*0x18,0)
 for r,v in [(UC_ARM64_REG_X19,local),(UC_ARM64_REG_X26,result),(UC_ARM64_REG_X21,info),(UC_ARM64_REG_X27,i),(UC_ARM64_REG_X28,0x18)]:u.reg_write(r,v)
 u.emu_start(0x120ce20,0x120ce1c,count=100)
 assert struct.unpack('<I',u.mem_read(info+0x20+i*4,4))[0]==11
 assert struct.unpack('<I',u.mem_read(info+0x38+i*4,4))[0]==11
 assert struct.unpack('<Q',u.mem_read(info+0x50+i*8,8))[0]==0
 return{'builtinIndex':i,'reflectedUniformLocation':37,'driverActiveUniformIndex':11,'primaryInfoOffset':hex(0x20+i*4),'secondaryInfoOffset':hex(0x38+i*4),'auxiliaryInfoOffset':hex(0x50+i*8),'observedPrimaryInfoValue':11,'observedSecondaryInfoValue':11,'observedAuxiliaryInfoValue':0}
def link():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x120f000,0x1000);u.mem_write(0x120f000,data(0x120f000,0x1000));u.mem_map(BASE,0x20000);info=BASE;row=BASE+0x2000;scratch=BASE+0x4000
 u.mem_write(info+0x38,struct.pack('<I',11));u.mem_write(info+0x20,struct.pack('<I',11));u.mem_write(info+0x50,struct.pack('<Q',0))
 args=[]
 def hook(uc,a,n,x):
  if a==0x120fd24:
   args.append({'linkedProgram':uc.reg_read(UC_ARM64_REG_W0),'sourceProgram':uc.reg_read(UC_ARM64_REG_W1),'driverActiveUniformIndex':uc.reg_read(UC_ARM64_REG_W2),'auxiliaryOutputDeltaFromActualRow':uc.reg_read(UC_ARM64_REG_X5)-row});uc.reg_write(UC_ARM64_REG_W0,91);uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X20,info),(UC_ARM64_REG_X24,row+0x10),(UC_ARM64_REG_X19,scratch),(UC_ARM64_REG_W21,17),(UC_ARM64_REG_W23,19)]:u.reg_write(r,v)
 u.emu_start(0x120faac,0x120fae4,count=40);v=struct.unpack('<I',u.mem_read(row+0x30,4))[0];assert v==91 and args[0]['driverActiveUniformIndex']==11
 return{'actualRowToOutputArgumentBias':'0x10','installerStoreRelativeToOutputArgument':'0x20','actualRowLocationOffset':'0x30','callback':args[0],'syntheticResolvedLocation':91,'observedActualRowValue':v,'callbackPolicy':'Host hook replaces only120fd24 return with explicit synthetic91; no driver or target call.'}
if __name__=='__main__':print(json.dumps({'reflection':[probe(i)for i in range(6)],'link':link()},indent=2))
