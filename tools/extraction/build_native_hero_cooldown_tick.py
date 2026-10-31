#!/usr/bin/env python3
"""Whole ordinary hero-slot CD clock, owner rate and native ready-state callback."""
from pathlib import Path
import ast,json,struct,sys,hashlib
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data,dis,rel
sha=lambda b:hashlib.sha256(b).hexdigest();enc=lambda n:((n&0xffffffff)>>19|((n&0xffffffff)<<13))&0xffffffff
base=ROOT/'tools/extraction/build_native_basic_attack_cd_state.py';src=base.read_text();node=next(n for n in ast.parse(src).body if isinstance(n,ast.FunctionDef)and n.name=='fixture');source=ast.get_source_segment(src,node)
def replace(a,b):
 global source
 assert a in source,a;source=source.replace(a,b)
replace('def fixture(kind,remaining,total,cache,ready,delta=0,requested=0,requestedTotal=0):','def fixture(remaining,total,cache,ready,delta,index=1,rateCount=0,rateValue=10000,flag10=0,flag11=0,controller50=0,controller3b4=0,controller3d5=0,ownerCfgC4=0,rowC7=0,component334=0,rank=1,resourceGate=True,actorType=0,initialReadyFlags=0):\n kind="tick";requested=requestedTotal=0')
replace('(0x1000000,0x3000)','(0x1000000,0x20000)')
replace('(0x4a58000,0x1000)', '(0x4a58000,0x1000),(0x368b000,0x1000),(0x2fab000,0x1000),(0x2d2c000,0x1000),(0x3586000,0x1000),(0x2fa9000,0x1000),(0x2c4b000,0x1000),(0x4b36000,0x1000),(0x4ae9000,0x1000),(0x49af000,0x1000),(0x49b0000,0x2000),(0x4b5d000,0x1000),(0x4ad0000,0x1000),(0x4b2a000,0x1000),(0x4b5e000,0x1000),(0x3942000,0x1000),(0x4b5b000,0x1000)')
replace('(0x2399cf0,0x48)', '(0x2399cf0,0x48),(0x368bf74,0x28),(0x2c47540,0x280),(0x2fabf84,0x58),(0x2d2c1d8,8),(0x3586cc0,8),(0x2fa95f8,0x50),(0x2c4be68,0x40),(0x3942f8c,0x28)')
replace("entry={'tick':", '''actor,skill,controller,cfg,row,ownerCfg,readystate,resource,globalCell,globalHolder,root,dispatch,manager,managerVT,globalNull=range(0x1003000,0x1012000,0x1000)
 for ptr in [actor,skill]:put(ptr+8,'<II',100,7)
 put(cd+0x10,'<BB',flag10,flag11);put(slot+0xa8,'<I',index);put(slot+0x10,'<I',rank);put(slot+0xb0,'<QI',actor,7)
 put(actor+0x170,'<QI',skill,7);put(actor+0x58,'<I',actorType);put(actor+0x158,'<Q',controller);put(actor+0xc8,'<Q',ownerCfg)
 put(skill+0x43c+index*4,'<i',rateCount);put(skill+0x47c+index*4,'<i',rateValue);put(skill+0x334+index*4,'<i',component334)
 put(controller+0x50,'<I',controller50);put(controller+0x3b4,'<B',controller3b4);put(controller+0x3d5,'<B',controller3d5);put(ownerCfg+0xc4,'<B',ownerCfgC4)
 put(slot+0xe0,'<QI',cfg,7);put(cfg+0xc,'<I',7);put(cfg+0x88,'<Q',row);put(row,'<I',900000+index);put(row+0xc7,'<B',rowC7)
 put(slot+0x110,'<Q',readystate);put(readystate+0x10,'<Q',slot);put(readystate+0x28,'<B',initialReadyFlags);put(slot+0x18,'<Q',resource)
 put(0x49afff0,'<Q',globalCell);put(globalCell,'<Q',globalHolder);put(globalHolder,'<Q',root);put(root+0x3e8,'<Q',dispatch);put(root+0x520,'<Q',manager);put(manager+0x158,'<Q',managerVT);put(managerVT+0x10,'<Q',0x3000010)
 put(0x49b0050,'<Q',globalNull);put(globalNull,'<Q',0)
 u.mem_write(0x3000010,struct.pack('<II',0x52800000|(int(resourceGate)<<5),0xd65f03c0));u.mem_write(0x3000020,bytes.fromhex('c0035fd6'));u.mem_write(0x3000024,bytes.fromhex('c0035fd6'))
 for address,target in [(0x4b36130,0x368bf74),(0x4ac61a8,0x2c47540),(0x4ae9e38,0x2fabf84),(0x4ad07a0,0x2d2c1d8),(0x4b2a150,0x3586cc0),(0x4ae9b88,0x2fa95f8),(0x4ac64d0,0x2c4be68),(0x4b5dfb0,0x3942f8c),(0x4b5dfc0,0x3942fa0),(0x4b5b660,0x3000020),(0x4b5e9a0,0x3000024)]:put(address,'<Q',target)
 calls=[];effectiveDelta=None;readyCallbackBefore=None
 def observe(uc,pc,size,_):
  nonlocal effectiveDelta,readyCallbackBefore
  if pc==0x2c48010:effectiveDelta=uc.reg_read(UC_ARM64_REG_W21);effectiveDelta=effectiveDelta-2**32 if effectiveDelta>=2**31 else effectiveDelta
  if pc in [0x368bf74,0x2c47540,0x3586cc0,0x2fa95f8,0x2c4be68,0x2fabf84,0x2d2c1d8]:calls.append(dict(kind='original-call',rva=hex(pc)))
  if pc==0x2c47540:readyCallbackBefore=dict(slotReady=u.mem_read(slot+0x35,1)[0],encodedRemaining=struct.unpack('<I',u.mem_read(cd+0x3c,4))[0])
  if pc==0x3000020:
   ptr=uc.reg_read(UC_ARM64_REG_X2);calls.append(dict(kind='cooldown-event',event=uc.reg_read(UC_ARM64_REG_W1),slotIndex=struct.unpack('<I',u.mem_read(ptr+0x18,4))[0],remaining=struct.unpack('<i',u.mem_read(ptr+0x1c,4))[0],total=struct.unpack('<i',u.mem_read(ptr+0x20,4))[0],configId=struct.unpack('<I',u.mem_read(ptr+0x24,4))[0]))
  if pc==0x3000024:
   ptr=uc.reg_read(UC_ARM64_REG_X2);calls.append(dict(kind='ready-state-event',flags=struct.unpack('<I',u.mem_read(ptr,4))[0],slotIndex=struct.unpack('<I',u.mem_read(ptr+4,4))[0]))
 u.hook_add(UC_HOOK_CODE,observe)
 entry={'tick':''')
replace("return dict(kind=kind,before=", "return dict(slotIndex=index,rateCount=rateCount,rateValue=rateValue,flags=dict(flag10=flag10,flag11=flag11),owner=dict(actorType=actorType,controller50=controller50,controller3b4=controller3b4,controller3d5=controller3d5,ownerCfgC4=ownerCfgC4,rowC7=rowC7,component334=component334,rank=rank,resourceGate=resourceGate,initialReadyFlags=initialReadyFlags),effectiveDeltaMs=effectiveDelta,readyCallbackBefore=readyCallbackBefore,readyStateFlagsAfter=u.mem_read(readystate+0x28,1)[0],calls=calls,kind=kind,before=")
exec(compile(source,str(base),'exec'),globals())
fixtures=[]
for index in [1,2,3]:
 for remaining,ready,delta in [(100,False,0),(100,False,99),(100,False,100),(100,False,101),(0,False,0),(100,True,1000),(2147483647,False,1),(-2147483648,False,1),(100,False,2147483647)]:fixtures.append(fixture(remaining,1000,950,ready,delta,index=index))
 for count,rate in [(0,1),(-1,5000),(1,5000),(1,15000),(1,0),(1,-5000),(1,2147483647),(1,-1),(1,40000000)]:fixtures.append(fixture(100,1000,950,False,67,index=index,rateCount=count,rateValue=rate))
 for f10,f11 in [(1,0),(2,0),(0,1),(0,2)]:fixtures.append(fixture(100,1000,950,False,66,index=index,flag10=f10,flag11=f11))
 for args in [dict(controller50=1),dict(controller50=1,rowC7=1),dict(controller50=1,ownerCfgC4=1),dict(controller50=1,ownerCfgC4=1,controller3d5=1),dict(controller50=1,controller3b4=1),dict(controller50=1,controller3b4=1,controller3d5=1),dict(component334=1),dict(rank=0),dict(resourceGate=False),dict(actorType=1)]:fixtures.append(fixture(50,1000,950,False,66,index=index,**args))
regions=[('whole hero cooldown tick',0x2c47f20,0x340),('whole owner slot rate getter',0x368bf74,0x28),('whole native ready-state callback',0x2c47540,0x280),('whole config-id getter',0x2fabf84,0x58),('config row getter',0x2d2c1d8,8),('controller raw3d5 getter',0x3586cc0,8),('whole slot availability predicate',0x2fa95f8,0x50),('whole ordinary resource predicate',0x2c4be68,0x40),('native ready/progress event thunks',0x3942f8c,0x28)]
proof=dict(schemaVersion=1,scope='Original whole hero slots1/2/3 countdown with valid owner/SkillComponent, actual native rate and bounded actual ready callback; no target operations.',generator=dict(path='tools/extraction/build_native_hero_cooldown_tick.py',sha256=sha(Path(__file__).read_bytes())),harnessDefinition=dict(path=str(base.relative_to(ROOT)),sha256=sha(base.read_bytes()),function='fixture',oldPublishingCodeExecuted=False,transformedFunctionSha256=sha(source.encode())),
 helper=dict(path='src/native-hero-cooldown-tick.ts',sha256=sha((ROOT/'src/native-hero-cooldown-tick.ts').read_bytes())),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in [ROOT/'public/reference/native-combat/basic-attack-cd-state.json',ROOT/'public/reference/native-combat/flash-cooldown.json']],
 code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in regions],pointerFixups={hex(k):hex(rel[k])for k in [0x4ac6230,0x4b36130,0x4ac61a8,0x4ae9e38,0x4b5dfb0,0x4b5dfc0]},fixtures=fixtures,
 contract=dict(gates='CD10bit0 or any CD11 or Slot35ready returns before owner rate and decrement. CD10bit1 alone does not pause.',rate='Valid owner and SkillComponent select native368bf74: count[43c+4slot]>=1 uses rate[47c+4slot]; otherwise10000. EffectiveDelta=trunc(wrap32(rate*ActorDelta)/10000).',state='Native encodedROR19 remaining3c subtracts effectiveDelta with signed32 wrap. Result<=0 clamps0 and setsSlot35ready1 before ready-state callback. Equality reachesready; total40/cache44 remain untouched.',nonbasic='Slots1/2/3 send ready event501 or progress event481 with actual config getter, and never enter slot0 smart-overshoot storage.',readyCallback='Whole2c47540 computes separate ready-state flags from actorType, rawcontroller50/3b4/3d5, cfgC7/ownerCfgC4, component334slot, rank, resource predicate and supplied global availability gate. This callback does not undo already-written timer/Slot35.',rawNames='ActorRoot58 is actorType. Controller50==1 is retained raw; dead semantic identity is not proved here.'),
 emulation=dict(targetInvocations=0,timerArithmeticStubs=0,rateOutputStubs=0,completeOriginalReadyCallback=True,adapters=['Original prior timer memory harness definitions only, widened for matching owner/component/config handles.','Global UI/availability virtual returns explicit preparedboolean; resource+28null branch executes original availability code.','Final ready/progress/state notification endpoints only record native computed packets without mutation.','Prepared skill config IDs900001..900003 test original carrier/getter only; no selected hero/native skill installation claim.']),
 limits=['ActorDelta is explicit effective integer input to this method, not wallclock or outerdead/caller update scheduling.','No full cast readiness, animation/controller/command acceptance follows from Slot35 or separate ready-state flags.','Global availability callback and notification listeners remain explicit nonmutating prepared inputs; dynamic callbacks can change timers outside this profile.','No cooldown start/GetCD/cache refresh or actual active hero slot binding is claimed.'])
out=ROOT/'public/reference/native-combat/hero-cooldown-tick.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
