#!/usr/bin/env python3
"""Captured queue instructions in isolated Unicorn memory; storage move only is modeled."""
import sys,struct,collections
from pathlib import Path
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read,e
from unicorn import *
from unicorn.arm64_const import *
rel={r['r_offset']:r['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for r in s.iter_relocations()};pages=collections.defaultdict(list)
for k,v in rel.items():pages[k&~4095].append((k,v))
def create_oracle():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set();B=0x100000000;u.mem_map(B,0x100000);queue=B+0x1000;buf=B+0x10000;records=B+0x30000;ref=B+0x40000;stack=B+0x80000;stop=B+0xff000
 def invalid(u,access,addr,size,value,user):
  p=addr&~4095
  if not 0x100000<=p<0x5000000:return False
  if p not in mapped:
   u.mem_map(p,4096);mapped.add(p);u.mem_write(p,read(p,4096))
   for k,v in pages[p]:u.mem_write(k,struct.pack('<Q',v))
  return True
 u.hook_add(UC_HOOK_MEM_UNMAPPED,invalid)
 q=lambda a:struct.unpack('<Q',bytes(u.mem_read(a,8)))[0]
 w=lambda a:struct.unpack('<I',bytes(u.mem_read(a,4)))[0]
 def putq(a,v):u.mem_write(a,struct.pack('<Q',v))
 def putw(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def hook(u,addr,size,user):
  if addr==0x4546920:
   a=u.reg_read(UC_ARM64_REG_X0);b=u.reg_read(UC_ARM64_REG_X1);n=u.reg_read(UC_ARM64_REG_X2);u.mem_write(a,bytes(u.mem_read(b,n)));u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 u.hook_add(UC_HOOK_CODE,hook)
 def run(entry,args):
  for i,v in enumerate(args):u.reg_write(UC_ARM64_REG_X0+i,v)
  u.reg_write(UC_ARM64_REG_SP,stack);u.reg_write(UC_ARM64_REG_LR,stop);u.emu_start(entry,stop,count=200000)
  assert u.reg_read(UC_ARM64_REG_PC)==stop
  return u.reg_read(UC_ARM64_REG_X0)
 def state():
  n=w(queue+0x2c);return[{'recordIndex':(q(buf+j*16+8)-records)//32,'priority':w(buf+j*16)}for j in range(n)]
 def sequence(recordInputs,ops):
  u.mem_write(queue,bytes(0x40));putq(queue+0x10,buf);putw(queue+0x28,2048)
  for i,r in enumerate(recordInputs):putw(records+i*32+0x10,r['cost']);putw(records+i*32+0x14,r['heuristic'])
  results=[]
  for op in ops:
   if op['kind']=='push':putq(ref,records+op['recordIndex']*32);run(0x3553374,[queue,ref]);value=None
   elif op['kind']=='pop':ptr=run(0x3553334,[queue]);value=None if ptr==0 else(ptr-records)//32
   elif op['kind']=='update':
    if 'cost'in op:putw(records+op['recordIndex']*32+0x10,op['cost'])
    if 'heuristic'in op:putw(records+op['recordIndex']*32+0x14,op['heuristic'])
    value=None
   else:raise ValueError(op)
   results.append({'returnedRecordIndex':value,'entries':state(),'hasItems':bool(run(0x3553324,[queue]))})
  return results
 return sequence
