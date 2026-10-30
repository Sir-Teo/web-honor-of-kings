"""Original selected SetMiniCamera constructor and packet boundary, no native execution."""
import struct
from unicorn.arm64_const import *
from native_hou_yi_16930_cleanup_fixtures import Fixture,data,rs

def make_template(f,tp):
 f.map(0x286f934,0x9c);f.u.mem_write(0x286f934,data(0x286f934,0x9c));f.map(0x1f6be8c,4);f.u.mem_write(0x1f6be8c,bytes.fromhex('c0035fd6'))
 for a in[0x102d400,0x102ba60]:f.map(a,16);f.u.mem_write(a,data(a,16))
 f.u.mem_write(tp,b'\xa5'*0x70);f.run(0x286f934,tp)
 return dict(fields=struct.unpack('<8i',f.u.mem_read(tp+0x4c,32)),masks=f.u.mem_read(tp+0x6c,3).hex())

def mini_event(phase,sourceValid=True,targetValid=True,subscription=7,suppressed=False,cachedTarget=654):
 f=Fixture([(0x2ade6ac,0x24c),(0x2ade904,0x11c),(0x2fa2dc8,8)],[])
 ev,tp,ah,action,sh,source,th,target=range(0x200000,0x208000,0x1000)
 default=make_template(f,tp);f.w(tp+0x4c,0);f.w(tp+0x50,1)
 for s,n in{0x4a4e9c8:'noop',0x4ab2ab8:'noop',0x4ab2ad8:'noop',0x4ad03f0:'source',0x4ad0400:'target',0x4baafc0:'emit'}.items():f.stub(s,n)
 f.map(0x4ae9590,8);f.q(0x4ae9590,rs[0x4ae9590]);f.map(0x49b0378,8);f.q(0x49b0378,0x208000);f.q(0x208000,0x209000)
 f.q(ev+0x10,tp);f.w(ev+0x38,subscription);f.w(ev+0x3c,cachedTarget);f.b(ev+0x40,int(suppressed));f.q(ah,action)
 for h,o,v in[(sh,source,sourceValid),(th,target,targetValid)]:f.q(h,o);f.w(h+8,7);f.w(o+0xc,7 if v else 8)
 f.w(source+0x34,123);f.w(target+0x30,456)
 def hook(u,pc,size,unused):
  n=f.stubs.get(pc);x=[u.reg_read(r)for r in[UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_X2,UC_ARM64_REG_X3]]
  if n in['source','target']:u.reg_write(UC_ARM64_REG_X0,sh if n=='source' else th)
  elif n=='emit':
   p=x[3];payload=[f.rw(p),f.rw(p+4)]
   if x[2]==1:payload += [struct.unpack('<i',f.u.mem_read(p+8,4))[0],f.u.mem_read(p+12,1)[0],struct.unpack('<i',f.u.mem_read(p+16,4))[0],struct.unpack('<i',f.u.mem_read(p+20,4))[0],f.u.mem_read(p+24,1)[0]]
   else:payload += [struct.unpack('<i',f.u.mem_read(p+8,4))[0]]
   f.trace.append(dict(subscription=x[1],phase=x[2],payload=payload))
 f.u.hook_add(4,hook);f.run(0x2ade6ac if phase=='enter' else 0x2ade904,ev,ah)
 return dict(input=dict(phase=phase,sourceValid=sourceValid,targetValid=targetValid,subscription=subscription,suppressed=suppressed,cachedTarget=cachedTarget),trace=f.trace,cachedTarget=f.rw(ev+0x3c),defaults=default)
if __name__=='__main__':print(mini_event('enter'));print(mini_event('leave'))
