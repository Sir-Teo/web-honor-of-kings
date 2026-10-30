"""Prepared original FrameSynchr loops, no target execution."""
import struct
from build_native_hou_yi_s2_slow import data
from unicorn import *
from unicorn.arm64_const import *
def schedule(case):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x3543000,0x2000),(0x4b27000,4096),(0x4bde000,4096),(0x4bbf000,4096),(0x4bf1000,4096),(0x4c01000,4096),(0x49af000,4096),(0x100000,4096),(0x200000,0x30000),(0x300000,0x10000)]:u.mem_map(a,n)
 for a,n in [(0x3543dd0,0x30c),(0x3544360,0x30),(0x3544764,0x8c),(0x3544bdc,0x90)]:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v&((1<<64)-1)));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:u.mem_write(a,bytes([v]));R=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
 C=0x200000;RET=0x100000;TIME=RET+16;NO=RET+32;FIXED=RET+48;LOGIC=RET+64;MICRO=RET+80
 for a in[RET,TIME,NO,FIXED,LOGIC,MICRO]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 for slot,v in [(0x4b272b0,0x3544bdc),(0x4bdef60,TIME),(0x4b27260,0x3544360),(0x4bbf920,NO),(0x4b272c0,0x3544c0c),(0x4b27270,FIXED),(0x4b27280,0x3544764),(0x4bf1698,NO),(0x4b27290,LOGIC),(0x4b272a0,MICRO)]:Q(slot,v)
 vals={'running':True,'inputStep':66,'step':66,'completed':0,'received':2147483647,'limit':100,'divisor':4,'speedN':1,'speedD':1,'elapsed':66,'adjust':False,'forceImmediate':False,'deferEnabled':True,'pending':False,'lastDelta':66,'battle391':False,**case}
 for off,k in[(0x54,'inputStep'),(0x58,'step'),(0x5c,'completed'),(0x60,'received'),(0xbc,'limit'),(0xc0,'divisor'),(0x4c,'lastDelta')]:W(C+off,vals[k])
 B(C+0x48,int(vals['running']));B(C+0x4a,int(vals['pending']));B(C+0xcd,int(vals['deferEnabled']));Q(C+0x70,vals['speedN']);Q(C+0x78,vals['speedD']);Q(C+0x98,100000);W(C+0x80,(vals['completed']*vals['step'])&0xffffffff)
 for o,v in [(0,2147483647),(4,30),(8,100),(12,300),(16,15),(20,8)]:W(0x4c01e80+o,v)
 Q(0x49afff0,0x210000);Q(0x210000,0x211000);Q(0x211000,0x212000);Q(0x212000+0x3b8,0x213000);B(0x213000+0x391,int(vals['battle391']));events=[]
 def hook(c,a,n,d):
  if a==TIME:c.reg_write(UC_ARM64_REG_X0,100000+vals['elapsed'])
  elif a==NO:c.reg_write(UC_ARM64_REG_W0,0)
  elif a==FIXED:
   # Command queue/controller side effects excluded. These two stores are
   # independently executed in counter_stage(), not claimed whole FixedStep.
   W(C+0x5c,R(C+0x5c)+1);W(C+0x80,R(C+0x80)+R(C+0x58));events.append({'kind':'counter','completed':R(C+0x5c)})
  elif a in[LOGIC,MICRO]:events.append({'kind':'logic'if a==LOGIC else'micro','delta':c.reg_read(UC_ARM64_REG_W1)})
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_W1,int(vals['adjust'])),(UC_ARM64_REG_W2,int(vals['forceImmediate'])),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
 start=0x3544014 if vals.get('route')=='drain-received' else 0x3543dd0
 u.emu_start(start,RET,count=100000)
 return dict(input=vals,events=events,completedAfter=R(C+0x5c),logicalAfter=R(C+0x80),pendingAfter=bool(u.mem_read(C+0x4a,1)[0]),lastDeltaAfter=R(C+0x4c),returnBit=bool(u.reg_read(UC_ARM64_REG_W0)&1))
def counter_stage(completed,logical,step):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x3544000,0x4bbf000,0x200000]:u.mem_map(a,4096)
 u.mem_write(0x35443b8,data(0x35443b8,0x20));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));R=lambda a:struct.unpack('<I',u.mem_read(a,4))[0];W(0x200058,step);W(0x20005c,completed);W(0x200080,logical);u.reg_write(UC_ARM64_REG_X20,0x200000);u.reg_write(UC_ARM64_REG_X8,0x4bbf000);u.emu_start(0x35443b8,0x35443d8,count=20);return dict(completed=completed,logical=logical,step=step,completedAfter=R(0x20005c),logicalAfter=R(0x200080))
def micro_control(step,rawInput,enabled):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a in[0x3544000,0x4b30000,0x200000,0x201000]:u.mem_map(a,4096)
 u.mem_write(0x35441c4,data(0x35441c4,0x6c));u.mem_write(0x4b30330,struct.pack('<Q',0x201000));u.mem_write(0x201000,bytes([int(enabled)]));u.mem_write(0x200058,struct.pack('<I',step));u.reg_write(UC_ARM64_REG_X0,0x200000);u.reg_write(UC_ARM64_REG_W1,rawInput);u.reg_write(UC_ARM64_REG_LR,0x3544230);u.emu_start(0x35441c4,0x3544230,count=50);return dict(step=step,rawInput=rawInput,enabled=enabled,stepAfter=struct.unpack('<I',u.mem_read(0x200058,4))[0],deferEnabled=bool(u.mem_read(0x2000cd,1)[0]),divisorAfter=struct.unpack('<I',u.mem_read(0x2000c0,4))[0])
def phases(d74,phase,delta=66):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x3544000,4096),(0x36a6000,4096),(0x100000,4096),(0x200000,0x30000),(0x300000,0x10000)]:u.mem_map(a,n)
 mapped=set()
 def Q(a,v):
  page=a&~4095
  if page<0x200000 or page>=0x230000:
   if page not in mapped and not(0x100000<=page<0x101000):u.mem_map(page,4096);mapped.add(page)
  u.mem_write(a,struct.pack('<Q',v))
 W=lambda a,v:u.mem_write(a,struct.pack('<I',v));u.mem_write(0x35447f0,data(0x35447f0,0x3ec));u.mem_write(0x36a6df4,data(0x36a6df4,8))
 ret=0x100000;noop=ret+16;world=ret+32;profile=ret+48;action=ret+64;battle=ret+80;actors=ret+96
 for a in[ret,noop,world,profile,action,battle,actors]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 C=0x200000;root=0x201000;holder=0x202000;alias=0x203000;obj=0x204000;vt=0x205000;worldhandle=0x206000;ctx=0x207000;profholder=0x208000;prof=0x209000;profvt=0x20a000;root340=0x20b000
 Q(0x49afff0,alias);Q(alias,holder);Q(holder,root);Q(root+0x400,ctx);u.mem_write(ctx+0xd74,bytes([d74]));Q(obj,vt);Q(vt+0x60,world);Q(vt+0x70,noop);Q(worldhandle,obj);Q(root+0x340,root340)
 for off in[0x2b0,0x388,0x460,0x3b8,0x4c0,0x448,0x5b0,0x598]:Q(root+off,obj)
 Q(0x49b0390,profholder);Q(profholder,prof);Q(prof,profvt)
 for off in[0x88,0x98,0xa0]:Q(profvt+off,noop)
 slots={0x4bf1698:noop,0x4b2d718:noop,0x4a78298:profile,0x4bef448:noop,0x4a4ea10:noop,0x4a4e9c8:noop,0x4a43a88:noop,0x4b3bd80:world,0x4b2cbf0:noop,0x4b37458:0x36a6df4,0x4b23fd0:action,0x4aa0558:noop,0x4bb9cf8:battle,0x4bb7a40:actors,0x4a95b08:noop,0x4aa1b10:noop,0x4b2d738:noop,0x4ae8660:noop,0x4b83b68:noop,0x4b83c18:noop}
 for a,v in slots.items():Q(a,v)
 events=[]
 def hook(c,a,n,d):
  if a==world:c.reg_write(UC_ARM64_REG_X0,worldhandle)
  elif a==profile:c.reg_write(UC_ARM64_REG_X0,prof)
  elif a==noop:c.reg_write(UC_ARM64_REG_W0,0)
  elif a in[action,battle,actors]:events.append({'kind':{action:'actions',battle:'battle',actors:'actors'}[a],'delta':c.reg_read(UC_ARM64_REG_W1)})
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_W1,delta),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
 
 try:u.emu_start(0x35447f0 if phase=='logic'else 0x35449cc,ret,count=10000)
 except Exception as e:raise RuntimeError(str(e)+' at '+hex(u.reg_read(UC_ARM64_REG_PC)))
 return dict(d74=d74,phase=phase,delta=delta,events=events)
def configure(a,b):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for p in[0x3543000,0x49af000,0x200000,0x201000,0x300000]:u.mem_map(p,4096)
 u.mem_write(0x3543984,data(0x3543984,0x3c));u.mem_write(0x49afff0,struct.pack('<Q',0x201000));u.mem_write(0x201000,struct.pack('<Q',0x200000))
 for r,v in[(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_W1,a),(UC_ARM64_REG_W2,b),(UC_ARM64_REG_W3,20),(UC_ARM64_REG_W4,520),(UC_ARM64_REG_W5,500),(UC_ARM64_REG_SP,0x300ff0)]:u.reg_write(r,v)
 u.emu_start(0x3543984,0x35439c0,count=30);return dict(arg1=a,arg2=b,input54=struct.unpack('<I',u.mem_read(0x200054,4))[0],step58=struct.unpack('<I',u.mem_read(0x200058,4))[0])
