"""Bounded original16930 cleanup consumers, with external operations recorded."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from native_hou_yi_16930_impact_fixtures import data,rs
class Fixture:
 def __init__(self,ranges,slots):
  self.u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);self.pages=set();self.trace=[];self.stubs={};self.next=0x100100;self.ret=0x100000
  self.map(0x100000,0x10000);self.map(0x200000,0x100000);self.u.mem_write(self.ret,bytes.fromhex('c0035fd6'))
  for a,n in ranges:self.map(a,n);self.u.mem_write(a,data(a,n))
  for a in slots:self.map(a,8);self.q(a,rs[a])
  self.u.hook_add(UC_HOOK_CODE,self.hook)
 def map(self,a,n):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in self.pages:self.u.mem_map(p,4096);self.pages.add(p)
 def q(self,a,n):self.u.mem_write(a,struct.pack('<Q',n))
 def w(self,a,n):self.u.mem_write(a,struct.pack('<I',n&0xffffffff))
 def b(self,a,n):self.u.mem_write(a,bytes([n]))
 def rq(self,a):return struct.unpack('<Q',self.u.mem_read(a,8))[0]
 def rw(self,a):return struct.unpack('<I',self.u.mem_read(a,4))[0]
 def stub(self,slot,name):
  a=self.next;self.next+=16;self.u.mem_write(a,bytes.fromhex('c0035fd6'));self.map(slot,8);self.q(slot,a);self.stubs[a]=name
 def hook(self,u,a,n,unused):
  if a not in self.stubs:return
  name=self.stubs[a];x=[u.reg_read(r)for r in [UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X3,UC_ARM64_REG_X8]]
  if name=='forward':self.trace.append(['forward',x[1],self.rw(x[0]+0x108)])
  elif name=='stop':self.trace.append(['stop',x[1],x[2]])
  elif name=='append':self.trace.append(['append',self.rw(x[1]),self.rw(x[1]+4)])
  elif name=='copyhandle':self.q(x[0],x[1])
  elif name=='begin':self.q(x[4],0x208000);self.w(x[4]+8,0)
  elif name=='remove':self.q(x[4],0x208000);self.w(x[4]+8,-1);self.trace.append(['remove-queue-entry'])
  elif name=='copyiterator':self.q(x[0],self.rq(x[1]));self.w(x[0]+8,self.rw(x[1]+8))
  elif name=='removeactor':self.trace.append(['remove-actor-by-id',x[1]])
  elif name=='false':u.reg_write(UC_ARM64_REG_X0,0)
 def run(self,a,x0,x1=0):
  self.u.reg_write(UC_ARM64_REG_SP,0x2ffff0);self.u.reg_write(UC_ARM64_REG_X0,x0);self.u.reg_write(UC_ARM64_REG_X1,x1);self.u.reg_write(UC_ARM64_REG_LR,self.ret);
  try:self.u.emu_start(a,self.ret,count=100000)
  except UcError:
   print("FAILED",hex(self.u.reg_read(UC_ARM64_REG_PC)),self.trace);raise
def action_end(previous,requested,dependent_valid=False):
 f=Fixture([(0x2d267d0,0x1c8)],[0x4a4e9e8,0x4ad03b0,0x4ad0370]);f.stub(0x4a4e9e8,'false');f.stub(0x4ad03b0,'forward');f.stub(0x4ad0370,'stop');a=0x200000;f.w(a+0x120,12500);f.w(a+0x148,previous)
 if dependent_valid:f.q(a+0x128,0x201000);f.w(a+0x130,7);f.w(0x20100c,7)
 f.run(0x2d267d0,a,requested)
 return dict(input=dict(previous=previous,requested=requested,dependentContextValid=dependent_valid),time=f.rw(a+0x148),delta=f.rw(a+0x108),trace=f.trace)
def spawn_leave(actor_id,valid=True):
 ranges=[(0x2dfe374,0x140),(0x2e00c40,0x380),(0x3dd6ee4,0x4c),(0x3dd5274,0x6c)];slots=[0x4ab5280,0x4ad8da8,0x49afff0,0x4bb7bf0,0x4a4e9c8,0x4a4ea10,0x4bb7ae0,0x4aac380,0x4a58680,0x49b1568]
 f=Fixture(ranges,slots)
 for s in[0x4ab5280,0x4a4e9c8,0x4a4ea10]:f.stub(s,'log')
 f.stub(0x4aac380,'append');f.stub(0x4a58680,'copyhandle')
 ev=0x200000;tp=0x201000;actor=0x202000;f.q(ev+0x10,tp);f.q(ev+0x88,actor);f.w(ev+0x90,7);f.w(actor+0xc,7 if valid else 8);f.w(actor+8,2);f.w(actor+0x34,actor_id)
 f.q(0x49b1568,0x20a000);f.q(0x20a000,0x20b000);f.q(0x49afff0,0x203000);f.q(0x203000,0x204000);f.q(0x204000,0x205000);f.q(0x205000+0x388,0x206000)
 f.run(0x2dfe374,ev,0x207000)
 return dict(input=dict(actorId=actor_id,generationValid=valid,ordinaryOmittedEyeBlockRecordFalse=True),trace=f.trace,remainingHandle=f.rq(ev+0x88),remainingGeneration=f.rw(ev+0x90),actorReferenceCount=f.rw(actor+8))
def queue_drain(actor_id,counter,delta,enabled=True):
 slots=[0x4a4ea18,0x4b83a58,0x4aac370,0x4bb7d10,0x4aac390,0x4abd7c8,0x4bb7d50,0x4bfd070,0x4ad27b8]
 f=Fixture([(0x3dd3da0,0x204)],slots)
 for s in[0x4a4ea18,0x4bb7d50,0x4bfd070,0x4ad27b8]:f.stub(s,'log')
 f.stub(0x4aac370,'begin');f.stub(0x4bb7d10,'removeactor');f.stub(0x4aac390,'remove');f.stub(0x4abd7c8,'copyiterator')
 f.q(0x4b83a58,0x201000);f.q(0x201000,0x202000);f.q(0x202000+0x3b8,0x203000);f.b(0x203000+0x38a,int(enabled))
 f.q(0x208000,0x209000);f.w(0x209000+4,-1);f.w(0x209000+8,actor_id);f.w(0x209000+12,counter)
 f.run(0x3dd3da0,0x200000,delta)
 return dict(input=dict(actorId=actor_id,counter=counter,delta=delta,levelGateEnabled=enabled),counterAfter=struct.unpack('<i',f.u.mem_read(0x209000+12,4))[0],trace=f.trace)
def stoptrack_default():
 f=Fixture([(0x28ec5d0,0x84),(0x2a4039c,0xe4),(0x2d27204,0xa4)],[0x4ad03e0,0x4a4e9c8,0x4acfe50,0x4acfe90]);f.map(0x1f6be8c,4);f.u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'));f.map(0x4d6c688,24);f.u.mem_write(0x4d6c688,bytes(16)+struct.pack("<Q",0x7000000000000000))
 f.stub(0x4a4e9c8,'log');f.stub(0x4acfe50,'stop');f.stub(0x4acfe90,'disable')
 tp=0x200000;ev=0x201000;handle=0x202000;action=0x203000
 f.u.mem_write(tp,b'\xa5'*0x60);f.run(0x28ec5d0,tp);f.q(ev+0x10,tp);f.q(handle,action);f.w(action+0x1ac,24);f.run(0x2a4039c,ev,handle)
 return dict(trackId=struct.unpack('<i',f.u.mem_read(tp+0x48,4))[0],alsoStopNotStarted=f.u.mem_read(tp+0x4c,1)[0],overrideBits=f.u.mem_read(tp+0x4d,1)[0],trace=f.trace,constructorVtable=hex(f.rq(tp)),constructorPropertyBitsPointer=hex(f.rq(tp+0x40)))
def manager_post_snapshot_stop():
 f=Fixture([(0x3502c18,0x1fc)],[0x4ad0370,0x4ad0380,0x4a7e608,0x4a7e6f8,0x4a7e5f8]);f.stub(0x4ad0370,'stop');f.stub(0x4ad0380,'queue-during-update');f.stub(0x4a7e608,'clear-vector');f.stub(0x4a7e6f8,'append-handle');f.stub(0x4a7e5f8,'clear-vector')
 m=0x200000;a=0x201000;f.w(a+0xc,7);f.b(m+0x213,1);f.w(m+0x9c,1);f.q(m+0x80,0x202000);f.q(0x202008,a);f.w(0x202010,7);f.q(m+0x58,0x203000);f.q(m+0x170,0x204000)
 original=f.hook
 def hook(u,pc,n,unused):
  if pc not in f.stubs:return
  name=f.stubs[pc];x0=u.reg_read(UC_ARM64_REG_X0);x1=u.reg_read(UC_ARM64_REG_X1)
  if name=='clear-vector':f.w(x0+0x1c,0)
  elif name=='append-handle':p=f.rq(x0);f.q(p,f.rq(x1));f.w(p+8,f.rw(x1+8));f.w(x0+0x1c,1)
  elif name=='queue-during-update':f.trace.append(['action-update']);f.q(0x204000,a);f.w(0x204008,7);f.w(m+0x18c,1)
 f.u.hook_add(UC_HOOK_CODE,hook)
 # Original registered hook must not treat these new preparation names itself.
 f.run(0x3502c18,m,66)
 return dict(trace=f.trace,remainingStopQueueCount=f.rw(m+0x18c))
