"""New post-Leave sequence, preserving the published physical fixture source."""
from native_arthur_knockup_physical_fixtures import *
import inspect
s=inspect.getsource(physical).replace('def physical(deltas,initialY=0,groundY=0):','def landing(deltas,initialY=0,groundY=0,removeBeforeSample=6):')
s=s.replace('(0x2238000,4096)', '(0x28f7000,0x2000),(0x4aa0000,4096),(0x4a58000,4096),(0x2238000,4096)')
s=s.replace('for a,n in[(0x223b830', 'for a,n in[(0x223b758,8),(0x386fb64,0x1c8),(0x28f8150,0xa0),(0x223b774,0xb0),(0x223b830')
s=s.replace('run(0x223b830,motion,[400,0,-450]);out=[]', '''
 debug=[]
 u.hook_add(UC_HOOK_CODE,lambda c,a,n,d:(debug.append(hex(a)),debug.pop(0)if len(debug)>16 else None))
 fallback=0x20a000;Q(fallback,mvt);Q(fallback+0x18,1);Q(fallback+0x20,1);Q(C+0x50,fallback)
 run(0x223b774,fallback,[0,-980]);run(0x223b830,motion,[400,0,-450])
 W(motion+8,10);W(entity+8,10);W(entity+0xc,11);W(C+0x70,11);Q(0x209800,motion);W(0x209808,7)
 for slot in[0x4aa06a8,0x4aa0688]:
  address=rel[slot];Q(slot,address);u.mem_write(address,data(address,0x200))
 Q(0x4a436e8,0x223b758);Q(0x4aa0698,0x28f8150)
 out=[]''')
s=s.replace("print('physicalPC',hex(u.reg_read(UC_ARM64_REG_PC)))","print('physicalPC',hex(u.reg_read(UC_ARM64_REG_PC)),debug)")
s=s.replace('for delta in deltas:', '''for index,delta in enumerate(deltas):
  beforeY=R(owner+0x94)
  if index==removeBeforeSample:
   for r,v in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_X1,0x209800),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
   try:u.emu_start(0x386fb64,RET,count=50000)
   except UcError:print('removePC',hex(u.reg_read(UC_ARM64_REG_PC)),debug);raise
  removedY=R(owner+0x94)''')
s=s.replace("'deltaMs':delta,'motionMs'", "'deltaMs':delta,'beforeY':beforeY,'afterRemovalY':removedY,'motionListCount':R(C+0x2c),'floatingF3':bool(u.mem_read(entity+0xf3,1)[0]),'fallbackClockMs':R(fallback+0x30),'motionMs'")
s=s.replace("'groundY':groundY,'samples'", "'groundY':groundY,'removeBeforeSample':removeBeforeSample,'samples'")
exec(s,globals())
if __name__=='__main__':print(landing([66]*9))
