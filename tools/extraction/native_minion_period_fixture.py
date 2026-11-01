"""Typed root358 binding and its original constructor-default AI period.

Root initialization stops at the instruction after the config-init call. The
typed allocator, complete parent/period constructors and config-init body run;
unrelated runtime registration, allocation, dictionaries and services are
declared prepared producers. This does not replay full world creation.
"""
import struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from angela_death_static import read

CODE=[(0x3a97754,0xe8),(0x3a97840,0xc0),(0x3a97f50,0xd4),
      (0x39c60a8,0x1f4),(0x3dcbbc8,0x34c),(0x1f6beec,0x30),
      (0x2b907e0,0x44),(0x2399cf0,0x48),(0x3dcc1c0,0x1f0),(0x4514d30,0x24)]
LITERALS=[(0x102c240,16),(0x102d450,16),(0x102ce30,16),(0x102c250,16),(0x102bf90,16)]

def initialize(u,W,Q,I,root,*,type_index=0,root315=False,mode=1,reuse_override=None):
 cfg,entries,meta,packet,settings,resource,stack,stubs=[0x18000000+i*4096 for i in range(8)]
 for a in [cfg,entries,meta,packet,settings,resource,stack,stubs]:W(a,bytes(4096))
 Q(root+0x358,0);Q(root+0x268,entries);I(meta+0x1c,type_index);W(settings+0x358,bytes([root315]))
 Q(0x49fce90,0x3dcbbc8);Q(0x4a20880,0x2b907e0)
 Q(0x4b6c9c8,0x39c60a8);Q(0x4a58680,0x2399cf0);Q(0x4bb75a0,0x3dcc1c0)
 Q(0x4b83a88,0x3a97840);Q(0x4b83a98,0x3a97f50)
 Q(0x4bfbcf0,0x4514d30);Q(0x4bfeef8,resource+0x100)
 Q(0x49afff8,resource+0x200);Q(resource+0x200,resource+0x300)
 W(0x4da4e58,bytes(8));W(0x4da5650,bytes(8))
 for a,n in CODE+LITERALS:W(a,read(a,n))
 callbacks={};events=[]
 def stub(name,*,cell=None,pc=None):
  if pc is None:pc=stubs+len(callbacks)*16
  W(pc,bytes.fromhex('c0035fd6'));callbacks[pc]=name
  if cell is not None:Q(cell,pc)
 for name,cell in [('type',0x4bb7558),('pool',0x4b6bea0),('constructed',0x4bfc538),('initialized',0x4bfc548),
                   ('member314',0x4bd7218),('dict-clear',0x4aaafc0),('dict-load',0x4aaafd0),('dict-empty',0x4aaafe0),
                   ('member4d0',0x4bdf5b0),('member6f0',0x4ac6848),('member780',0x4bd6df0),('config37',0x4b250b8),
                   ('config-c98',0x4b250a8),('table-8d7',0x4aa8318),('dict-find',0x4aaafa0),('trace',0x4a4e9c0),('static-init',0x4abfa98),('root-prelude',0x4bbade0)]:stub(name,cell=cell)
 for pc in [0x1f6be8c,0x2c26458,0x45466f0]:stub('register-or-member',pc=pc)
 stub('memset',pc=0x4546930)
 def state():return dict(periodRaw=struct.unpack('<I',u.mem_read(cfg+0x48c,4))[0],periodBlockHex=bytes(u.mem_read(cfg+0x46c,0x64)).hex(),bound=struct.unpack('<Q',u.mem_read(root+0x358,8))[0]==cfg,refs=struct.unpack('<I',u.mem_read(cfg+8,4))[0])
 def hook(c,a,n,_):
  name=callbacks.get(a)
  if name=='type':c.reg_write(UC_ARM64_REG_X0,meta)
  elif name=='pool':
   assert c.reg_read(UC_ARM64_REG_X0)==root and c.reg_read(UC_ARM64_REG_X1)==meta and c.reg_read(UC_ARM64_REG_W2)==0x7b8
   output=c.reg_read(UC_ARM64_REG_X3);Q(output,cfg);I(output+8,7);W(output+12,b'\1');I(entries+type_index*64+4,1);events.append('allocate')
  elif name=='memset':
   address=c.reg_read(UC_ARM64_REG_X0);length=c.reg_read(UC_ARM64_REG_X2)
   assert address==cfg and length==0x7b8;W(address,bytes([c.reg_read(UC_ARM64_REG_W1)&255])*length)
  elif name in ['config37','config-c98','table-8d7','dict-load','dict-find','root-prelude']:c.reg_write(UC_ARM64_REG_X0,0)
  elif name=='register-or-member'and a==0x45466f0:c.reg_write(UC_ARM64_REG_W0,17)
  if a==0x2b907e0:events.append('period-constructor')
  if a==0x3dcbbc8:events.append('parent-constructor')
  if a==0x3dcc1c0:
   assert c.reg_read(UC_ARM64_REG_X0)==cfg and c.reg_read(UC_ARM64_REG_X1)==packet and c.reg_read(UC_ARM64_REG_W2)==mode
   events.append('config-init')
 u.hook_add(UC_HOOK_CODE,hook)
 def run():
  # The original root315 wrapper chooses one of the two binding prefixes.
  stop=0x3a97900 if root315 else 0x3a98024
  for r,v in [(UC_ARM64_REG_X0,root),(UC_ARM64_REG_X1,settings),(UC_ARM64_REG_X2,packet),(UC_ARM64_REG_W3,mode),(UC_ARM64_REG_W4,0),(UC_ARM64_REG_SP,stack+0xff0),(UC_ARM64_REG_LR,stubs+0xf00)]:u.reg_write(r,v)
  try:u.emu_start(0x3a97754,stop,count=20000);assert u.reg_read(UC_ARM64_REG_PC)==stop
  except Exception as ex:raise RuntimeError(f'period binding at{u.reg_read(UC_ARM64_REG_PC):x}, events={events}')from ex
 run();first=state();assert first['periodRaw']==2 and first['bound'],first
 if reuse_override is not None:I(cfg+0x48c,reuse_override)
 first_events=list(events);events.clear();run();second=state()
 assert second['bound'] and second['periodRaw']==(2 if reuse_override is None else reuse_override),second
 assert 'parent-constructor'not in events and 'allocate'not in events,events
 return dict(typeIndex=type_index,root315=root315,mode=mode,reuseOverride=reuse_override,first=first,firstEvents=first_events,reused=second,reusedEvents=list(events))
