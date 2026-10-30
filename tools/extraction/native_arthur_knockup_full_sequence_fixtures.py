"""Original Enter prefix→Actor curves→actual Event Leave→Actor fallback landing."""
import native_arthur_knockup_enter_fixtures as enter
from native_arthur_knockup_enter_fixtures import *
s=enter.s.replace('def enter_core(ready=True,oldCount=0,validController=False):','def full_sequence(validController=True,actorSteps=6,initialYRaw=0):\n ready=True;oldCount=0')
s=s.replace('(0x358c000,4096)', '(0x2399000,4096),(0x358c000,4096)')
s=s.replace('initialY=0;groundY=0','initialY=initialYRaw;groundY=0')
s=s.replace('for a,n in[(0x358c608', 'for a,n in[(0x2399cf0,0x48),(0x3600338,0x5d8),(0x386fb64,0x1c8),(0x28f8150,0xa0),(0x223b774,0xb0),(0x223b758,8),(0x358c608')
s=s.replace('(0x4a4ea60,NOP)', '(0x4a4e9e8,FALSE),(0x4bc1680,NOP),(0x4a436e8,0x223b758),(0x4aa0698,0x28f8150),(0x4aa06a8,0x28f81a0),(0x4aa0688,0x28f8098),(0x4b4f920,0x386fb64),(0x4b2a760,0x358e2b0),(0x4a4ea60,NOP)')
s=s.replace('(0x4a58680,COPY)', '(0x4a58680,0x2399cf0),(0x4ab5280,NOP)')
s=s.replace('debug=[];u.hook_add', '''
 for address in[0x28f81a0,0x28f8098]:u.mem_write(address,data(address,0x200))
 Q(0x222200+0x298,0x228000);Q(0x228000,0x228100);Q(0x228100+0xb8,NOP);Q(0x49b0020,0x224030)
 fallback=0x227000;Q(fallback,mvt);Q(fallback+0x18,1);Q(fallback+0x20,1);Q(C+0x50,fallback);run(0x223b774,fallback,[0,-980])
 for r,v in[(UC_ARM64_REG_X0,event),(UC_ARM64_REG_X1,execution),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
 debug=[];u.hook_add''')
start=s.index(" return {'validController'")
s=s[:start]+'''
 output=[]
 def snapshot(stage):return {'stage':stage,'physicalY':R(owner+0x94),'motionClock':R(motion+0x30),'curveHeightRaw':R(motion+0x34),'floatingF3':bool(u.mem_read(entity+0xf3,1)[0]),'physicalF9':u.mem_read(entity+0xf9,1)[0],'physicalEa':u.mem_read(entity+0xea,1)[0],'controllerCounter240':R(0x226240),'motionListCount':R(C+0x2c),'fallbackClock':R(fallback+0x30),'appliedHeightAccumulator80':R(C+0x80),'eventMotionHandle':hex(struct.unpack('<Q',u.mem_read(event+0x60,8))[0]),'commits':list(commits)}
 commits.clear();output.append(snapshot('enter-prefix-installed'))
 for i in range(actorSteps):commits.clear();run(0x386efa0,C,[66]);output.append(snapshot('actor-'+str((i+1)*66)))
 commits.clear();W(0x220000+0x148,(actorSteps+1)*66)
 for r,v in[(UC_ARM64_REG_X0,event),(UC_ARM64_REG_X1,execution),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,RET)]:u.reg_write(r,v)
 try:u.emu_start(0x3600338,RET,count=100000)
 except UcError:print('leavePC',hex(u.reg_read(UC_ARM64_REG_PC)),debug);raise
 output.append(snapshot('action-leave-after400'if actorSteps==6 else'action-forced-leave'))
 for i in range(4):commits.clear();run(0x386efa0,C,[66]);output.append(snapshot('actor-after-leave-'+str(i+1)))
 return {'validController':validController,'actorSteps':actorSteps,'initialYRaw':initialYRaw,'samples':output}
'''
exec(s,globals())
if __name__=='__main__':
 import json
 print(json.dumps(full_sequence(),indent=2))
