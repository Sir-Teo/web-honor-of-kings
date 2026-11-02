"""Compose original behavior Tick, immediate stop and ordinary Action teardown.

Reuse the retained ordinary stop harness without importing its writing generator.
Actor lookup, motion requests and optional auxiliary lookup are prepared endpoints.
"""
from build_native_angela_s2_slow import extract

def fixture(*,stop_move=True,clear_move=True,stop_skill=True,delayed_stop=False,delay_flag=False,mask=0,delayed_mask=0,active_slot=0,
            actor_valid=True,controller_valid=True,active_valid=True,depth=0,
            context_valid=True,action_valid=True,drain=True):
 setup="""
 evt,template,wrapper,actorHandle,actor,ctrl,comp,nil=[0x210000+i*4096 for i in range(8)]
 for a in [evt,template,wrapper,actorHandle,actor,ctrl,comp,nil]:put(a,bytes(4096))
 for a,n in [(0x28e29ec,0x94),(0x2a7a520,0x718),(0x35946f8,0x3c),(0x3686920,0x5c),(0x3594734,0x3c),(0x368697c,0x84)]:put(a,data(a,n))
 actorLookup,stopMove,clearMove,auxLookup=[ret+128+i*16 for i in range(4)]
 for a in [actorLookup,stopMove,clearMove,auxLookup,0x1f6be8c]:put(a,bytes.fromhex('c0035fd6'))
 for a,v in [(0x4a4ea10,noop),(0x4aacaa0,noop),(0x4ad03f0,actorLookup),(0x4aaf448,stopMove),(0x4b2a650,clearMove),(0x4b2ab10,0x35946f8),(0x4b35b68,0x3686920),(0x4b2ab20,0x3594734),(0x4b35b78,0x368697c),(0x4ae9d28,0x2faa134),(0x4acff78,auxLookup),(0x49b0070,nil)]:Q(a,v)
 for a,v in [(evt+0x10,template),(wrapper,action),(actorHandle,actor),(actor+0x158,ctrl),(ctrl+0x10,actor),(actor+0x170,comp),(comp+0x10,actor),(comp+0x90,slot)]:Q(a,v)
 for a,v in [(actorHandle+8,7),(actor+12,7 if actorValid else 8),(actor+0x160,9),(ctrl+12,9 if controllerValid else 10),(comp+0x98,11),(slot+12,11 if activeValid else 12),(slot+0xa8,activeSlot)]:W(a,v)
 current=0x218000;put(current,bytes(4096));Q(comp+0x78,current);W(comp+0x80,13);W(current+12,13);B(current+0xad,delayFlag)
 """
 entry="""
 for reg,v in [(UC_ARM64_REG_X0,template),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 u.emu_start(0x28e29ec,ret,count=1000)
 defaultBytes=bytes(u.mem_read(template+0x48,0x1a)).hex()
 W(template+0x48,1);W(template+0x4c,mask);W(template+0x50,delayedMask);B(template+0x54,wantStopMove);B(template+0x55,wantClearMove);B(template+0x56,wantStopSkill);B(template+0x57,wantDelayedStop)
 for reg,v in [(UC_ARM64_REG_X0,evt),(UC_ARM64_REG_X1,wrapper),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)
 try:u.emu_start(0x2a7a520,ret,count=20000)
 except Exception as ex:raise RuntimeError('reaction Tick at '+hex(u.reg_read(UC_ARM64_REG_PC))+' LR='+hex(u.reg_read(UC_ARM64_REG_LR)))from ex
 """
 fn=extract('build_native_arthur_delayed_stop_teardown.py','fixture',[
  ('events=[]',setup+'\n events=[]'),
  ('if a==debug:',"if a==actorLookup:c.reg_write(UC_ARM64_REG_X0,actorHandle)\n  elif a==stopMove:events.append('stop-move')\n  elif a==clearMove:events.append('clear-move')\n  elif a==auxLookup:c.reg_write(UC_ARM64_REG_X0,nil)\n  elif a==0x35946f8:events.append('stop-skill-request')\n  elif a==0x3594734:events.append('delay-stop-skill-request')\n  elif a==debug:"),
  ("for reg,v in[(UC_ARM64_REG_X0,slot),(UC_ARM64_REG_W1,0),(UC_ARM64_REG_W2,13),(UC_ARM64_REG_SP,0x300f00),(UC_ARM64_REG_LR,ret)]:u.reg_write(reg,v)\n u.emu_start(0x2faa134,ret,count=100000)",entry),
  ('state=lambda:dict(', 'state=lambda:dict(delayAD=bool(u.mem_read(current+0xad,1)[0]),pendingAC=bool(u.mem_read(current+0xac,1)[0]),'),
  ('return dict(input=', 'return dict(defaultTemplate48Hex=defaultBytes,input='),
 ])
 fn.__globals__.update(wantStopMove=stop_move,wantClearMove=clear_move,wantStopSkill=stop_skill,
  wantDelayedStop=delayed_stop,delayFlag=delay_flag,delayedMask=delayed_mask,mask=mask,activeSlot=active_slot,actorValid=actor_valid,controllerValid=controller_valid,activeValid=active_valid)
 result=fn(depth=depth,contextValid=context_valid,actionValid=action_valid,drain=drain)
 result['input'].update(stopMove=stop_move,clearMove=clear_move,stopSkill=stop_skill,delayedStop=delayed_stop,delayFlag=delay_flag,delayedMask=delayed_mask,mask=mask,activeSlot=active_slot,actorValid=actor_valid,controllerValid=controller_valid,activeValid=active_valid)
 return result
