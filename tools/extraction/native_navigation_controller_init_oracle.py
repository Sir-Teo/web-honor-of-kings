#!/usr/bin/env python3
"""Actor-kind path-controller initializer branches, captured instructions in host scratch only."""
import sys,struct,collections
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read,e
from unicorn import *
from unicorn.arm64_const import *
rel={x['r_offset']:x['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for x in s.iter_relocations()};pages=collections.defaultdict(list)
for k,v in rel.items():pages[k&~4095].append((k,v))
def create_oracle():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set();B=0x100000000;u.mem_map(B,0x100000);PM=B+0x1000;ACT=B+0x3000;ENT=B+0x5000;STAT=B+0x7000;CTRL=B+0x9000;VT=B+0xa000;PVT=B+0xb000;STACK=B+0x80000;STOP=B+0xff000;mode=[None];called=[False]
 def invalid(u,access,addr,size,value,user):
  p=addr&~4095
  if not 0x100000<=p<0x5000000:return False
  if p not in mapped:
   u.mem_map(p,4096);mapped.add(p);u.mem_write(p,read(p,4096))
   for k,v in pages[p]:u.mem_write(k,struct.pack('<Q',v))
  return True
 u.hook_add(UC_HOOK_MEM_UNMAPPED,invalid)
 def putq(a,v):u.mem_write(a,struct.pack('<Q',v))
 def putw(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def hook(u,addr,size,user):
  if addr==0x232dbd8:u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR));return
  if (mode[0]=='gate'and addr==0x3803978)or(mode[0]=='init'and addr==0x3803aa8):
   called[0]=True;u.reg_write(UC_ARM64_REG_PC,STOP);u.emu_stop()
 u.hook_add(UC_HOOK_CODE,hook)
 def execute(entry):
  called[0]=False;u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP);u.emu_start(entry,STOP,count=10000);assert u.reg_read(UC_ARM64_REG_PC)==STOP
 def setup(actorType,subtype=1):
  for p,n in [(PM,0x1000),(ACT,0x1000),(ENT,0x1000),(STAT,0x1000),(CTRL,0x1000)]:u.mem_write(p,bytes(n))
  putq(PM,PVT);putq(PVT+0xa8,0x3803b14);putq(PM+0x10,ACT);putw(PM+0x18,14);putw(ACT+0xc,14);putw(ACT+0x58,actorType);putq(ACT+0xc8,STAT);u.mem_write(STAT+0x172,bytes([subtype]));putq(ACT+0x2f0,ENT);putw(ACT+0x2f8,14);putw(ENT+0xc,14);putq(PM+0x90,CTRL);putw(PM+0x98,14);putq(CTRL,VT);putq(VT+0x70,0x3808980);putq(CTRL+0x30,ENT);putw(CTRL+0x38,14)
 def gate(actorType,validOwner=True,entityF4=True):
  setup(actorType);mode[0]='gate'
  if not validOwner:putw(PM+0x18,15)
  u.mem_write(ENT+0xf4,bytes([int(entityF4)]));u.reg_write(UC_ARM64_REG_X0,PM);execute(0x3802b84);return {'pathCreatorCalled':called[0]}
 def initializer(actorType,subtype=1):
  setup(actorType,subtype);mode[0]='init';u.mem_write(CTRL+0x65,bytes([0x55]));u.mem_write(ENT+0xe3,bytes([0x66]));u.reg_write(UC_ARM64_REG_X19,PM);execute(0x3803a54);return {'controller65':bytes(u.mem_read(CTRL+0x65,1))[0],'entityE3':bytes(u.mem_read(ENT+0xe3,1))[0],'completedThroughActualSetter':called[0]}
 return gate,initializer
