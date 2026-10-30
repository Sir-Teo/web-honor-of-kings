"""Original PickFly Enter through physical append and floating flag producer.
Context allocation and absent parameter/extra-controller terms are explicit
prepared callbacks; constructor/motion setup/list insertion/f3 setter are native.
"""
from native_arthur_knockup_physical_fixtures import *
from native_arthur_knockup_controller_fixtures import TABLE
import inspect
s=inspect.getsource(physical).replace('def physical(deltas,initialY=0,groundY=0):','def enter_core(ready=True,oldCount=0,validController=False):\n initialY=0;groundY=0')
s=s.replace('(0x2238000,4096)', '(0x358c000,4096),(0x358e000,4096),(0x10fa000,4096),(0x4b2a000,4096),(0x4b5e000,4096),(0x35ff000,0x2000),(0x3878000,4096),(0x28f8000,4096),(0x4ab5000,4096),(0x4ad0000,4096),(0x49af000,4096),(0x49b0000,4096),(0x4acf000,4096),(0x4a49000,4096),(0x4b30000,4096),(0x4b6c000,4096),(0x4aa0000,4096),(0x4a58000,4096),(0x4a1e000,4096),(0x4bc1000,4096),(0x220000,0x10000),(0x2238000,4096)')
s=s.replace('for a,n in[(0x223b830', 'for a,n in[(0x358c608,0xa8),(0x358e244,0xd8),(0x358ea6c,0x350),(0x35ff444,0xe64),(0x386f888,0x1e0),(0x386fea8,8),(0x38780c0,0xc4),(0x28f84dc,0x21c),(0x223b830')
s=s.replace('NOTIFY=RET+64', 'NOTIFY=RET+64;LOOKUP=RET+80;ALLOC=RET+96;EXTRAS=RET+112;PARAM=RET+128;FALSE=RET+144;COPY=RET+160')
s=s.replace('[RET,NOP,POINT,COMMIT,NOTIFY]', '[RET,NOP,POINT,COMMIT,NOTIFY,LOOKUP,ALLOC,EXTRAS,PARAM,FALSE,COPY]')
s=s.replace('commits=[]', '''
 u.mem_write(0x10fa733,TABLE)
 event=0x20d000;template=0x20e000;execution=0x20f000;actor=0x20b000;targetHandle=0x20c000;emptyHandle=0x20c100
 Q(event+0x10,template);W(event+0x34,400);W(event+0x3c,-45);W(template+0x4c,-1);W(template+0x50,1);W(template+0x54,-45);B(template+0x8a,1);W(template+0x7c,0x3dcccccd)
 Q(execution,0x220000);W(execution+8,23);W(0x22000c,23);W(0x220008,10);Q(0x220000+0x1d0,0x221000);Q(targetHandle,actor);W(targetHandle+8,17);W(actor+0xc,17);W(actor+8,10);Q(actor+0x2f0,entity);B(entity+0xf4,int(ready));B(entity+0xf3,0);Q(entity+0xb0,C);W(entity+0xb8,8);W(C+0xc,8);W(C+8,10);W(motion+8,10)
 Q(C+0x68,entity);W(entity+0xc,11);W(entity+8,10);W(C+0x70,11);W(C+0x2c,oldCount);W(C+0x28,16);
 for j in range(oldCount):Q(items+j*24,0x225000+j*0x100);W(items+j*24+8,7);W(0x22500c+j*0x100,7);W(0x225008+j*0x100,10);
 Q(mvt+0xa8,0x223b830);Q(mvt+0x10,NOP)
 Q(0x49b0070,0x224000);Q(0x49b0c88,0x224010);Q(0x49afff0,0x222000);Q(0x222000,0x222100);Q(0x222100,0x222200);Q(0x222200+0x3a0,0x222400);Q(0x222200+0x3e8,0x222300);Q(0x49b0050,0x224020)
 if validController:Q(actor+0x158,0x226000);W(actor+0x160,21);W(0x22600c,21);Q(0x226010,actor)
 Q(0x223000,0x223100);Q(0x223100+0x208,0x223200)
 for slot,target in[(0x4a4ea60,NOP),(0x4b2a5c0,0x358c608),(0x4b2a750,0x358e244),(0x4b2a800,0x358ea6c),(0x4b5e600,NOP),(0x4b5e220,NOP),(0x4bc1a98,NOP),(0x4bc1678,NOP),(0x4a4e9c8,NOP),(0x4ab5270,NOP),(0x4ad03f0,LOOKUP),(0x4b6cc20,ALLOC),(0x4b30580,EXTRAS),(0x4acff78,PARAM),(0x4a49a78,FALSE),(0x4b4f970,0x386fea8),(0x4b4f910,0x386f888),(0x4b4ff60,0x38780c0),(0x4aa0708,0x28f84dc),(0x4a58680,COPY),(0x4a1e7a0,COPY)]:Q(slot,target)
 calls=[];commits=[]''')
s=s.replace('if a==POINT:', '''if a==RET:c.emu_stop()
  elif a==LOOKUP:
   calls.append({'operation':'lookupActor','id':c.reg_read(UC_ARM64_REG_W1)});c.reg_write(UC_ARM64_REG_X0,targetHandle if c.reg_read(UC_ARM64_REG_W1)==1 else emptyHandle)
  elif a==ALLOC:
   out=c.reg_read(UC_ARM64_REG_X8);Q(out,motion);W(out+8,7);Q(out+16,0);calls.append({'operation':'allocatePreparedContext'})
  elif a==EXTRAS:W(c.reg_read(UC_ARM64_REG_X1),0);W(c.reg_read(UC_ARM64_REG_X2),0)
  elif a==PARAM:c.reg_write(UC_ARM64_REG_X0,0x223000)
  elif a==FALSE:c.reg_write(UC_ARM64_REG_W0,0)
  elif a==COPY:
   dest=c.reg_read(UC_ARM64_REG_X0);source=c.reg_read(UC_ARM64_REG_X1);c.mem_write(dest,bytes(c.mem_read(source,24))if source else bytes(24))
  elif a==POINT:''')
s=s[:s.index(' run(0x223b830,motion,[400,0,-450]);out=[]')]+'''
 for r,v in[(UC_ARM64_REG_X0,event),(UC_ARM64_REG_X1,execution),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
 debug=[];u.hook_add(UC_HOOK_CODE,lambda c,a,n,d:(debug.append(hex(a)),debug.pop(0)if len(debug)>12 else None))
 try:u.emu_start(0x35ff444,0x35ffe1c,count=100000)
 except UcError:print('enterPC',hex(u.reg_read(UC_ARM64_REG_PC)),debug,calls);raise
 return {'validController':validController,'controllerCounter240':R(0x226240),'physicalEa':u.mem_read(entity+0xea,1)[0],'physicalF9':u.mem_read(entity+0xf9,1)[0],'coreBranchReached':u.reg_read(UC_ARM64_REG_PC)==0x35ffe1c,'ready':ready,'oldCount':oldCount,'calls':calls,'afterCount':R(C+0x2c),'floatingF3':bool(u.mem_read(entity+0xf3,1)[0]),'installed79':bool(u.mem_read(event+0x79,1)[0]),'eventGravity':R(event+0x3c),'eventResult78':bool(u.mem_read(event+0x78,1)[0]),'context40':hex(struct.unpack('<Q',u.mem_read(event+0x40,8))[0]),'motionGravityQ32':str(struct.unpack('<q',u.mem_read(motion+0x38,8))[0]),'motionVelocityQ32':str(struct.unpack('<q',u.mem_read(motion+0x28,8))[0])}
'''
exec(s,globals())
if __name__=='__main__':print(enter_core())
