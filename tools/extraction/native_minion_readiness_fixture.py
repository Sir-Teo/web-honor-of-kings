"""Original full ObjAgent/SkillComponent/slot/abort readiness with declared rule."""
import struct
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
from angela_death_static import read
from native_minion_forbid_fixture import fixture as counter_fixture

CODE=[(0x3686688,488),(0x36863fc,200),(0x2fac28c,16),(0x22c3084,76),
      (0x22c3024,28),(0x2faad1c,400),(0x2399cf0,72),(0x2fa697c,16),
      (0x2c48b70,456),(0x2c48d58,20),(0x40d46cc,12)]

def fixture(row,operations=(),*,active=False,active_valid=True,allow_abort=False,
            slot_valid=True,ready=True,rank=1,unlearned=False,rule=True,mode=6,
            preferred_row=None,preferred_valid=True,ignore_active_override=None,cooldown_ms=None):
 def initialize(u,W,Q,I,p):
  cfg,slot,ongoing,abort,canonical,manager,vt,holder,statics,alt,cfg_alt,stubs,shared,nil=[0x1a000000+i*4096 for i in range(14)]
  for a in [cfg,slot,ongoing,abort,canonical,manager,vt,holder,statics,alt,cfg_alt,stubs,shared,nil]:W(a,bytes(4096))
  for a,n in CODE:W(a,read(a,n))
  W(cfg,row);Q(p['base']+0x88,cfg);I(p['base']+8,3)
  if ignore_active_override is not None:W(cfg+0x89,bytes([ignore_active_override]))
  Q(p['component']+0xc0,slot);I(p['component']+0xc8,7);I(slot+12,7);I(slot+8,3)
  Q(slot+0xe0,p['base']);I(slot+0xe8,7);I(slot+0x10,rank);W(slot+0x35,bytes([ready]));W(slot+0x36,bytes([unlearned]));Q(slot+0xb0,p['actor'])
  if preferred_row is not None:
   W(cfg_alt,preferred_row);Q(alt+0x88,cfg_alt);I(alt+12,7 if preferred_valid else 8);Q(slot+0x1e0,alt);I(slot+0x1e8,7)
  if active:Q(p['component']+0x90,ongoing);I(p['component']+0x98,7)
  I(ongoing+12,7 if active_valid else 8);Q(ongoing+0x168,abort)
  I(p['controller']+0x50,mode);Q(p['actor']+0x158,p['controller']);I(p['actor']+0x160,7);Q(p['actor']+0xc8,statics)
  Q(0x49afff0,holder);Q(holder,holder+0x100);Q(holder+0x100,canonical);Q(canonical+0x520,manager);Q(manager+0x158,vt)
  Q(shared,nil);Q(0x49b0400,shared);Q(0x49b1468,shared);Q(0x4ad08e8,nil)
  for c,a in [(0x4b35b38,0x3686688),(0x4b35b18,0x36863fc),(0x4ae9e98,0x2fac28c),(0x4a49ea0,0x22c3084),(0x4ae9dc8,0x2faad1c),(0x4a58680,0x2399cf0)]:Q(c,a)
  rule_pc=stubs;W(rule_pc,bytes.fromhex('c0035fd6'));Q(vt+0x10,rule_pc);calls=[]
  cd=0x1a010000;W(cd,bytes(4096));Q(cd+0x18,slot);I(cd+0x20,7)
  noop=stubs+0x100;W(noop,bytes.fromhex('00008052c0035fd6'))
  for c,a in [(0x4bdadb0,0x40d46cc),(0x4a4ea48,noop),(0x4a4e9e8,noop),(0x4ac61a8,noop),(0x4ac62b0,0x2c48b70)]:Q(c,a)
  def run(pc,x0,w1=0,w2=0):
   for reg,v in [(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_W1,w1),(UC_ARM64_REG_W2,w2),(UC_ARM64_REG_SP,stubs+0xf00),(UC_ARM64_REG_LR,stubs+0xe00)]:u.reg_write(reg,v)
   try:u.emu_start(pc,stubs+0xe00,count=1000)
   except Exception as ex:raise RuntimeError('slot initialization at'+hex(u.reg_read(UC_ARM64_REG_PC)))from ex
  # The native ordinary slot0 setter executes with a neutral notification owner;
  # restore its declared live owner before running the complete readiness query.
  Q(slot+0xb0,0);u.reg_write(UC_ARM64_REG_X19,slot);u.emu_start(0x2fa697c,0x2fa698c,count=8)
  remaining=(0 if ready else 1)if cooldown_ms is None else cooldown_ms
  run(0x2c48d58,cd,remaining,remaining);Q(slot+0xb0,p['actor'])
  ready_after=bool(u.mem_read(slot+0x35,1)[0]);assert ready_after==(remaining==0)
  if not slot_valid:I(slot+12,8)
  def hook(c,a,n,_):
   if a==rule_pc:
    handle=c.reg_read(UC_ARM64_REG_X1);assert struct.unpack('<Q',u.mem_read(handle,8))[0]==slot
    calls.append('battle-rule');c.reg_write(UC_ARM64_REG_W0,int(rule))
   elif a==0x22c3084:calls.append('active-abort-query')
   elif a==0x2faad1c:calls.append('slot-ready-query')
   elif a==0x2d0edc0:calls.append(dict(status=c.reg_read(UC_ARM64_REG_W0),slotRefs=struct.unpack('<I',u.mem_read(slot+8,4))[0]))
  # Original mask setter supplies the selected current-context permission.
  run(0x22c3024,abort,int(allow_abort));u.hook_add(UC_HOOK_CODE,hook)
  return dict(active=active,activeValid=active_valid,allowAbort=allow_abort,slotValid=slot_valid,ready=ready_after,remainingMs=remaining,rank=rank,unlearned=unlearned,battleRule=rule,mode=mode,preferred=preferred_row is not None,preferredValid=preferred_valid,ignoreActiveOverride=ignore_active_override,calls=calls)
 return counter_fixture(operations,ready=ready,readiness_initializer=initialize)
