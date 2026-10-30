#!/usr/bin/env python3
"""Bounded organ protection tracking/counter/payload evidence; offline ARM64 only."""
from pathlib import Path
import json,hashlib,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');O=R/'public/reference/native-combat';sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
def stale(frames,now):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x2ce9000,4096);u.mem_map(0x1000000,8192);u.mem_write(0x2ce96a0,data(0x2ce96a0,0x48));u.mem_write(0x1000188,struct.pack('<Q',0x1001000));u.mem_write(0x10001a4,struct.pack('<I',len(frames)))
 for i,f in enumerate(frames):u.mem_write(0x1001000+i*40+0x20,struct.pack('<I',f))
 u.reg_write(UC_ARM64_REG_X20,0x1000000);u.reg_write(UC_ARM64_REG_W22,now);u.hook_add(UC_HOOK_CODE,lambda uc,a,n,d:uc.emu_stop()if a in[0x2ce96e8,0x2ce97c0]else None);u.emu_start(0x2ce96a0,0x2ce9fff,count=1000);n=u.reg_read(UC_ARM64_REG_W1)if frames else 0xffffffff;return dict(stamps=frames,frameIndex=now,oldestStaleIndex=None if n==0xffffffff else n)
def counter(before,enter):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x3dd1000,4096);u.mem_map(0x1000000,4096);a=0x3dd1b30 if enter else 0x3dd1d08;n=0x2c;u.mem_write(a,data(a,n));u.mem_write(0x10006d0,struct.pack('<i',before));u.reg_write(UC_ARM64_REG_X0,0x1000000);u.reg_write(UC_ARM64_REG_SP,0x1000f00);end=a+(0x2c if enter else 0x2c)
 # Stop before external defense effects or on the ordinary return path.
 u.emu_start(a,a+(0x2c if enter else 0x2c),count=100);after=struct.unpack('<i',u.mem_read(0x10006d0,4))[0]
 return dict(before=before,eventState=0 if enter else 2,after=after,boundaryEffects=before==0 if enter else after==0)
# Counter branch side effects are source-pinned separately; fixtures stop before external effects.
staleFixtures=[stale(f,n)for f,n in[([],10),([10,10],10),([8,9,10],10),([9,8,8],10),([0,1,2],10)]]
# Entry/leave prefix includes prologue stack stores; choose stop at first branch destination to avoid external effects.
counterFixtures=[]
for before,event in[(0,0),(1,0),(2,2),(1,2),(0,2),(2147483647,0)]:
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x3dd1000,4096);u.mem_map(0x1000000,4096);a=0x3dd1b30 if event==0 else 0x3dd1d08;u.mem_write(a,data(a,0x34));u.mem_write(0x10006d0,struct.pack('<i',before));u.reg_write(UC_ARM64_REG_X0,0x1000000);u.reg_write(UC_ARM64_REG_SP,0x1000f00)
 stop=0x3dd1b5c if event==0 and before==0 else 0x3dd1b4c if event==0 else 0x3dd1d34 if before==1 else 0x3dd1d24
 u.emu_start(a,stop,count=100);after=struct.unpack('<i',u.mem_read(0x10006d0,4))[0];counterFixtures.append(dict(before=before,eventState=event,after=after,boundaryEffects=(before==0 if event==0 else after==0)))
payloadFixtures=[]
for count,f8,clock,deadline,cap in[(0,0,100,0,9000),(1,0,100,0,9000),(0,1,100,0,9000),(0,0,100,100,9000),(0,0,101,100,9000),(0,0,100,0,6000),(1,0,100,0,500),(0,0,100,0,0)]:
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x3dd1000,0x2000),(0x49af000,4096),(0x1000000,0x8000)]:u.mem_map(a,n)
 u.mem_write(0x3dd1ff4,data(0x3dd1ff4,0xf0));put=lambda a,f,*v:u.mem_write(a,struct.pack(f,*v));controller=0x1000000;payload=0x1001000;row=0x1002000
 put(controller+0x6d0,'<i',count);put(controller+0x6d8,'<Q',row);put(payload+0xf8,'<i',f8);put(payload+0x15c,'<i',5);put(payload+0x18c,'<i',100)
 fields={0xac:11,0xb0:deadline,0xb4:22,0xb8:deadline,0xbc:1000,0xc0:2000,0xd8:5555,0xdc:cap}
 for o,v in fields.items():put(row+o,'<i',v)
 put(0x49afff0,'<Q',0x1003000);put(0x1003000,'<Q',0x1003100);put(0x1003100,'<Q',0x1004000);put(0x1004000+0x3a0,'<Q',0x1005000);put(0x1005000+0x80,'<I',clock)
 u.reg_write(UC_ARM64_REG_X19,payload);u.reg_write(UC_ARM64_REG_X20,controller);u.emu_start(0x3dd1ff4,0x3dd20e4,count=1000)
 payloadFixtures.append(dict(counter6d0=count,payloadF8=f8,logicalTimeMs=clock,block15c=5,reduction18c=100,row={hex(k):v for k,v in fields.items()},afterBlock15c=struct.unpack('<i',u.mem_read(payload+0x15c,4))[0],afterReduction18c=struct.unpack('<i',u.mem_read(payload+0x18c,4))[0]))
code=[]
ranges=[('Organ original candidate binding',0x3dce628,0x2f4),('Organ attackreach squared init',0x3dceaf4,0x70),('Organ update trigger scheduling',0x3dd105c,0x64),('actor insertion by camp',0x3dd7e54,0x64),('actor campchange lists',0x3dd6640,0xe0),('actor removal by camp',0x3dd84f0,0x20),('trigger constructor cadence',0x2ce717c,0x60),('trigger predicate/event/list binding',0x2ce7608,0x12c),('trigger modulo scan gate',0x2ce7d48,0x38),('trigger gated update',0x2ce7fa4,0x58),('bound candidate list route',0x2ce808c,0x5c),('generic candidate/filter/enter/stay',0x2ce927c,0x424),('one oldest stale leave and invalid prune',0x2ce96a0,0x1b4),('sorted ID tracking insertion',0x282a864,0x64),('organ alive view and 3D predicate',0x3dd28b0,0x214),('organ event subtype/counter dispatch',0x3dd2748,0x11c),('organ counter enter',0x3dd1b30,0x78),('organ counter leave',0x3dd1d08,0x70),('counter enter subtract defense58',0x2c2fa60,0x38),('organ zero counter and payload cap',0x3dd1ffc,0xec),('organ attacker eligibility',0x3dcde6c,0x8c),('special type1 attacker filter',0x22f12cc,0x6c)]
for name,a,n in ranges:
 b=data(a,n);code.append(dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n)))
structure=R/'public/reference/native-entities/structure-combat.json'
proof=dict(schemaVersion=1,authority='Retained original code and bounded original ARM64 oldest-stale/counter fixtures. Conditional source lifecycle, not an active protection-state observation.',codeSha256=sha(p.read_bytes()),dependencies=[dict(url='/reference/native-entities/structure-combat.json',sha256=sha(structure.read_bytes()))],sourceCode=code,staleFixtures=staleFixtures,counterFixtures=counterFixtures,payloadFixtures=payloadFixtures,
 lifecycle=dict(opponentList='CActorManager inserts/removes atmanager+2e0+actorCamp*48. BindingownerCamp1 selects90→camp2; ownerCamp2 selects48→camp1. Listcontainsallactorcategories,notonlyminions.',counterFilter='Event states0/2 affect6d0 onlyforActorType1 withvalidMonsterControler virtualf8 result1. SourceMonster static172=bMonsterType, all31selectedminions1. Otheractorsstilloccupytrackingentries andcanconsumeone-stale-leave budget.',initial='Organ init3dce90c zerosboth6d0/6d4. This doesnotprovepooledtriggertrackingmapempty; preparedfreshtrackingrequired.',cadence='Trigger constructorsets154=5 whenFrameSynchr58==66,otherwise10. Scan iff unsigned(frameIndex)%154==unsigned(ownerActorId)%154; rootframeclockindex5c notmilliseconds.',transitions='AcceptednewID sortedinsert→state0; trackedIDstamp=currentframe→state1. Aftercandidatepass onlyONEentrywithminimumstamp<currentframe isremoved→state2. TiesretainfirstascendingID. Invalidhandlesareprunedsilently afterward; helperexcludesinvalidhandles.',counter='State0 increments6d0 signed32; only0→1subtractsstaticNoEnemyDEF/RES fromproperty3/4flat58. State2 decrements; only1→0addsback. No underflow clamp.',radius='Predicateincludesexact3Dcenter squared distance<=effectivecached730.730 initializedfromnormalattackreach squared andupdatedlater; no colliderextent or XZ-only interpretation.',visibility='Bothcontrollersmustbevalid andstate50!=1. Globalmanager+358+310 selectsalternateview/nav branch; ordinaryzero branch rejects viewchecks modes0/4. Helperrequiresactualresolvedpredicate result, notsourcefieldname/nearestproxy.'),
 payload=dict(eligibility='Exceptownerorganstatic1ac==16, validattacker admittedforActorType0,ActorType4,orActorType1 whosecontroller virtual100==25. Normaltype1minionsarenotautomaticallyeligible.',counterZero='Addsrawrowd8 to18c whenever6d0==0. Positive rowdc capsfinal18c afteralltheseadditions, evenwhencounterpositive.',timeProtection='Ifpayloadf8==0: rowb0==0 orclock80<=rowb0 addsrowac to15c androwbc to18c. Additionallycounter0 and(rowb8==0 orclock80<=rowb8) addsrowb4 to15c androwc0 to18c. CounterZero d8 contribution isoutsidef8 guard.',remaining='Source rowc4 out-of-range block adds15c onlyoutsideeffective3Dreach. Allselectedsource structuresc4=0. Finalmin-damage14c/global362 andsurroundingpipeline remainseparate.'),limits=['Prepared complete validopponent list/currentpredicateacceptance andpersistenttracking arecallerinputs. No directnearest-minion shortcut.','Visibility/nav/actorinvalidity, poolreset/alltrackedinitialization, concretecurrenteffectiveattackreach andstatedispatchcallbacks remainseparate.','No Game/UI edits; no nativecalls/hooks/writes.'])
f=O/'organ-protection-lifecycle.json';f.write_text(json.dumps(proof,indent=2)+'\n');print(sha(f.read_bytes()))
