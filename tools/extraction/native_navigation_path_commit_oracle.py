#!/usr/bin/env python3
"""Prepared post40fbf04 controller/physical stage, original ARM64 host-only replay."""
from pathlib import Path
import sys,struct,collections
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read,e
from unicorn import *
from unicorn.arm64_const import *
rel={x['r_offset']:x['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for x in s.iter_relocations()};pages=collections.defaultdict(list)
for k,v in rel.items():pages[k&~4095].append((k,v))
def create_oracle():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set();events=[];snapshots=[];steps=[0]
 def load(pg):
  if pg in mapped:return
  assert 0x100000<=pg<0x5000000,hex(pg)
  u.mem_map(pg,4096);mapped.add(pg)
  try:b=read(pg,4096)
  except Exception:b=bytes(4096)
  u.mem_write(pg,b)
  for k,v in pages[pg]:u.mem_write(k,struct.pack('<Q',v))
 def invalid(u,access,addr,size,value,user):
  try:load(addr&~4095);return True
  except Exception as error:raise RuntimeError(f"Host unmapped {hex(addr)} PC{hex(u.reg_read(UC_ARM64_REG_PC))}: {error}")
 u.hook_add(UC_HOOK_MEM_UNMAPPED,invalid)
 B=0x100000000;u.mem_map(B,0x1000000);STACK=B+0xf00000;STOP=B+0xff0000;CTRL=B+0x10000;E=B+0x20000;T=B+0x30000;VT=B+0x40000;POS=B+0x50000;PM=B+0x60000;OUT=B+0x70000;DIR=B+0x80000;CONTAINER=B+0x90000;HANDLES=B+0xa0000;INDICES=B+0xb0000
 q=lambda a:struct.unpack('<Q',bytes(u.mem_read(a,8)))[0]
 w=lambda a:struct.unpack('<I',bytes(u.mem_read(a,4)))[0]
 sw=lambda a:struct.unpack('<i',bytes(u.mem_read(a,4)))[0]
 def putq(a,v):u.mem_write(a,struct.pack('<Q',v))
 def putw(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 def reg(i):return u.reg_read(UC_ARM64_REG_X0+i)
 def ret():u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 def point(a):return list(struct.unpack('<3i',bytes(u.mem_read(a,12))))
 def hook(u,addr,size,user):
  steps[0]+=1
  if addr==0x3809b10:u.reg_write(UC_ARM64_REG_PC,STOP);u.emu_stop();return
  if addr==0x4349b38:events.append('clear-controller-vector48')
  if addr==0x380a148:events.append('release-path-handle10');u.mem_write(CTRL+0x10,bytes(24));ret();return
  if addr==0x222c9a0:events.append('apply-transform-frame14')
  if addr==0x389aa9c:events.append('store-physical-position')
  if addr==0x389a124:
   events.append('notify-position-callback-boundary');snapshots.append({'physicalPositionRawInt3':point(POS),'entityE0':bytes(u.mem_read(E+0xe0,1))[0],'transformB0':sw(T+0xb0),'controller66':bool(bytes(u.mem_read(CTRL+0x66,1))[0]),'hasXZChange':bool(reg(1)&1),'notifyFlag':bool(reg(2)&1)});ret();return
  if addr==0x382a5d8:events.append('set-player-movement-velocity9c')
  if addr==0x232e528:ret();return
 def write_hook(u,access,addr,size,value,user):
  if addr==CTRL+0x66:events.append('set-controller66')
  elif addr==CTRL+0x60:events.append('store-controller60')
  elif addr==E+0xe0:events.append('store-entity-e0')
  elif addr==T+0xb0:events.append('store-transform-b0')
 u.hook_add(UC_HOOK_CODE,hook);u.hook_add(UC_HOOK_MEM_WRITE,write_hook)
 tagged=lambda p:struct.pack('<3iBBxx',*p,0,1)
 def run(f):
  for addr,n in [(CTRL,0x120),(E,0x220),(T,0x120),(PM,0x120),(OUT,0x30),(DIR,0x20),(CONTAINER,0x60),(HANDLES,24),(INDICES,4)]:u.mem_write(addr,bytes(n))
  putq(CTRL+0x30,E);putw(CTRL+0x38,1);putw(E+12,1);putq(T,VT);putq(VT+0x138,0x389a7e4);putq(T+0x10,E);putw(T+0x18,1);putq(T+0x60,POS);u.mem_write(POS,tagged(f['oldPositionRawInt3']));putw(T+0xb0,f['oldBasisRawB0']);u.mem_write(E+0xe0,bytes([f['oldEntityE0']]));u.mem_write(DIR,tagged([0,0,0]));u.mem_write(CTRL+0x48,tagged(f['oldVector48']));u.mem_write(CTRL+0x78,tagged(f['targetRawInt3']));putw(CTRL+0x5c,f['index5c']);putw(CTRL+0x60,f['counter60']);u.mem_write(CTRL+0x66,bytes([int(f['controller66'])]));
  if f['storageKind']=='count1-index0':
   putw(E+0x28,1);putq(E+0x48,CONTAINER);putq(CONTAINER+0x10,HANDLES);putq(CONTAINER+0x30,INDICES);putw(CONTAINER+0x50,1);putq(HANDLES,T);putw(HANDLES+8,1)
  else:putq(E+0x30,T);putw(E+0x38,1)
  putw(PM+12,1);u.mem_write(PM+0x102,bytes([int(f['playerMovement102'])]));u.mem_write(PM+0x101,bytes([int(f['playerMovement101'])]));u.mem_write(PM+0xcc,bytes([f['playerMovementCC']]));
  if f['playerMovement108']:putq(E+0xc8,PM);putw(E+0xd0,1)
  r=f['response'];response=tagged(r['positionRawInt3'])+struct.pack('<iBBBBBxxx',r['basisRaw10'],r['frameByte14'],r['entityFlag15'],int(r['arrival16']),int(r['accepted17']),r['byte18']);u.mem_write(STACK+0x60,response);putw(STACK+0x14,int(f['playerMovement108']))
  for idx,val in [(19,OUT),(20,f['deltaMs']&0xffffffff),(21,CTRL),(22,CTRL+0x30),(23,DIR),(24,0x4b52000),(25,OUT+4),(26,CTRL+0x78),(27,CTRL+0x48),(29,OUT+0x14)]:u.reg_write(UC_ARM64_REG_X29 if idx==29 else UC_ARM64_REG_X0+idx,val)
  #Dynamic selector storage also occupiesE+30, but x22 is a handle toEntity, kept inCTRL+30.
  u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP);events.clear();snapshots.clear();steps[0]=0
  try:u.emu_start(0x380961c,STOP,count=200000)
  except Exception as error:raise RuntimeError(f"PC{hex(u.reg_read(UC_ARM64_REG_PC))}: {error}")
  assert u.reg_read(UC_ARM64_REG_PC)==STOP,'host instruction budget exhausted'
  return {'changed':bool(bytes(u.mem_read(OUT,1))[0]),'directionRawInt3':point(DIR),'physicalPositionRawInt3':point(POS),'velocityRawInt3':point(PM+0x9c)if 'set-player-movement-velocity9c'in events else None,'basisRawB0':sw(T+0xb0),'entityE0':bytes(u.mem_read(E+0xe0,1))[0],'controller66':bool(bytes(u.mem_read(CTRL+0x66,1))[0]),'counter60':sw(CTRL+0x60),'index5c':sw(CTRL+0x5c),'vector48RawInt3':point(CTRL+0x48),'playerMovement101':bool(bytes(u.mem_read(PM+0x101,1))[0]),'playerMovementCC':bytes(u.mem_read(PM+0xcc,1))[0],'effects':events.copy(),'notificationSnapshots':snapshots.copy(),'outerResultHex':bytes(u.mem_read(OUT,0x20)).hex(),'instructionCount':steps[0]}
 return run
