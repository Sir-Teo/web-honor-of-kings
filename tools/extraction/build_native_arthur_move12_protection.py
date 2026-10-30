"""Immutable, host-only original ARM Move12 protection-state kernels."""
from pathlib import Path
import sys,struct,json,hashlib
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,rel
from capstone import *
from unicorn import *
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];out=root/'public/reference/native-combat/arthur-move12-protection-state.json';sha=lambda b:hashlib.sha256(b).hexdigest()
ranges=[('Lock retained destination and derive travel clock',0x3818ebc,0xa4),('Integer floor square root',0x434f9f0,0x4c),('Locked step cap/subtract',0x380db18,0x14),('Rate-scaled protection interval',0x380e674,0x30),('Post-step strict distance comparison',0x380e628,0x28),('Pre-offset threshold and old destination',0x380d8a4,0xb4),('Post-step protection consumer',0x380e5b0,0x114),('Completion after protection',0x380e548,0x68),('Realtime gate includes unlocked80',0x38108e8,0xd0),('Locked direction retention',0x3813e9c,0x80),('Time-cap predicate',0x3818f60,0x58),('Initial travel-time estimator',0x3812090,0x180),('Enter previous clock and max distance',0x380b8f0,0xb4),('Enter passes destination94 to parameter-bag wrapper',0x380c074,0x38),('Enter estimate19c',0x380c658,0x18),('Actor parameter lookup wrapper',0x40cabc0,0x68)]
def env():
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 for _,a,n in ranges:
  pages.update(range(a&~4095,(a+n+4095)&~4095,4096))
 for p in pages|{0x4bf1000,0x4b4a000}:u.mem_map(p,4096)
 for p in[0x100000,0x200000,0x300000]:u.mem_map(p,0x10000)
 for _,a,n in ranges:u.mem_write(a,data(a,n))
 Q=lambda a,v:u.mem_write(a,struct.pack('<Q',v));W=lambda a,v:u.mem_write(a,struct.pack('<I',v&0xffffffff));R=lambda a:struct.unpack('<i',u.mem_read(a,4))[0]
 Q(0x4bf13a0,0x434f9f0);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_LR,0x100000)
 return u,Q,W,R
def lock(current,destination,speed):
 u,Q,W,R=env();C=0x200000;A=0x201000;B=0x202000
 for p,v in[(A,current),(B,destination)]:u.mem_write(p,struct.pack('<3iBB',*v,0,1))
 W(C+0x28,speed);W(C+0x194,14500);u.mem_write(C+0xcc,b'\1');u.mem_write(C+0x58,struct.pack('<3i',123,0,-456));u.mem_write(C+0x94,struct.pack('<3i',*destination))
 for reg,val in[(UC_ARM64_REG_X0,C),(UC_ARM64_REG_X1,A),(UC_ARM64_REG_X2,B)]:u.reg_write(reg,val)
 u.emu_start(0x3818ebc,0x100000,count=10000)
 return dict(current=current,destination=destination,speed=speed,remainingTravelMs19c=R(C+0x19c),locked80=int(u.mem_read(C+0x80,1)[0]),direction58=list(struct.unpack('<3i',u.mem_read(C+0x58,12))),directionReadyCC=int(u.mem_read(C+0xcc,1)[0]),destination94=list(struct.unpack('<3i',u.mem_read(C+0x94,12))),maxMoveDistance194=R(C+0x194))
def clock(remaining,dt):
 u,Q,W,R=env();C=0x200000;W(C+0x19c,remaining);u.reg_write(UC_ARM64_REG_X19,C);u.reg_write(UC_ARM64_REG_W25,dt);u.emu_start(0x380db18,0x380db2c,count=50)
 return dict(remaining=remaining,delta=dt,effectiveDelta=u.reg_read(UC_ARM64_REG_W25),nextRemaining=R(C+0x19c))
def scale(num,den,time):
 u,Q,W,R=env();A=0x200000;Q(A,num&((1<<64)-1));Q(A+8,den);u.reg_write(UC_ARM64_REG_X0,A);u.reg_write(UC_ARM64_REG_W21,time);u.emu_start(0x380e674,0x380e6a4,count=50)
 return dict(rateNumerator=num,rateDenominator=den,protectTime=time,scaledProtect=struct.unpack('<i',struct.pack('<I',u.reg_read(UC_ARM64_REG_W8)))[0])
def distance_compare(distance,speed,time):
 u,Q,W,R=env();C=0x200000;W(C+0x28,speed);u.reg_write(UC_ARM64_REG_X19,C);u.reg_write(UC_ARM64_REG_W0,time);u.reg_write(UC_ARM64_REG_W24,distance);u.emu_start(0x380e628,0x380e64c,count=50);h=struct.unpack('<i',struct.pack('<I',u.reg_read(UC_ARM64_REG_W8)))[0]
 return dict(distance=distance,speed=speed,protectTime=time,horizon=h,lockDistance=distance<h)
fixtures={'lock':[lock(a,b,s)for a,b,s in[((0,0,0),(1583,0,0),30000),((0,0,0),(29,0,0),30000),((0,0,0),(30,0,0),30000),((0,0,0),(3000,4000,0),30000),((-16813,0,-17192),(-16119,0,-15768),30000),((0,0,0),(0,0,0),30000)]], 'clock':[clock(t,d)for t,d in[(52,25),(27,27),(27,28),(0,1),(52,0)]], 'scaledProtect':[scale(n,d,t)for n,d,t in[(11400,10000,66),(10000,10000,66),(5000,10000,1),(15000,10000,1),(-5000,10000,1)]], 'distanceCompare':[distance_compare(d,30000,66)for d in[1979,1980,1981]]}
m=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
proof={'schemaVersion':1,'scope':'Source-bound Move12 protection substate only; caller must supply actual Enter destination/direction/clock state. No native process execution, hooks, calls, or writes.','supersedes':{'path':'public/reference/native-combat/arthur-move12-protection.json','sha256':'4445340e40826cda1930b6bb7e69c12675eee3ef6afe2827d46b0c60b3b06123','correction':'40cabc0 is a parameter-bag wrapper taking94, not a proven94 input lookup. No protection arithmetic changed.'},'fields':{'80':'Lock realtime retargeting, not completion','94':'Retained resolved destination; pre-offset threshold compares NEW offset against PREVIOUS destination','58':'Stored direction retained after lock whenCC is already set','CC':'Direction-ready flag; lock does not clear it','19c':'Remaining travel milliseconds; capped/subtracted before locked displacement','194':'Maximum authored distance; preserved by protection','1a0':'Initial travel-time estimate from3812090, not protection elapsed delta'},'order':['Only unlocked realtime gate enters destination refresh.','Compare candidate offset to prior94 with full3D floor length; >=10000 locks against OLD94 then replaces candidate with OLD94 for current projection pass.','Resolve candidate using original projection/world policy, storing94; no implicit identity projection.','After lock+CC preserve58; realtime arrival-clamp is disabled.','Cap actual event-relative delta by19c, subtract before displacement.','After actual physical commit, unlocked valid-target protect66 tests strict distance first, then strict remaining-event against rate-rounded66.','New post-step lock may set19c=0; selected normal completion tests19c<1 in the SAME pass.'],'admissions':['Eventkind0, MoveType0, noMoveForwardWhenRot, no dynamic template references','Same initialized coordinate frame; selected common positive speed, zero acceleration; bounded squared distance signed64','Actual target handle generation valid while unlocked','Caller supplies actual context Enter/state; no invented destination/direction','Normal completion policy, omitted template12c=0, moveOutcome1a6=false','Ground/physics callbacks supplied separately, not emulated here'],'enterGap':'Enter passes existing94 to40cabc0 parameter-bag wrapper; this is NOT established as an input producer (found-key branch does not write94). Prior94/58/CC initializer and selected max-distance clamp producer remain unresolved; no fresh initializer is exposed.','emulation':{'engine':'Unicorn ARM64 host-only original bounded kernels','targetInvocations':0,'calleeStubs':0,'fixtures':fixtures,'limits':'Clock/rate/distance fragments begin with explicit resolved registers; full Update, Enter, projection, target callbacks and completion cleanup are not executed.'},'code':[{'label':l,'rva':hex(a),'length':n,'sha256':sha(data(a,n)),'instructions':[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in m.disasm(data(a,n),a)]}for l,a,n in ranges]}
out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
