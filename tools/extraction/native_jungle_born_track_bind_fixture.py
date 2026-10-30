"""Original ordinary track reset/init, empty-condition start and runtime Tick bind."""
import struct
from unicorn import *
from unicorn.arm64_const import *
from native_jungle_born_actor_binding_fixture import source
RANGES=[(0x2d1f2b0,0xac),(0x2d20c70,0x20),(0x451b4b4,4),(0x2d20c9c,0x110),(0x2d1f35c,0x10),(0x2d202ec,0x470),(0x2d1ffe0,0x168),(0x2d28134,0xc4),(0x2d281f8,0x84),(0x2b026a0,0x6c),(0x36e76cc,0x10),(0x2a33a64,0x10)]
def fixture(initial_flag=False,reset='constructor',enabled=True,loop=False,forced_start_arg=None,event_start=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def M(a,n=4096):
  for p in range(a&~4095,(a+n+4095)&~4095,4096):
   if p not in pages:u.mem_map(p,4096);pages.add(p)
 for a,n in RANGES:M(a,n);u.mem_write(a,source(a,n))
 M(0x100000);M(0x200000,0x20000);M(0x300000,0x10000)
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));I=lambda a:struct.unpack('<I',u.mem_read(a,4))[0]
 noop=0x100010;refset=0x100020
 for a in [noop,refset]:u.mem_write(a,bytes.fromhex('c0035fd6'))
 def cell(a,v):M(a);Q(a,v)
 for a,v in [(0x4bc9a28,noop),(0x4bc9988,noop),(0x4bfc508,0x451b4b4),(0x4bfc528,noop),(0x4a58680,refset),(0x4ad04c0,0x2d28134),(0x4ad04d0,0x2d281f8),(0x4ab5e98,0x2b026a0)]:cell(a,v)
 track=0x200000;tpl=0x201000;action=0x202000;res=0x203000;root=0x204000;track_ref=0x205000;event=0x206000;exec_ctx=0x207000;exec_ref=0x208000;event_tpl=0x209000
 Q(track_ref,track);W(track_ref+8,7);W(track+12,7);W(track+8,100);W(action+8,100);W(action+12,8);Q(action+0x18,res);Q(res+0x10,root);u.mem_write(root+0x6a,b'\1')
 Q(action+0x1b0,0x20a000);W(action+0x1cc,1);W(0x20a000,0);W(0x20a004,0x100)
 u.mem_write(track+0x7a,bytes([initial_flag]));W(track+0x68,456);W(track+0x6c,789)
 def hook(c,a,n,_):
  if a==refset:Q(c.reg_read(UC_ARM64_REG_X0),c.reg_read(UC_ARM64_REG_X1))
 u.hook_add(UC_HOOK_CODE,hook)
 def run(pc,x0,x1=0):
  for r,v in [(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_X1,x1),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
  u.emu_start(pc,0x100000,count=15000)
 if reset=='constructor':run(0x2d1f2b0,track)
 elif reset=='pool-return':run(0x2d20c9c,track)
 elif reset!='prepare-only':raise ValueError(reset)
 after_reset=u.mem_read(track+0x7a,1)[0]
 run(0x2d20c70,track);after_prepare=u.mem_read(track+0x7a,1)[0]
 Q(0x20b000,tpl);run(0x2d1f35c,track,0x20b000);Q(track+0x50,action);W(track+0x58,8);W(track+0x74,0);u.mem_write(track+0x79,bytes([enabled]));u.mem_write(tpl+0x6c,bytes([loop]))
 run(0x2d202ec,track);condition_result=u.reg_read(UC_ARM64_REG_W0);arg=((condition_result>>8)&1)if forced_start_arg is None else forced_start_arg
 run(0x2d1ffe0,track,arg)
 Q(event+0x18,track);Q(exec_ref,exec_ctx);u.mem_write(exec_ctx+0x1eb,b'\0');u.reg_write(UC_ARM64_REG_X19,event);u.reg_write(UC_ARM64_REG_X24,exec_ref);u.emu_start(0x36e76cc,0x36e76dc,count=10)
 W(event_tpl+8,event_start);run(0x2a33a64,event,event_tpl)
 return dict(initialFlag7A=initial_flag,resetRoute=reset,enabled79=enabled,loop6C=loop,forcedStartArg=forced_start_arg,afterReset7A=after_reset,afterPrepare7A=after_prepare,emptyConditionResult=hex(condition_result),startArgument=arg,afterStart7A=u.mem_read(track+0x7a,1)[0],active7B=u.mem_read(track+0x7b,1)[0],trackClock=[I(track+0x68),I(track+0x6c)],localResultEntry=hex(I(0x20a004)),execution1EB=u.mem_read(exec_ctx+0x1eb,1)[0],eventStartInput=event_start,boundEventStart30=I(event+0x30),boundEventTemplate=hex(struct.unpack('<Q',u.mem_read(event+0x10,8))[0]),tickDelivered=False)
if __name__=='__main__':
 import json
 print(json.dumps([fixture(),fixture(True),fixture(reset='pool-return'),fixture(reset='prepare-only'),fixture(forced_start_arg=0),fixture(enabled=False),fixture(loop=True),fixture(event_start=23)],indent=2))
