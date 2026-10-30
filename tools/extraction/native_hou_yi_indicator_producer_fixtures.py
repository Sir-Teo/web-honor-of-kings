"""Original conditional AGE indicator callbacks; actual transport/display external."""
from unicorn.arm64_const import *
from native_hou_yi_16930_cleanup_fixtures import Fixture

def indicator_producer(kind,contextValid=True,sourceValid=True,currentMs=0,startMs=0,durationMs=570,slot=3,contextD0=77):
 start=0x2a6d208 if kind=='tick' else 0x2adccfc
 f=Fixture([(start,0x1d8 if kind=='tick' else 0x138)],[]);f.stub(0x4acff78,'context');f.stub(0x4bc1bb0,'event');f.stub(0x4bc1bd8,'fail');f.map(0x49b0070,8);f.q(0x49b0070,0x209000)
 ev,tp,ah,action,ch,ctx,source=range(0x200000,0x207000,0x1000)
 f.q(ev+0x10,tp);f.q(ah,action);f.w(action+0x148,currentMs);f.w(ev+0x30,startMs);f.w(ev+0x34,durationMs);f.q(ch,ctx);f.w(ch+8,7);f.w(ctx+0xc,7 if contextValid else 8);f.w(ctx+8,2);f.q(ctx+0x130,source);f.w(ctx+0x138,9);f.w(source+0xc,9 if sourceValid else 10);f.w(source+0x34,123);f.w(ctx+0xc8,slot);f.w(ctx+0xd0,contextD0)
 def hook(u,pc,size,unused):
  n=f.stubs.get(pc)
  if n=='context':u.reg_write(UC_ARM64_REG_X0,ch)
  elif n in['event','fail']:f.trace.append(dict(kind=n,words=[u.reg_read(r)&0xffffffff for r in[UC_ARM64_REG_W0,UC_ARM64_REG_W1,UC_ARM64_REG_W2]]))
 f.u.hook_add(4,hook);f.run(start,ev,ah)
 return dict(input=dict(kind=kind,contextValid=contextValid,sourceValid=sourceValid,currentMs=currentMs,startMs=startMs,durationMs=durationMs,slot=slot,contextD0=contextD0),trace=f.trace)
if __name__=='__main__':print(indicator_producer('tick'));print(indicator_producer('fail'))
