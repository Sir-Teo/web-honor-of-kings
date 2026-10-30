"""Whole original75→controller→camp-count/visibility with explicit observer leaves."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import data

def visibility(phases=((0,1),(2,1)),horizonEnabled=True,validSource=True,validTarget=True,validHorizon=True,initialKind1=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
  u.mem_write(a,b)
 Q=lambda a,v:put(a,struct.pack('<Q',v));W=lambda a,v:put(a,struct.pack('<I',v&0xffffffff));B=lambda a,v:put(a,bytes([int(v)]));R=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
 for a,n in[(0x371da60,0x47c),(0x35976dc,0x330),(0x2fc8fb0,0x25c),(0x40d68a4,0xac),(0x40d6418,0x1a8),(0x2fca9a8,0x84)]:put(a,data(a,n))
 ret=0x100000;names=['noop','param','linkAdd','linkRemove','reverseAdd','reverseRemove','debugFalse','refresh','notify'];callbacks={n:ret+16*(i+1)for i,n in enumerate(names)}
 for a in[ret,*callbacks.values()]:put(a,bytes.fromhex('c0035fd6'))
 put(0x49b0000,bytes(4096))
 for slot,target in[(0x4b2afd0,0x35976dc),(0x4b2afe0,0x3597870),(0x4aeb3b8,0x2fc8fb0),(0x4bdb180,0x40d68a4),(0x4bdb130,0x40d6418),(0x4a4ea60,callbacks['noop']),(0x4a4ea50,callbacks['noop']),(0x4a4ea48,callbacks['noop']),(0x4a4e9c0,callbacks['noop']),(0x4a4e9e8,callbacks['debugFalse']),(0x4addec8,callbacks['param']),(0x4b298d0,callbacks['linkAdd']),(0x4b298e0,callbacks['linkRemove']),(0x4b298f0,callbacks['reverseAdd']),(0x4b29900,callbacks['reverseRemove']),(0x4ae5520,callbacks['refresh']),(0x4aeb2b8,callbacks['notify'])]:Q(slot,target)
 arena=0x200000;put(arena,bytes(0x10000));put(0x300000,bytes(0x10000));ssf=arena;target=arena+0x1000;source=arena+0x2000;ht=arena+0x3000;hs=arena+0x4000;controller=arena+0x5000;relationsT=arena+0x6000;relationsS=arena+0x6100;change=arena+0x6200;campRows=arena+0x7000;holder=arena+0x8000;rootref=arena+0x8100;root=arena+0x8200;config=arena+0x9000
 for a,v in[(ssf,target),(ssf+0x18,source),(target+0x280,ht),(source+0x280,hs),(target+0x158,controller),(controller+0x10,target),(ht+0x108,relationsT),(hs+0x108,relationsS),(ht+0x120,change),(ht+0x10,target),(ht+0x68,campRows),(0x49afff0,holder),(holder,rootref),(rootref,root),(root+0x358,config)]:Q(a,v)
 for a,v in[(ssf+8,7),(target+0xc,7 if validTarget else 8),(ssf+0x20,9),(source+0xc,9 if validSource else 10),(target+0x288,11),(ht+0xc,11 if validHorizon else 12),(ht+0x18,7),(source+0x288,13),(hs+0xc,13),(ht+0x110,15),(relationsT+0xc,15),(hs+0x110,17),(relationsS+0xc,17),(ht+0x128,19),(change+0xc,19),(target+8,20),(source+8,20),(target+0x34,100),(source+0x34,200),(target+0x5c,2)]:W(a,v)
 B(config+0x35c,horizonEnabled)
 # Prepared base hidden state: per-camp byte10=1, no other counted reasons.
 for i in[0,1]:B(campRows+i*32+0x10,1)
 B(campRows+9,initialKind1);B(campRows+0x18,initialKind1>0)
 events=[]
 def hook(c,a,n,_):
  if a==callbacks['param']:c.reg_write(UC_ARM64_REG_W0,{0:1,2:4,3:0,4:0}.get(c.reg_read(UC_ARM64_REG_W1),0))
  elif a==callbacks['debugFalse']:c.reg_write(UC_ARM64_REG_W0,0)
  elif a in[callbacks['linkAdd'],callbacks['linkRemove']]:events.append(dict(operation='link-add'if a==callbacks['linkAdd']else'link-remove',sourceObjectId=c.reg_read(UC_ARM64_REG_W1),camp=c.reg_read(UC_ARM64_REG_W2),relationType=c.reg_read(UC_ARM64_REG_W3)))
  elif a in[callbacks['reverseAdd'],callbacks['reverseRemove']]:events.append(dict(operation='reverse-add'if a==callbacks['reverseAdd']else'reverse-remove',targetObjectId=c.reg_read(UC_ARM64_REG_W1)))
  elif a==0x2fca9e4:
   # Original commit writes visible18 and clears timer1c first; optional typed
   # actor/global observer tail explicitly suppressed, preserving other state.
   events.append(dict(operation='visible-state-commit',value=u.mem_read(c.reg_read(UC_ARM64_REG_X20)+0x18,1)[0]));c.reg_write(UC_ARM64_REG_PC,0x2fcaa1c)
 u.hook_add(UC_HOOK_CODE,hook);out=[]
 for phase,camp in phases:
  events.clear();W(ssf+0x110,phase);W(source+0x5c,camp)
  for r,v in[(UC_ARM64_REG_X0,ssf),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,ret)]:u.reg_write(r,v)
  # Source-invalid fallback is outside this concrete valid-source fixture.
  if not validSource:raise ValueError('Unsupported fallback camp enumeration fixture')
  try:u.emu_start(0x371da60,ret,count=30000)
  except UcError:print('PC',hex(u.reg_read(UC_ARM64_REG_PC)),events);raise
  out.append(dict(phase=phase,currentSourceCamp=camp,result=bool(u.reg_read(UC_ARM64_REG_W0)),campKind1Counts=[u.mem_read(campRows+i*32+9,1)[0]for i in[0,1]],campVisible18=[u.mem_read(campRows+i*32+0x18,1)[0]for i in[0,1]],events=list(events)))
 return dict(horizonEnabled=horizonEnabled,validTarget=validTarget,validHorizon=validHorizon,initialKind1=initialKind1,phases=out)
if __name__=='__main__':
 import json
 print(json.dumps(visibility(),indent=2))
