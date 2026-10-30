"""Whole Event70/A0/pre-start request; original reset/copy, typed pool endpoint."""
import struct
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
RANGES=[(0x2f37960,0x254),(0x2f90570,0x2c0),(0x2f9084c,0x18),(0x2f46cd8,0xdc),(0x2f462ec,0x14),(0x2d2a980,0xc0),(0x2f8edb4,0x4d4),(0x2d29498,0x3f8),(0x2d2b208,0x84)]
def fixture(event_valid=True,actor_valid=True,execution_valid=True,program_nonzero=True,exposing=False,manager_prefix=False):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n=4096):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in RANGES:M(a,n);u.mem_write(a,data(a,n))
 M(0x100000,0x10000);M(0x200000,0x20000);M(0x300000,0x10000)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));I=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 X=lambda a:struct.unpack('<Q',u.mem_read(a,8))[0]
 ret=0x100000;noop=0x100010;factory=0x100020;clear=0x100030;start=0x100040;append=0x100050;manager=0x100060
 for a in [noop,factory,clear,start,append,manager]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 def cell(a,v):M(a);Q(a,v)
 for a,v in [(0x4a4e9c8,noop),(0x4bfc508,noop),(0x4aac118,noop),(0x4ab9830,noop),(0x4ac5318,noop),(0x4ac7640,clear),(0x4b6c710,factory),(0x4ae8a40,0x2f9084c),(0x4ae4e30,0x2f462ec),(0x4ad0658,0x2d2a980),(0x4ae89b8,0x2f8edb4),(0x4ad05e8,0x2d29498 if manager_prefix else start),(0x4abab08,append),(0x4b24040,manager),(0x4aac108,noop),(0x4ab9820,noop),(0x4ac5308,noop),(0x4ae3de8,noop)]:cell(a,v)
 # Source-bound zero vector/quaternion defaults affect only transport fields here.
 for a,v in [(0x49b0038,0x210000),(0x49b0068,0x210010)]:cell(a,v)
 Q(0x210000,0x211000);Q(0x210010,0x211010)
 event=0x200000;ctx=0x201000;suc=0x202000;actor=0x203000;execution=0x204000;row=0x205000;vt=0x206000
 def handle(a,p,g):Q(a,p);W(a+8,g);Q(a+16,0x7000000000000000)
 for p,g in [(suc,40),(actor,7),(execution,9),(ctx,10)]:W(p+8,100);W(p+12,g)
 Q(ctx,vt);Q(vt+0xa0,0x2f46cd8);Q(ctx+0xa8,row);u.mem_write(row+0xa5,bytes([exposing]));W(ctx+0x88,1)
 Q(ctx+0x18,0x1402d00ee4c03c1 if program_nonzero else 0);handle(ctx+0x48,execution,9 if execution_valid else 8)
 handle(event+0x58,actor,7 if actor_valid else 6);handle(event+0x88,ctx,10 if event_valid else 11)
 W(execution+0x110,1);u.mem_write(execution+0x1eb,b'\1');W(execution+0x220,3);W(execution+0x224,4)
 # Nonzero seeds prove selected original reset, rather than fresh calloc, owns fields.
 W(suc+0x5c,6);u.mem_write(suc+0xed,b'\0');W(suc+0x16c,5)
 Q(vt+0xe8,0x2d2b208);handle(actor+0x2b0,0x207000,22)
 cell(0x49b00b0,0x210020);Q(0x210020,0x211000)
 cell(0x49afff0,0x210030);Q(0x210030,0x210040);Q(0x210040,0x212000);Q(0x212460,0x213000)
 M(0x10f99ce);u.mem_write(0x10f99ce,bytes.fromhex('00002b2f560a0a'))
 calls=[];manager_calls=[];actor_list=[]
 def hook(c,a,n,_):
  if a==clear:W(c.reg_read(UC_ARM64_REG_X0)+0x1c,0)
  elif a==factory:handle(c.reg_read(UC_ARM64_REG_X8),suc,40)
  elif a==append:
   actor_list.append(bytes(u.mem_read(c.reg_read(UC_ARM64_REG_X1),24)).hex())
  elif a==manager:
   manager_calls.append(dict(createArg2=c.reg_read(UC_ARM64_REG_W2),createArg3=c.reg_read(UC_ARM64_REG_W3),allowCreateArg5=c.reg_read(UC_ARM64_REG_W5),unityActorHandles=list(actor_list)))
   c.emu_stop()
  if a==(0x2d29498 if manager_prefix else start):
   calls.append(dict(slotC8=I(execution+0xc8),type110=I(execution+0x110),owner118=X(execution+0x118),target130=X(execution+0x130),exposing1E9=u.mem_read(execution+0x1e9,1)[0],allowCreate1EB=u.mem_read(execution+0x1eb,1)[0],customActorMapCount16C=I(suc+0x16c)))
 u.hook_add(UC_HOOK_CODE,hook)
 def run(pc,x0):
  for r,v in [(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
  u.emu_start(pc,ret,count=15000)
 run(0x2f90570,suc);reset=dict(type5C=I(suc+0x5c),allowCreateED=u.mem_read(suc+0xed,1)[0],customActorMapCount16C=I(suc+0x16c))
 run(0x2f37960,event)
 return dict(eventContextValid=event_valid,actorValid=actor_valid,executionValid=execution_valid,programNonzero=program_nonzero,rowA5=int(exposing),reset=reset,startRequests=calls,resultExecutionType110=I(execution+0x110),managerPrefix=manager_prefix,managerRequests=manager_calls,actionInstalled=False)
if __name__=='__main__':
 import json
 print(json.dumps([fixture(),fixture(exposing=True),fixture(event_valid=False),fixture(actor_valid=False),fixture(execution_valid=False),fixture(program_nonzero=False),fixture(manager_prefix=True)],indent=2))
