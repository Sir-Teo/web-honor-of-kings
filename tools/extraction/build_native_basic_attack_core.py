#!/usr/bin/env python3
"""Conditional basic-attack source join, offline ELF/AGE and ARM64 fixtures only."""
from pathlib import Path
import json,hashlib,struct,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REC/'angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
graphPath=ROOT/'public/reference/native-combat/skill-damage-types.json';graph=json.loads(graphPath.read_bytes());programs={x['key']:x for x in graph['programs']}
keys=['64ac7ba7961928ee','77a3d7c3c50ba5fe','9b5b2ef5a9c4f41a','08965380daffc8bb','0700422cf501f8d6']
selected=[]
for k in keys:
 x=programs[k];selected.append({**{n:x[n] for n in ['key','logicalPath','canonicalRawPath','sourceSha256','declaredDurationMs']},'tracks':[t for t in x['tracks'] if any(s in t['eventClass'] for s in ['SpawnBullet','MoveBullet','SkillCDTrigger','ChangeSkill','HitTrigger','StopTrack','SpawnObject','SetCollision'])]})
def code(name,a,n):
 b=data(a,n);return dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n))
# Execute unchanged native scalar and complete arrival predicate including its real callee.
def fixture(velocity,dt,dx,dz,dy=0):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x22cd000,0x1000),(0x2ef9000,0x1000)]:u.mem_map(a,n);u.mem_write(a,data(a,n))
 for a in [0x4ae0000,0x60000000,0x60010000,0x70000000,0x70010000]:u.mem_map(a,0x1000)
 u.mem_write(0x4ae0348,struct.pack('<Q',0x2ef91e4))
 def call(a,x0,x1):
  u.reg_write(UC_ARM64_REG_SP,0x70000f00);u.reg_write(UC_ARM64_REG_X30,0x70010000);u.reg_write(UC_ARM64_REG_X0,x0);u.reg_write(UC_ARM64_REG_X1,x1);u.emu_start(a,0x70010000,count=1000);return u.reg_read(UC_ARM64_REG_W0)
 raw=call(0x22cd560,dt,velocity);distance=struct.unpack('<i',struct.pack('<I',raw))[0]
 u.mem_write(0x60000100,struct.pack('<Q',0x60010000));u.mem_write(0x60000108,struct.pack('<I',0));u.mem_write(0x600000e8,struct.pack('<iii',dx,dy,dz))
 arrived=call(0x2ef944c,0x60000000,raw)
 return dict(velocityRaw=velocity,deltaActionMs=dt,directionRaw=dict(x=dx,y=dy,z=dz),distanceRaw=distance,arrivalCandidate=bool(arrived))
fixtures=[fixture(*v)for v in [(12000,33,396,0),(12000,33,397,0),(18000,66,1000,1000),(18000,66,1188,0),(18000,66,1189,0),(12000,0,0,0),(12000,33,396,0,1000000)]]
assert fixtures[0]['arrivalCandidate'] and not fixtures[1]['arrivalCandidate'] and fixtures[-1]['arrivalCandidate']
jump=REC/'basic-attack-runtime/static-provider-jump-table.bin';receipt=json.loads(jump.with_suffix('.bin.json').read_bytes());assert sha(jump.read_bytes())=='a1a10ed07750cc4e10c71f4889220a7673884042701cd8d525e23784e48897b1'
assert jump.read_bytes()[0]==7 and 0x2a1bd94+7*4==0x2a1bdb0
links={0x4ae0348:0x2ef91e4,0x4ac6090:0x2c466dc,0x46d9180:0x2a1c3ec,0x4aab5d8:0x2a1c388,0x4aab5f8:0x2a1c514,0x4aebca8:0x2fd1758,0x4a930e0:0x280c970,0x4772638:0x2fd0c80,0x4aebc88:0x2fd0c18}
for slot,target in links.items():assert rel[slot]==target,(hex(slot),hex(rel.get(slot,0)),hex(target))
ranges=[('MoveBulletFullTemplateConstructor',0x288f0f0,0x300),('ConstantVelocityDistance',0x22cd560,0x20),('DestinationActorMoveType0',0x2ef47c4,0x6d0),('RefreshResolvedDestination',0x2efaa7c,0x500),('DirectionAndStep',0x2ef2ff8,0x500),('ArrivalAndPositionWrite',0x2ef35c4,0x808),('ArrivalPredicate',0x2ef91e4,0x28c),('ReachedFlagWrite',0x2efb104,0x90),('ActorStaticProviderResetAndSwitch',0x2a1bd4c,0x100),('StaticDataReset',0x2c466dc,0x100),('HeroStaticCopyDelegate',0x2a1c388,0x64),('HeroStaticCopy',0x2a1c514,0x328),('Property18WrapperInitializer',0x2fd1008,0x2c),('PropertyInitCapPolicyForward',0x2fd0af0,0xb8),('PropertyCapResolver',0x2fd1758,0x94),('PropertyCapPolicyProducer',0x2fd0c18,0x74),('GenericBaseGrowth',0x2fcf17c,0x88)]
proof=dict(schemaVersion=1,codeVersion='12.1.1.6',authority='Retained AGE bytes, captured GameCore executable bytes and bounded already-captured runtime jump table; no target calls',codeImage=dict(path=str(p),sha256=sha(p.read_bytes())),originalRelativeRelocations=dict(imageSha256=sha((REC/'libGameCore-valid.so').read_bytes()),links=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()]),dependencies=[dict(url='/reference/native-combat/skill-damage-types.json',sha256=sha(graphPath.read_bytes())),dict(url='/reference/native-combat/projectile-integration.json',sha256=sha((ROOT/'public/reference/native-combat/projectile-integration.json').read_bytes())),dict(url='/reference/native-combat/basic-attack-cooldown.json',sha256=sha((ROOT/'public/reference/native-combat/basic-attack-cooldown.json').read_bytes()))],programs=selected,code=[code(*r)for r in ranges],fixtures=fixtures,
 ordinaryProjectiles=[dict(heroId=142,skillId=14200,releaseActionMs=200,childKey=keys[1],velocityRaw=12000,accelerationRaw=0,moveType=0,moveWindowMs=4950,destinationObjectId=1),dict(heroId=169,skillId=16900,releaseActionMs=200,childKey=keys[3],velocityRaw=18000,accelerationRaw=0,moveType=0,moveWindowMs=3000,destinationObjectId=1)],
 melee=dict(heroId=166,skillId=16600,hitWindowActionMs=[200,500],projectile=False,collisionRaw=dict(type=0,size=[3000,10000,4000]),qualification='Authored collision shape only; transformed candidate selection and hit dispatch remain separate.'),
 arithmetic=dict(distance='trunc(signed32(velocityRaw * deltaActionMs) / 1000)',direction='Destination-current signed32 vector, shared4334f84 signed-nearest integer norm step; caller supplies already-resolved same-tag points.',arrival='signed64(distanceRaw²) >= signed64(directionX² + directionZ²), inclusive, under fulltemplate MoveType0/b3DMotionfalse. Native ignores Y only in arrival predicate.',result='Prepared ordinary movement/arrival candidate before position receiver corrections. Arrival source sets reached flag; track-condition result propagation and HitTrigger dispatch not admitted by helper.'),
 heroStaticDynamicConfig=dict(providerVtable='0x46d9090',cacheMissFactorySlot='0x4b6c1d0',resetSlot='0x4ac6090',resetRva='0x2c466dc',resetWrite='0x2c46724 stur q0,[x0,#0x8c] clears +0x98',jumpTable=dict(path=str(jump),sha256=sha(jump.read_bytes()),receipt=receipt),actorType0Target='0x2a1bdb0',heroVirtualF0='0x2a1c3ec -> slot4aab5d8 -> 2a1c388 -> slot4aab5f8 -> 2a1c514',conclusion='Ordinary type0 hero cache-miss reset sets static+98 dynamicPropertyCfg to0; hero copy does not write it. Cached subsequent mutation remains excluded.',monsterDistinct='Monster copy writes this field; do not generalize type0 proof to minions.'),
 attackSpeed=dict(propertyId=18,baseFields='HeroCfg+84 -> static18; growth HeroCfg+80 -> static1c',calculator=1,dynamicPropertyCfgFreshOrdinaryHero=0,growthArithmetic='base + signed32(growth*(soulLevel-1))/10000 truncated towardzero, before total accumulators/outer getters',caps='virtual108 w7=1 selects cap policy; 2fd0af0 -> 2fd1758 loads actual lower/upper limits from caller policy. It is not an upper cap of1.',effectiveTotalAdmitted=False,remaining=['Selected per-owner cap policy produced by virtual118 ->2fd0c18 from GameDesk+400 context policy virtual getters plus static+86; property conversion map and optional callbacks/overrides/context modifiers must be joined or explicitly excluded.','No selected active basic slot/property18 total/soulLevel is captured. Whole cadence also includes animation/action speed, scheduler, request/cancel/target and cooldown gates.']),
 limits=['Ordinary initial root14200/16900 only. Strengthened169 A1B10 subprojectiles have12000 velocity plus50000 acceleration; specialA1B2 usesMoveType2. They are not admitted here.','Release200 is an authored AGE action-time tick, not wall-clock latency or an animation event measurement. ChangeSkill changes later basic IDs; repeated-action route not proved.','Resolved destination includes native actorpoint/height/coordinate policy. The helper accepts explicit resolved destination and restricts flat equalY/no coordinate-cell conversion/no runtime movement overrides.','Raw native travel is not simulation-space velocity; source display and sourceToSimulation mapping remain separate.','Position setter may apply collision/navigation/receiver behavior. Arrival does not itself admit damage dispatch.','No frameperiod, wholecadence or current runtime snapshot claim.'])
out=ROOT/'public/reference/native-combat/basic-attack-core.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(out,sha(out.read_bytes()))
