#!/usr/bin/env python3
"""Captured ARM64 corridor/funnel in isolated host memory, no target execution."""
from pathlib import Path
import sys,struct,collections,json
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered');from angela_death_static import read,e
from unicorn import *
from unicorn.arm64_const import *
R=Path('/Users/teodev/Developer/hok-reference/recovered/native-navigation');PREFIX='solo-primary-nodes-1028-k-b-'
rel={x['r_offset']:x['r_addend']for s in e.iter_sections()if s.name=='.rela.dyn'for x in s.iter_relocations()};byPage=collections.defaultdict(list)
for k,v in rel.items():byPage[k&~4095].append((k,v))
def create_oracle():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);mapped=set();steps=[0];calls=[];funnelFlags=[];diagnostics=[]
 def load(pg):
  if pg in mapped:return
  assert 0x100000<=pg<0x5000000,hex(pg)
  u.mem_map(pg,4096);mapped.add(pg)
  try:b=read(pg,4096)
  except Exception:b=bytes(4096)
  u.mem_write(pg,b)
  for k,v in byPage[pg]:u.mem_write(k,struct.pack('<Q',v))
 def invalid(u,access,addr,size,value,user):
  try:load(addr&~4095);return True
  except Exception:pass;return False
 u.hook_add(UC_HOOK_MEM_UNMAPPED,invalid)
 BASE=0x100000000;u.mem_map(BASE,0x1000000);STACK=BASE+0xf00000;STOP=BASE+0xff0000;REQ=BASE+0x10000;M=BASE+0x20000;N=BASE+0x40000;V=BASE+0x80000;MR=BASE+0x90000
 for addr,name in [(M,'mesh-head'),(N,'nodes'),(V,'vertices')]:u.mem_write(addr,(R/(PREFIX+name+'.bin')).read_bytes())
 q=lambda a:struct.unpack('<Q',bytes(u.mem_read(a,8)))[0]
 w=lambda a:struct.unpack('<I',bytes(u.mem_read(a,4)))[0]
 def putq(a,v):u.mem_write(a,struct.pack('<Q',v))
 def putw(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
 putq(M+0x158,N);putq(M+0x10,V);putq(MR,M);putw(MR+8,11)
 def reg(i):return u.reg_read(UC_ARM64_REG_X0+i)
 def ret(value=None):
  if value is not None:u.reg_write(UC_ARM64_REG_X0,value)
  u.reg_write(UC_ARM64_REG_PC,u.reg_read(UC_ARM64_REG_LR))
 def hook(u,addr,size,user):
  steps[0]+=1
  if addr in [0x3df3278,0x40fb730]:funnelFlags.append(bool(reg(0)&1))
  if addr==0x40fc9c4:ret(SCR);return
  if addr==0x43535d8:diagnostics.append(hex(addr));ret();return
  if addr in [0x35d92f8,0x35d934c,0x3cdf620]:putw(reg(0)+0x1c,0);ret();return
  if addr==0x35d93d8:assert reg(1)<4096;ret();return
  if addr in [0x3cdfa1c,0x35d96bc]:assert reg(1)<4096;putw(reg(0)+0x1c,reg(1));ret();return
  if addr==0x35da808:
   vec=reg(0);count=w(vec+0x1c);assert count<4096;u.mem_write(q(vec)+count*12,bytes(u.mem_read(reg(1),12)));putw(vec+0x1c,count+1);ret();return
  if addr==0x35d94a8:
   vec=reg(0);idx=reg(1);count=w(vec+0x1c);assert idx<count
   if idx+1<count:u.mem_write(q(vec)+idx*12,bytes(u.mem_read(q(vec)+(idx+1)*12,(count-idx-1)*12)))
   putw(vec+0x1c,count-1);ret();return
  if addr==0x35d91d0:
   a,b=reg(0),reg(1)
   if a!=b:
    aa=bytes(u.mem_read(a,32));bb=bytes(u.mem_read(b,32));u.mem_write(a,bb);u.mem_write(b,aa);putw(b+0x1c,0)
   ret();return
  if addr in [0x3df3a50,0x4346db4,0x4346ddc,0x3df30c8,0x3df3140]:calls.append(hex(addr))
 u.hook_add(UC_HOOK_CODE,hook)
 def execute(entry,args):
  for i,v in enumerate(args):u.reg_write(UC_ARM64_REG_X0+i,v)
  u.reg_write(UC_ARM64_REG_SP,STACK);u.reg_write(UC_ARM64_REG_LR,STOP);u.emu_start(entry,STOP,count=2000000)
  assert u.reg_read(UC_ARM64_REG_PC)==STOP,'host instruction budget exhausted'
 def vec(addr,points):
  storage=BASE+0x100000+(addr-REQ)*2048;putq(addr,storage);putw(addr+0x18,4096);putw(addr+0x1c,len(points))
  if points:u.mem_write(storage,b''.join(struct.pack('<3i',*p)for p in points))
 def result(addr):return [list(struct.unpack('<3i',bytes(u.mem_read(q(addr)+j*12,12))))for j in range(w(addr+0x1c))]
 def funnel(left,right):
  assert len(left)==len(right)
  u.mem_write(REQ,bytes(0x180));vec(REQ+0xe0,left);vec(REQ+0x100,right);vec(REQ+0x120,[]);steps[0]=0;calls.clear();execute(0x3df3a50,[REQ+0xe0,REQ+0x100,REQ+0x120])
  return {'success':bool(reg(0)&1),'outputRawInt3':result(REQ+0x120),'leftAfterRawInt3':result(REQ+0xe0),'rightAfterRawInt3':result(REQ+0x100),'instructionCount':steps[0]}
 def corridor(ids,start,end):
  assert ids and len(ids)<=512
  u.mem_write(REQ,bytes(0x180));u.mem_write(REQ+0x10,struct.pack('<3i',*start));u.mem_write(REQ+0x1c,struct.pack('<3i',*end));putq(REQ+0xa0,BASE+0xb0000);putw(REQ+0xbc,len(ids));u.mem_write(BASE+0xb0000,struct.pack('<'+'I'*len(ids),*ids))
  centers=[list(struct.unpack('<3i',bytes(u.mem_read(N+j*68+12,12))))for j in ids]
  vec(REQ+0xc0,centers);vec(REQ+0xe0,[]);vec(REQ+0x100,[]);vec(REQ+0x120,[]);steps[0]=0;calls.clear();funnelFlags.clear();execute(0x3df30c8,[REQ]);endpointPoints=result(REQ+0xc0);execute(0x3df3140,[REQ,MR])
  return {'endpointPointsRawInt3':endpointPoints,'outputRawInt3':result(REQ+0xc0),'calls':calls.copy(),'usedFunnel':funnelFlags[-1]if funnelFlags else False,'instructionCount':steps[0]}
 def chain(ids):
  assert ids and len(ids)<=512
  u.mem_write(REQ,bytes(0x180));putq(REQ+0x50,M);putw(REQ+0x58,11);putq(REQ+0xa0,BASE+0xb0000);putw(REQ+0xb8,4096);vec(REQ+0xc0,[])
  records=BASE+0xc0000;handle=BASE+0xd0000
  for j,node in enumerate(ids):putw(records+j*32,node);putq(records+j*32+8,records+(j-1)*32 if j else 0)
  putq(handle,records+(len(ids)-1)*32);steps[0]=0;execute(0x3df341c,[REQ,handle]);outIds=list(struct.unpack('<'+'I'*w(REQ+0xbc),bytes(u.mem_read(q(REQ+0xa0),4*w(REQ+0xbc)))))
  return {'corridorNodeIds':outIds,'centersRawInt3':result(REQ+0xc0),'instructionCount':steps[0]}
 SCR=BASE+0xe0000
 def alternative(ids,candidate,start,end):
  assert ids and len(ids)<=1023
  u.mem_write(REQ,bytes(0x180));u.mem_write(REQ+0x10,struct.pack('<3i',*start));u.mem_write(REQ+0x1c,struct.pack('<3i',*end));ctxRef=BASE+0xd0100;putq(ctxRef,REQ)
  records=BASE+0x300000;currentRef=BASE+0xd0200;candidateRef=BASE+0xd0300
  for j,node in enumerate(ids):putw(records+j*32,node);putq(records+j*32+8,records+(j-1)*32 if j else 0)
  if candidate in ids:candidatePtr=records+ids.index(candidate)*32
  else:candidatePtr=records+len(ids)*32;putw(candidatePtr,candidate);putq(candidatePtr+8,0)
  putq(currentRef,records+(len(ids)-1)*32);putq(candidateRef,candidatePtr)
  u.mem_write(SCR,bytes(0xa0))
  for j in range(5):
   addr=SCR+j*0x20;putq(addr,BASE+0x400000+j*0x10000);putw(addr+0x18,4096);putw(addr+0x1c,0)
  steps[0]=0;calls.clear();funnelFlags.clear();diagnostics.clear();execute(0x40fb558,[MR,ctxRef,currentRef,candidateRef]);value=reg(0)&0xffffffff
  return {'costUnsigned32':value,'scratchCorridorNodeIds':list(struct.unpack('<'+'I'*w(SCR+0x7c),bytes(u.mem_read(q(SCR+0x60),w(SCR+0x7c)*4)))),'pointsRawInt3':result(SCR+0x40),'funnelUsed':funnelFlags[-1]if funnelFlags else False,'diagnosticCount':len(diagnostics),'instructionCount':steps[0]}
 alternative.funnel=funnel;alternative.corridor=corridor
 return alternative
