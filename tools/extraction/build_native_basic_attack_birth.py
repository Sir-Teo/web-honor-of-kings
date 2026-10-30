#!/usr/bin/env python3
"""Ordinary ranged basic SpawnObject requested pose; pure native host arithmetic, no target operations."""
from pathlib import Path
import json,struct,hashlib,sys
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered');O=R/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest()
sys.path.insert(0,str(REC/'angela-s3-particle-transform'));from core_code import data,dis,rel,p
G=json.loads((O/'skill-damage-types.json').read_bytes());cycle=json.loads((O/'basic-attack-cycle.json').read_bytes());profiles=[]
for hero,key,translation in[(142,'77a3d7c3c50ba5fe',[0,1000,0]),(169,'08965380daffc8bb',[0,1500,800])]:
 child=next(p for p in G['programs']if p['key']==key);spawn=next(t for t in child['tracks']if t['eventClass']=='AGE::SpawnObjectDuration');event=spawn['events'][0];props={p['name']:p['value']for p in event['properties']};assert props==dict(targetId=2,objectSpaceId=0,translation=translation,modifyScaling=True)
 roots=[]
 for step in cycle['steps']:
  if step['heroId']!=hero:continue
  release=next(e for e in step['releaseOrHitWindows']if e['eventClass']=='AGE::SpawnBulletTick');assert release['startMs']==200 and release['properties']['ActionName'].lower().endswith('/a1b1');roots.append(step['skillId'])
 profiles.append(dict(heroId=hero,familySkillId=hero*100,admittedRootIds=roots,childKey=key,childSourceSha256=child['sourceSha256'],spawnTrack=spawn,localTranslation=translation))
def run(a,vectors):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for addr,size in[(0x4334000,0x2000),(0x1000000,0x1000),(0x2000000,0x1000)]:u.mem_map(addr,size)
 for r,n in[(0x4334b1c,0x14c),(0x4334c68,0x14c)]:u.mem_write(r,data(r,n))
 for i,v in enumerate(vectors):ptr=0x1000000+i*0x40;u.mem_write(ptr,struct.pack('<3i',*v));u.reg_write(UC_ARM64_REG_X0+i,ptr)
 u.reg_write(UC_ARM64_REG_SP,0x2000800);u.reg_write(UC_ARM64_REG_X30,0x9000000);u.emu_start(a,0x9000000,count=1000)
 s=lambda n:struct.unpack('<i',struct.pack('<I',n&0xffffffff))[0];xy=u.reg_read(UC_ARM64_REG_X0);return[s(xy),s(xy>>32),s(u.reg_read(UC_ARM64_REG_X1))]
fixtures=[]
for profile in profiles:
 for forward in[[0,0,1000],[1000,0,0],[600,0,800],[-600,0,800],[716,0,698],[600,200,800]]:
  parent=[-29427,0,-24304];up=[0,1000,0];right=run(0x4334b1c,[up,forward]);position=run(0x4334c68,[profile['localTranslation'],right,up,forward,parent]);fixtures.append(dict(familySkillId=profile['familySkillId'],parentPositionAtEnterRaw=parent,parentForwardAtEnterRaw=forward,translation=profile['localTranslation'],rightRaw=right,requestedPositionRaw=position,requestedForwardRaw=forward))
assert fixtures[0]['requestedPositionRaw']==[-29427,1000,-24304]and fixtures[6]['requestedPositionRaw']==[-29427,1500,-23504]
assert fixtures[10]['requestedPositionRaw']==[-28854,1500,-23746]
links={0x4ad8df8:0x2e019f0,0x4bf02c8:0x4334b1c,0x4bf02f8:0x4334c68}
for a,b in links.items():assert rel[a]==b
ranges=[('SpawnTemplateOrdinaryDefaults',0x2892224,0x98),('SpawnObjectSpace0EnterResolve',0x2dfe158,0x3c),('SpawnContextOverrideGuard',0x2e019f0,0x88),('CurrentPhysicalTransformPoseAndAffine',0x2e01f68,0xd4),('DirectionCopyAndOptionalHeightGuard',0x2e02568,0xc0),('PureCross',0x4334b1c,0x14c),('PureAffine',0x4334c68,0x14c)]
code=[]
for name,a,n in ranges:
 b=data(a,n);code.append(dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n)))
proof=dict(schemaVersion=1,authority='Exact retained basic/cycle AGE records, selected native SpawnObject consumer/defaults and unchanged pure ARM64 affine fixtures. Conditional requested logical pose only.',codeVersion='12.1.1.6',codeSha256=sha(p.read_bytes()),dependencies=[dict(url='/reference/native-combat/'+n,sha256=sha((O/n).read_bytes()))for n in['basic-attack-cycle.json','angela-s1-spawn-space.json','angela-s1-spawn-context.json']],profiles=profiles,code=code,originalRelativeRelocations=[dict(slotRva=hex(a),targetRva=hex(b))for a,b in links.items()],fixtures=fixtures,
 defaults=dict(contextOverride1ea=False,modifyTranslation=True,modifyDirection=True,modifyScaling='Authoredtrue only affects separate scaling request, not this position affine.',bRotation=False,worldOffset=False,targetPosition=False,useSpawnPos=False,superTranslation=False,translationAlongNavMesh=False,translationToTarget=False,useSpaceActorBulletHeight=False,ignoreForwardY=False),
 requestedPose=dict(position='R=roundNative1000(cross([0,1000,0],F)); P+roundNative1000(tx*R+ty*U+tz*F), native32bitintermediates and componentwise source rounding.',forward='DefaultmodifyDirectiontrue copies selected objectSpace actor physicalforward atSpawnObjectEnter; bRotationfalse supplies no quaternion rotation.',sampleTime='The position helper resolves and reads current selected physicaltransform at actual SpawnObjectEnter/normalworker execution. It is not an unconditional rootrelease-time cached pose.',selector='ComponentA0 objectSpace0 resolved atEnter. Primaryphysicaltransform250 or indexed268 selector provides physicalpoint; helper reads itsvirtual98 position and stored90forward. Inputs must refer to the same source-resolved selection.',coordinate='Same integer cell0 admission only. No parent scaling or new normalization. HouYi localZ800 is an authored coefficient, not a promise of exactly800 Euclidean distance for arbitrary quantizedF.',birthNotMuzzle='These source records define logical actor2 requestedposition; particleprefab local transforms/render parent/muzzle bones are separate and no modelmuzzle offset is inferred.'),
 admission=['Selected current root is one of the pinned cycle roots AND ordinaryA1B1 action branch actually selected; strengthened/special/reflected/replaced paths excluded.','Original fresh child/context and actor0objectSpace, no customremap/recorded/target/world/random/height/nav overrides; standardfreshcontext1ea0 or actualobservedfalse.','Caller provides source-resolved current position and quantizedphysicalforward at actual SpawnObjectEnter, sameintegercell0.','DefaultmodifyTranslation/Direction retained, bRotationfalse and all shown positional defaults unchanged.','No receiver/collision/nav/creation correction is silently included.'],limits=['No current basic cast or live projectile pose observed.','Parentrootrelease/childinitialupdate scheduling and source forward changes beforeEnter remain caller-owned.','Direction copy is a raw integer vector, not a Unity world quaternion or derivedaim vector.','Requested pose is not proof of accepted physical receiver or finalrendered position.','Browser flatground projection/release-pose snapshot policy remains a separate explicit choice.'])
out=O/'basic-attack-birth.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
