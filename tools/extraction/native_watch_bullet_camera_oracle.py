#!/usr/bin/env python3
"""IL camera admission wrapper and valid-bullet leaf, captured ARM64 in host memory."""
from pathlib import Path
import struct,collections
from elftools.elf.elffile import ELFFile
from unicorn import *
from unicorn.arm64_const import *
P=Path('/Users/teodev/Developer/hok-reference/recovered/libil2cpp-valid.so')
with P.open('rb')as f:
 e=ELFFile(f);segments=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD'];rels={x['r_offset']:x['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for x in s.iter_relocations()}
pages=collections.defaultdict(list)
for k,v in rels.items():pages[k&~4095].append((k,v))
def data(a,n):
 s=next(s for s in segments if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz'])
 with P.open('rb')as f:f.seek(s['p_offset']+a-s['p_vaddr']);return f.read(n)
def create_oracle():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set();events=[];inputState={};boundary=[]
 def load(pg):
  if pg in mapped:return
  assert 0x100000<=pg<0xf900000,hex(pg);u.mem_map(pg,4096);mapped.add(pg)
  try:b=data(pg,4096)
  except Exception:b=bytes(4096)
  u.mem_write(pg,b)
  for k,v in pages[pg]:u.mem_write(k,struct.pack('<Q',v))
 def invalid(u,access,addr,size,value,user):
  try:load(addr&~4095);return True
  except Exception:return False
 u.hook_add(UC_HOOK_MEM_UNMAPPED,invalid);B=0x100000000;u.mem_map(B,0x1000000);STACK=B+0xf00000;STOP=B+0xff0000;THIS=B+0x10000;PACKET=B+0x20000;CLASS=B+0x30000;STAT=B+0x40000;BATTLE=B+0x50000;FORM=B+0x60000;VIEW=B+0x70000;CAM=B+0x80000;GO=B+0x90000;TRANS=B+0xa0000;MAP=B+0xb0000;LIST=B+0xc0000
 q=lambda a:struct.unpack('<Q',bytes(u.mem_read(a,8)))[0]
 w=lambda a:struct.unpack('<I',bytes(u.mem_read(a,4)))[0]
 def putq(a,v):u.mem_write(a,struct.pack('<Q',v))
 def putw(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def reg(i):return u.reg_read(UC_ARM64_REG_X0+i)
 def floats():return[struct.unpack('<f',struct.pack('<I',u.reg_read(UC_ARM64_REG_S0+i)))[0]for i in range(3)]
 def ret(v=None):
  if v is not None:u.reg_write(UC_ARM64_REG_X0,v)
  u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 def hook(u,a,n,user):
  if a==0x65bf118:u.reg_write(UC_ARM64_REG_PC,STOP);u.emu_stop();return
  if a==0xe1d27a0:ret(int(inputState['alreadyTracked']));return
  if a==0xe1d2294:events.append({'kind':'map-add','owner':reg(1)&0xffffffff,'bullet':reg(2)&0xffffffff});ret();return
  if a==0xd6490b0:ret(BATTLE);return
  if a==0x61c68f0:ret(FORM);return
  if a==0x6557758:events.append({'kind':'free-watch-focus'});ret();return
  if a==0x6557d3c:events.append({'kind':'watch-focus-hero','owner':reg(1)&0xffffffff});ret();return
  if a==0xbec8894:ret(TRANS);return
  if a==0xbedba14:
   for i,v in enumerate(inputState['position']):u.reg_write(UC_ARM64_REG_S0+i,struct.unpack('<I',struct.pack('<f',v))[0])
   ret();return
  if a==0x4960e80:boundary.append({'point':floats(),'argument0':reg(0)&0xffffffff});ret(int(inputState['insideBoundary']));return
  if a==0xd03d18c:ret(VIEW);return
  if a==0x4812ef4:events.append({'kind':'absolute-lock-request','position':floats(),'arguments':[reg(i)&0xffffffff for i in [1,2,3]]});ret();return
  if a==0x43594d4:events.append({'kind':'remove-owner-after-enumeration','owner':reg(1)&0xffffffff});ret();return
 u.hook_add(UC_HOOK_CODE,hook)
 def globals():
  for a in [0xf7252bc,0xf725158]:load(a&~4095);u.mem_write(a,b'\1')
  for a in [0xf1a1848,0xf1a9d88,0xf2009f0]:load(a&~4095);putq(a,CLASS)
  putw(CLASS+0xe0,1);putq(CLASS+0xb8,STAT);putq(VIEW+0x28,CAM)
 def execute(entry,args):
  for i,v in enumerate(args):u.reg_write(UC_ARM64_REG_X0+i,v)
  u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP);u.emu_start(entry,STOP,count=10000);assert u.reg_read(UC_ARM64_REG_PC)==STOP
 def enter(f):
  inputState.clear();inputState.update(f);events.clear();boundary.clear();globals();putq(THIS+0x10,MAP if f['mapPresent']else 0);putw(STAT,f['focusOwner']);putw(PACKET,f['owner']);putw(PACKET+4,f['bullet']);execute(0x65c0a2c,[THIS,PACKET]);return{'effects':events.copy(),'focusOwner':w(STAT)}
 def valid_track(f):
  inputState.clear();inputState.update(f);events.clear();boundary.clear();globals();putw(STAT,f['focusOwner']);u.mem_write(STAT+8,struct.pack('<3f',0,10,0));u.mem_write(THIS+0x18,bytes([int(f['moving'])]))
  for idx,v in [(19,THIS),(20,LIST),(21,f['focusOwner']),(22,f['owner']|f['bullet']<<32),(23,GO),(24,0xf1e2000),(25,0xe8a5000),(26,0xecfa000),(27,0xec33000),(28,0xf1a1000)]:u.reg_write(UC_ARM64_REG_X0+idx,v)
  execute(0x65bf270,[]);return{'effects':events.copy(),'focusOwner':w(STAT),'moving':bool(bytes(u.mem_read(THIS+0x18,1))[0]),'boundaryQueries':boundary.copy()}
 enter.valid_track=valid_track
 return enter
