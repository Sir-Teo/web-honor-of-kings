"""Original WatchCamera enter/leave; callback/storage boundary is recorded, never invoked."""
from native_hou_yi_16930_cleanup_fixtures import Fixture,rs
from unicorn.arm64_const import *

def watch_event(phase,contextValid=True,sourceValid=True,targetValid=True,subscription=7,suppressed=False):
 f=Fixture([(0x2acdd18,0x180),(0x2acdea4,0xe0),(0x2fa2dc8,8)],[])
 slots={0x4ab2ab8:'noop',0x4ab2ad8:'noop',0x4acff78:'context',0x4ad03f0:'source',0x4ad0400:'target',0x4baafc0:'emit',0x4a4e9c8:'noop'}
 for s,n in slots.items():f.stub(s,n)
 f.map(0x4ae9590,8);f.q(0x4ae9590,rs[0x4ae9590]);f.map(0x49b0070,8);f.q(0x49b0070,0x20b000);f.map(0x49b0378,8);f.q(0x49b0378,0x20c000);f.q(0x20c000,0x20d000)
 ev,tp,ah,action,ctxh,ctx,sh,source,th,target=range(0x200000,0x20a000,0x1000)
 f.q(ev+0x10,tp);f.w(ev+0x38,subscription);f.w(ev+0x3c,654);f.b(ev+0x40,int(suppressed));f.w(tp+0x4c,0);f.w(tp+0x50,2);f.q(ah,action);f.q(action+0x1d0,0x20e000)
 for h,o,valid in[(ctxh,ctx,contextValid),(sh,source,sourceValid),(th,target,targetValid)]:f.q(h,o);f.w(h+8,7);f.w(o+0xc,7 if valid else 8)
 f.w(ctx+0x178,16930);f.w(source+0x34,123);f.w(target+0x30,456)
 def hook(u,pc,size,unused):
  if pc not in f.stubs:return
  n=f.stubs[pc];x=[u.reg_read(r)for r in [UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X3]]
  if n in['context','source','target']:u.reg_write(UC_ARM64_REG_X0,{'context':ctxh,'source':sh,'target':th}[n])
  elif n=='emit':f.trace.append(dict(subscription=x[1],phase=x[2],payload=[f.rw(x[3]+k*4)for k in range(3 if x[2]==1 else 2)]))
 f.u.hook_add(4,hook)
 f.run(0x2acdd18 if phase=='enter' else 0x2acdea4,ev,ah)
 return dict(input=dict(phase=phase,contextValid=contextValid,sourceValid=sourceValid,targetValid=targetValid,subscription=subscription,suppressed=suppressed),trace=f.trace,cachedTarget=f.rw(ev+0x3c))
if __name__=='__main__':print(watch_event('enter'));print(watch_event('leave'))

def indicator_event(kind,slot,agePhase):
 from elftools.elf.elffile import ELFFile
 p='/Users/teodev/Developer/hok-reference/recovered/libil2cpp-valid.so'
 with open(p,'rb')as file:
  e=ELFFile(file);addr=0x5bef52c if kind=='event' else 0x5bef5d8;n=0x20;s=next(s for s in e.iter_segments()if s['p_type']=='PT_LOAD' and s['p_vaddr']<=addr< s['p_vaddr']+s['p_filesz']);file.seek(addr-s['p_vaddr']+s['p_offset']);b=file.read(n)
 f=Fixture([],[]);f.map(addr,n);f.u.mem_write(addr,b);f.stub(0xe9d37f8,'finish')
 def hook(u,pc,size,unused):
  if f.stubs.get(pc)=='finish':f.trace.append([u.reg_read(r)&0xffffffff for r in[UC_ARM64_REG_W1,UC_ARM64_REG_W2,UC_ARM64_REG_W3,UC_ARM64_REG_W4,UC_ARM64_REG_W5]])
 f.u.hook_add(4,hook);f.u.reg_write(UC_ARM64_REG_W2,agePhase&0xffffffff);f.run(addr,0x200000,slot)
 return dict(input=dict(kind=kind,slot=slot,agePhase=agePhase),trace=f.trace)
