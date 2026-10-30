#!/usr/bin/env python3
"""Original whole destination adjustment under prepared valid actor/asset handles."""
from pathlib import Path
import json,struct,sys,hashlib
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM
from unicorn.arm64_const import *
R=Path(__file__).resolve().parents[2];O=R/'public/reference/native-combat';REC=Path('/Users/teodev/Developer/hok-reference/recovered');sys.path.insert(0,str(REC/'angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
schemaPath=REC/'attack-actorinfo-schema/schemas.json';schema=json.loads(schemaPath.read_bytes());c=next(c for c in schema['classes']if c['name']=='CActorInfo');fields={x['name']:x['nativeFieldOffset']for x in c['members']};assert fields['iCollisionSize']==0xc0 and fields['iBulletHeight']==0xd8
factorProof=json.loads((O/'angela-s1-direction.json').read_bytes());assert factorProof['preparation']['normalizeFactor']==1000
# Full adjustment body and its actual integer math; selected physical position getter is an explicit prepared-input identity stub.
def fixture(moving,target,sizeX,height,offset):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2efa000,0x2000),(0x4334000,0x2000),(0x434f000,0x1000),(0x4bf0000,0x2000),(0x49b1000,0x1000),(0x4b52000,0x1000),(0x1000000,0x10000),(0x2000000,0x1000),(0x3000000,0x1000)]:u.mem_map(a,n)
 for a,n in[(0x2efae94,0x270),(0x4334eb8,0xcc),(0x434f938,0x6c),(0x434f9f0,0x80)]:u.mem_write(a,data(a,n))
 put=lambda a,fmt,*v:u.mem_write(a,struct.pack(fmt,*v))
 for a,v in[(0x4bf0318,0x4334eb8),(0x4bf1390,0x434f938),(0x4bf13a0,0x434f9f0),(0x4b523f8,0x3000000),(0x49b1418,0x1009000)]:put(a,'<Q',v)
 put(0x1009000,'<Q',0x1009010);put(0x1009010,'<i',1000);u.mem_write(0x3000000,bytes.fromhex('c0035fd6'))
 component=0x1000000;t=0x1001000;asset=0x1002000;m=0x1003000;pt=0x1004000;pm=0x1005000
 put(component+8,'<Q',t);put(component+0x10,'<I',1);put(component+0x20,'<Q',m);put(t+0xc,'<I',1);put(t+0xb0,'<Q',asset);put(t+0xb8,'<I',2);put(asset+0xc,'<I',2);put(asset+0xc0,'<i',sizeX);put(asset+0xd8,'<i',height);put(t+0x380,'<i',offset);put(t+0x250,'<Q',pt);put(m+0x250,'<Q',pm);put(pt,'<3iBB',*target,0,1);put(pm,'<3iBB',*moving,0,1)
 u.reg_write(UC_ARM64_REG_X0,component);u.reg_write(UC_ARM64_REG_W1,1);u.reg_write(UC_ARM64_REG_SP,0x2000800);u.reg_write(UC_ARM64_REG_X30,0x9000000);u.emu_start(0x2efae94,0x9000000,count=10000)
 return dict(movingPositionRaw=moving,targetPositionRaw=target,targetCollisionSizeXRaw=sizeX,targetBulletHeightRaw=height,targetActorRoot380Raw=offset,resolvedDestinationRaw=list(struct.unpack('<3i',u.mem_read(component+0x48,12))))
fixtures=[fixture(*x)for x in[([0,1500,0],[6000,0,8000],500,1200,0),([0,1000,0],[6000,200,8000],300,1500,250),([0,0,0],[0,400,0],500,1200,0),([10000,9000,0],[0,0,0],600,1000,-300),([-3333,1500,7777],[100,300,200],450,800,0),([0,0,0],[10000,0,0],0,1200,0)]]
code=[]
for name,a,n in [('destination adjustment admission',0x2efadb4,0xe0),('whole destination adjustment',0x2efae94,0x270),('inplace normalization',0x4334eb8,0xcc),('integer signed scale',0x434f938,0x6c),('ActorRoot constructor reset call',0x3875fb4,0x18),('ActorRoot reset height zero',0x3875c74,0x20)]:
 b=data(a,n);code.append(dict(name=name,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=dis(a,n)))
assert rel[0x4b4fe20]==0x3875574
proof=dict(schemaVersion=1,authority='Retained source/native reflection and whole original ARM64 destination body under explicit prepared physical point inputs; no target calls.',codeSha256=sha(p.read_bytes()),dependencies=[dict(url='/reference/native-combat/'+n,sha256=sha((O/n).read_bytes()))for n in['basic-attack-spatial-step.json','collision-resource-route.json','angela-s1-direction.json']],nativeActorInfoSchema=dict(sourcePath=str(schemaPath),sha256=sha(schemaPath.read_bytes()),className=c['name'],typeHash=c['typeHash'],selectedMembers=[x for x in c['members']if x['name']in['iCollisionSize','iBulletHeight']]),sourceCode=code,fixtures=fixtures,
 formula='D=(int32(moving.x−target.x),0,int32(moving.z−target.z)); N=inplaceNormalize4334eb8(D,1000); O=roundSigned64(N*iCollisionSize.x/1000); Q=target+O; Q.y=int32(Q.y+int32(iBulletHeight+ActorRoot380)).',
 qualifications=dict(size='iCollisionSize.x is used as the integer offset coefficient directly. No claim that this is current collider radius/diameter.',height='iBulletHeight is native CActorInfo+d8, distinct from managed CActorInfo+e8.',actorRoot380='Reset3875574 writes zero at3875c84; constructor calls this reset through4b4fe20 at3875fc8. This does not exclude subsequent writes or prove a current actor value. Caller must provide effective value or explicitly choose a no-vertical-effect browser policy.',getter='Fixture replaces selected physical position getter4b523f8 with identity on explicit prepared packet. Valid target/ActorInfo generation handles and primary248=0 physical-selector branch are seeded. Original caller instructions, normalization/sqrt, scaling and destination additions execute unchanged.',admission='Fulltemplate MoveType0/gravity0/bTargetPrecisePositionfalse, actual target and loaded CActorInfo valid, unchanged inputs for this call, current prepared integer samecell0 points; no target remap or coordinate conversion.'),limits=['No current native target or cast observed.','ActorRoot380 later producers/current value and selected effective ActorInfo field mutation remain independent.','No collision/nav receiver correction, arrival dispatch or HP admission.'])
out=O/'basic-attack-destination.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
