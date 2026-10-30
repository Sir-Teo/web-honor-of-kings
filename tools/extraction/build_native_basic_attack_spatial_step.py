#!/usr/bin/env python3
"""Bounded ordinary MoveType0 spatial request, offline original ARM64 fixtures."""
from pathlib import Path
import json,sys,struct,hashlib
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];O=R/'public/reference/native-combat';REC=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(REC/'angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
links={0x4bf0328:0x4334f84,0x4bf0318:0x4334eb8,0x4bf1390:0x434f938,0x4ae0338:0x2ef8e2c,0x4ae03e8:0x2efadb4,0x4ae03f8:0x2efae94}
for a,b in links.items():assert rel[a]==b
# Execute original pure vector rescale; caller's direction has already been resolved.
def native(direction,distance):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x4334000,0x2000),(0x434f000,0x1000),(0x4bf1000,0x1000),(0x1000000,0x1000),(0x2000000,0x1000)]:u.mem_map(a,n)
 for a,n in[(0x4334f84,0x140),(0x434f9f0,0x80)]:u.mem_write(a,data(a,n))
 u.mem_write(0x4bf13a0,struct.pack('<Q',0x434f9f0));u.mem_write(0x1000000,struct.pack('<3i',*direction));u.reg_write(UC_ARM64_REG_X0,0x1000000);u.reg_write(UC_ARM64_REG_W1,distance);u.reg_write(UC_ARM64_REG_SP,0x2000800);u.reg_write(UC_ARM64_REG_X30,0x9000000);u.emu_start(0x4334f84,0x9000000,count=10000)
 s=lambda n:struct.unpack('<i',struct.pack('<I',n&0xffffffff))[0];x=u.reg_read(UC_ARM64_REG_X0);return[s(x),s(x>>32),s(u.reg_read(UC_ARM64_REG_X1))]
fixtures=[]
for hero,velocity in[(142,12000),(169,18000)]:
 for origin,dest,dt in[([0,1500,800],[10000,2200,12000],66),([0,1000,0],[6000,0,8000],100),([0,1000,0],[0,5000,0],1),([0,1000,0],[30,9000,40],10),([0,1500,0],[-6000,300,8000],0)]:
  d=[b-a for a,b in zip(origin,dest)];length=velocity*dt//1000;arrival=length*length>=d[0]*d[0]+d[2]*d[2];disp=native(d,length);requested=dest if arrival else[a+b for a,b in zip(origin,disp)]
  fixtures.append(dict(skillId=hero*100,positionRaw=origin,resolvedDestinationRaw=dest,deltaActionMs=dt,directionRaw=d,distanceRaw=length,arrivalCandidate=arrival,originalRescaleDisplacementRaw=disp,requestedPositionRaw=requested))
code=[]
for name,a,n in [('gravity branch and complete XYZ request',0x2ef3838,0x194),('normal extraoffset and rebound guards',0x2ef3948,0x144),('separate negative-gravity branch',0x2ef3b5c,0xcc),('arrival predicate',0x2ef91e4,0x268),('destination refresh and adjustment admission',0x2efaa7c,0x418),('destination adjustment',0x2efae94,0x274),('inplace direction normalize',0x4334eb8,0xcc),('direction displacement',0x4334f84,0x140),('integer scale',0x434f938,0x6c),('extraoffset type selection',0x2ef8e2c,0xe0),('extraoffset zero return',0x2ef9034,0x28)]:
 b=data(a,n);code.append(dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n)))
proof=dict(schemaVersion=1,authority='Original retained12.1.1.6 native instructions and offline original ARM64 vector fixtures; conditional requested position only.',codeSha256=sha(p.read_bytes()),dependencies=[dict(url='/reference/native-combat/'+n,sha256=sha((O/n).read_bytes()))for n in['basic-attack-core.json','basic-attack-birth.json','projectile-integration.json']],sourceCode=code,originalRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],fixtures=fixtures,
 selectedBranch=dict(gravityRaw=0,moveType=0,b3DMotion=False,bIgnoreYDir=False,bTargetPrecisePosition=False,bUseTimeLapsePos=False,bCheckRebounce=False,extraOffset='MoveType0 returns the previously proven shared zero vector; receiver-side rotation updates are not part of requested position.'),
 arithmetic=dict(direction='Resolved destination minus current position, signed32 components, including Y.',arrival='Signed64 squared XZ direction compared inclusively with scalar distance squared; b3DMotionfalse only controls this predicate. On arrival request snaps to complete resolved destination including Y.',notArrived='Default gravity0 takes2ef38a8, rescales complete XYZ direction by integer norm and adds all three components. This is not independent linear height interpolation.',negativeGravity='Only negative gravity with a suitable unfinished heightcalculator enters2ef3b5c, zeroes directionY and adds separate height delta/nav processing. It is not selected by omitted gravity0.'),
 destinationProducer=dict(defaultAdmission='Gravity0 and omitted bTargetPrecisePositionfalse make2efadb4 returntrue, invoking2efae94.',rawFields='TargetActorRoot+b0 object+c0 and+d8, plusTargetActorRoot+380. Names/semantic units must be independently bound; no radius or height-name inference is promoted here.',operations='Starting target physical point; moving minus target vector withY0; normalize factor via49b1418; integer scale by target+b0+c0 /1000; addXYZ offset; add signed32(target+b0+d8 +targetActorRoot380) toY.',normalizationFactorDependency='/reference/native-combat/angela-s1-direction.json retains exact passive49b1418 value1000; no new active snapshot taken.',callerObligation='Helper requires already source-resolved destination after this producer, or another explicitly observed applicable destination. A target physical point alone is insufficient.'),
 limits=['Target field semantic/default/current values and accepted physical receiver are not closed by this stage.','Navigation/collision corrections, runtime overrides, alternate template modes, target invalidation and packed-cell conversion remain excluded.','Requested position is not proof of reached-flag dispatch, recipient acceptance, HP packet application, or active cast.','No current target read or mutation, no Game/UI edits.'])
out=O/'basic-attack-spatial-step.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
