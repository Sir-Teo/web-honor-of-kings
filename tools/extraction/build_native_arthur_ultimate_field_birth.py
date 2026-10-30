"""U1B1 SpawnObject3 ordinary birth, ignoreY and maskFFFF ground, host ARM only."""
import sys,json,struct,inspect
from pathlib import Path
from unicorn import *
from unicorn.arm64_const import *
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'));from core_code import rel
from native_navigation_stateless_oracle import create_oracle
O=ROOT/'public/reference/native-combat';U=json.loads((O/'arthur-16630.json').read_bytes());root=next(p for p in U['programs']if p['key']==U['profile']['rootProgramKey']);field=next(p for p in U['programs']if p['key']==U['profile']['fieldProgramKey']);rt=next(t for t in root['tracks']if t['index']==17);st=next(t for t in field['tracks']if t['index']==2);props={p['name']:p['value']for p in st['events'][0]['properties']};assert props==dict(targetId=3,objectSpaceId=0,translation=[0,0,1000],bOnGround=True,bIgnoreForwardYComponent=True)
assert rel[0x4ad8df8]==0x2e019f0 and rel[0x4a54c10]==0x2384c40 and rel[0x4b2c698]==0x35b3e24 and rel[0x4a54cc0]==0x2388848
# Selected positive primary registry/identity frame, full retained geometry.
oracle=create_oracle();c=inspect.getclosurevars(oracle).nonlocals;ic=inspect.getclosurevars(oracle.initial_query).nonlocals;u=c['u'];execute=c['execute'];B=c['BASE'];Q=c['putq'];W=c['putw'];q=c['q'];M=q(c['MR']);TRANS=q(M+0x228);VT=q(TRANS);INST=ic['INST'];NAV=B+0x191000;POINT=B+0x1e0200;WORLDPOINT=B+0x1e0000
AC=REF/'recovered/arthur-solo/ground-height-1029-ac';AD=REF/'recovered/arthur-solo/target-clock-1029-ad'
u.mem_write(TRANS,(AC/'primary-mesh-transform.bin').read_bytes());Q(TRANS,VT);Q(TRANS+0x78,WORLDPOINT);u.mem_write(WORLDPOINT,(AC/'primary-mesh-transform-world-point78.bin').read_bytes());Q(VT+0x90,0x389b244);Q(VT+0xa8,0x389b35c)
u.mem_write(NAV,(AD/'point-nav-holder.bin').read_bytes());Q(NAV+0x10,INST);W(NAV+0x18,2);Q(NAV+0x28,0);Q(NAV+0x40,0);W(INST+12,2)
entity=q(c['ENT']);eb=(AD/'host-entity-selection.bin').read_bytes();u.mem_write(entity,eb);W(c['ENT']+8,struct.unpack_from('<I',eb,12)[0])
nav=REF/'recovered/native-navigation';verts=list(struct.iter_unpack('<iii',(nav/'solo-primary-nodes-1028-k-b-vertices.bin').read_bytes()));nodes=(nav/'solo-primary-nodes-1028-k-b-nodes.bin').read_bytes();special=[]
for j in range(len(nodes)//68):
 ids=struct.unpack_from('<3I',nodes,j*68)
 if {verts[k][1]for k in ids}!={0}:special.append((j,ids))
points=[[-20000,37,-19000],[-16119,500,-15768]]
for j,ids in special:
 tri=[verts[k]for k in ids];points.append([int(sum(v[d]for v in tri)/3)if d!=1 else 150 for d in range(3)])
groundCalls=[]
def observe(uc,pc,size,_):
 if pc==0x35b3e24:groundCalls.append(dict(entry=hex(pc),includeMask=uc.reg_read(UC_ARM64_REG_W4),excludedFrameMask=uc.reg_read(UC_ARM64_REG_W5),secondaryMask=uc.reg_read(UC_ARM64_REG_W6)))
u.hook_add(UC_HOOK_CODE,observe)
def ground(p):
 u.mem_write(POINT,struct.pack('<iiiBBxx',*p,0,1));groundCalls.clear();execute(0x2384c40,[POINT,65535]);return dict(input=p,success=bool(u.reg_read(UC_ARM64_REG_W0)&1),output=list(struct.unpack('<iii',u.mem_read(POINT,12))),calls=groundCalls.copy())
groundFixtures=[]
for p in points:
 node=oracle.point_query(p,65535,0)
 if node is None:continue
 f=ground(p);assert f['success'];f.update(nodeIndex=node,triangle=[list(verts[k])for k in struct.unpack_from('<3I',nodes,node*68)]);groundFixtures.append(f)
assert any(f['output'][1]!=0 for f in groundFixtures)
# Entire source pose helper including real cross/affine/flatten-normalize/sqrt.
def pose(position,forward):
 v=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2e01000,0x3000),(0x4334000,0x2000),(0x434f000,0x1000),(0x4bf0000,0x2000),(0x4b52000,0x1000),(0x49b0000,0x1000),(0x200000,0x10000),(0x300000,0x10000),(0x100000,0x1000)]:v.mem_map(a,n)
 for a,n in[(0x2e019f0,0x1a70),(0x4334b1c,0x14c),(0x4334c68,0x1a0),(0x4334eb8,0xcc),(0x434f9f0,0x4c)]:v.mem_write(a,data(a,n))
 P=lambda a,x:v.mem_write(a,struct.pack('<Q',x));I=lambda a,x:v.mem_write(a,struct.pack('<I',x));F=lambda a,x:v.mem_write(a,struct.pack('<3iBB',*x,0,1));component=0x200000;template=0x201000;context=0x202000;actor=0x203000;transform=0x204000;out=0x205000;vt=0x206000
 P(component+0x10,template);P(component+0xd0,context);I(component+0xd8,9);I(context+0xc,9);P(context+0x130,actor);I(context+0x138,7);I(actor+0xc,7);P(actor+0x250,transform);P(component+0xa0,actor);I(component+0xa8,7);P(transform,vt);P(vt+0x98,0x100010);P(0x4b523f8,0x100010);v.mem_write(0x100010,bytes.fromhex('c0035fd6'))
 for slot,holder,vec in[(0x49b0438,0x207000,[0,1000,0]),(0x49b0000,0x207100,[0,0,0])]:P(slot,holder);P(holder,holder+32);F(holder+32,vec)
 for slot,addr in[(0x4bf02c8,0x4334b1c),(0x4bf02f8,0x4334c68),(0x4bf0318,0x4334eb8),(0x4bf13a0,0x434f9f0)]:P(slot,addr)
 F(transform+0x48,position);F(transform+0x90,forward);F(component+0x48,[0,0,1000]);F(out,[0,0,0]);F(out+32,[0,0,1000]);v.mem_write(template+0x152,b'\1');v.mem_write(template+0x156,b'\1');v.mem_write(template+0x17b,b'\1')
 def hook(uc,pc,n,_):
  if pc==0x100010:uc.reg_write(UC_ARM64_REG_X0,transform+0x48)
 v.hook_add(UC_HOOK_CODE,hook)
 for reg,x in[(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_X0,component),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_X2,out+32),(UC_ARM64_REG_X3,0),(UC_ARM64_REG_LR,0x100000)]:v.reg_write(reg,x)
 v.emu_start(0x2e019f0,0x100000,count=20000);assert v.reg_read(UC_ARM64_REG_PC)==0x100000
 return dict(sourcePositionRaw=position,sourceForwardRaw=forward,preGroundPositionRaw=list(struct.unpack('<3i',v.mem_read(out,12))),outputForwardRaw=list(struct.unpack('<3i',v.mem_read(out+32,12))))
poses=[pose([-20000,37,-20000],f)for f in[[0,0,1000],[1000,0,0],[716,0,698],[300,400,400],[300,-400,400],[0,1000,0],[0,-1000,0],[0,0,0],[3,4,4],[-3,4,-4]]]
assert poses[3]['preGroundPositionRaw']==[-19700,437,-19600]and poses[3]['outputForwardRaw']==[600,0,800]and poses[5]['outputForwardRaw']==[0,0,0]
# Original worker bOnGround branch; provider output mutation/boolean are explicit.
def worker(p,ok,after):
 v=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2dfe000,0x2000),(0x4a54000,4096),(0x100000,4096),(0x200000,0x10000),(0x300000,0x10000)]:v.mem_map(a,n)
 v.mem_write(0x2dfefac,data(0x2dfefac,0x6c));v.mem_write(0x100010,bytes.fromhex('c0035fd6'));v.mem_write(0x4a54c10,struct.pack('<Q',0x100010));v.mem_write(0x200000,struct.pack('<Q',0x201000));v.mem_write(0x201175,b'\1');v.mem_write(0x30f108,struct.pack('<iiiBB',*p,0,1));calls=[]
 def h(uc,pc,n,_):
  if pc==0x100010:
   ptr=uc.reg_read(UC_ARM64_REG_X0);calls.append(dict(input=list(struct.unpack('<iii',uc.mem_read(ptr,12))),mask=uc.reg_read(UC_ARM64_REG_W1)));uc.mem_write(ptr,struct.pack('<iii',*after));uc.reg_write(UC_ARM64_REG_W0,int(ok))
 v.hook_add(UC_HOOK_CODE,h);v.reg_write(UC_ARM64_REG_SP,0x30f000);v.reg_write(UC_ARM64_REG_X24,0x200000);v.reg_write(UC_ARM64_REG_X19,0x202000);v.emu_start(0x2dfefac,0x2dff018,count=1000)
 return dict(input=p,groundSuccess=ok,groundOutput=after,output=list(struct.unpack('<iii',v.mem_read(0x30f108,12))),calls=calls)
workers=[worker([-19700,437,-19600],True,[-19700,50,-19600]),worker([-19700,437,-19600],False,[-19700,999,-19600]),worker([-19700,-437,-19600],False,[-19700,-437,-19600])];assert workers[1]['output'][1]==0
ranges=[('SpawnObjectenter objectSpace0',0x2dfe14c,0x44),('Full pose helper',0x2e019f0,0x1a70),('OnGround worker after omittedparent−1',0x2dfef94,0xd4),('Ground-mutating wrapper',0x2384c40,0x178),('Ground registry selector',0x35b3e24,0x22c),('Flatten normalize',0x4334eb8,0xcc),('Integer sqrt',0x434f9f0,0x4c)]
proof=dict(schemaVersion=1,scope='Prepared U1B1 SpawnObject3 birth pose, integercell0, source-default context, positive frozenprimary maskFFFF ground; not actual actor allocation',rootSpawnTrack=rt,fieldSpawnTrack=st,dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['arthur-16630','angela-s1-spawn-space','angela-s1-spawn-context','arthur-prepared-ground']],relocations={hex(s):hex(rel[s])for s in[0x4ad8df8,0x4a54c10,0x4b2c698,0x4a54cc0,0x4bf0318,0x4bf13a0]},poseFixtures=poses,groundFixtures=groundFixtures,onGroundWorkerFixtures=workers,code=[dict(name=n,rva=hex(a),length=z,bytesHex=data(a,z).hex(),sha256=sha(data(a,z)))for n,a,z in ranges],contract=dict(context='Same SpawnBullet target0 rootexecutioncontext andordinary BulletContext copy keep source-default1eafalse; alternate/externallymodifiedcontexts unadmitted.',pose='Valid objectSpace0 Actionactor0 sourcephysicaltransform. LocaltranslationZ1000 consumes FULLrawforward beforeignoreY. Outputdirection copiesF; ifYnonzero, clearsY andnormalizes1000; purevertical→sourcezeroXYZ; originalYzero skipsnormalization.',ground='OmittedparentId−1 isinvalidparent, so workerbOnGround invokes2384c40(include65535). Successfulsourcewrapper modifiesY; falseforcesintegerY0. Positiveprimary frame0/fullcache queryuses65535/0,not129; triangleheight canbenonzero. Othermap/framefallbackunadmitted.',allocation='Returnsrequestedbirthposeonly; spawncreation/handlebind/collisionregistration/physicalreceiver/follow/rendering separate.'),emulation=dict(engine='OriginalARM64boundedofflineUnicorn',targetCalls=0,pose='Whole2e019f0+nativecross/affine/flattennormalize/sqrt; physicalgetterpointerprepared.',ground='Whole2384c40→35b3e24→actualfullcachedpointgrid/triangle→2388848; sourcefrozenregistryselection/identityprimaryframe/worldY0 prepared. No triangleheight stub.',worker='OriginalbOnGroundworkerbranch with explicit2384c40output/boolean verifiesfailurefallback. Integercell0only.'),limits=['No current native U1 field or runtime actor/controller context observed.','Actual SpawnBullet delivery/childstartup/SpawnObjectentry timing, generation-valid source and contextdefault admissions are caller obligations.','Frozenprimarynull meansunsupported, not provenallmapsfalse orY0 fallback.','World/renderparents,nonzero/floatcells,alternate indexedsourcefamilies andoverridecontext1ea are unadmitted.','Caller mustapply acceptedspawnpose to actualactor3 and independently admit collider/followlifecycle.'])
p=O/'arthur-ultimate-field-birth.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-arthur-ultimate-field-birth-profile.ts').write_text('export const NATIVE_ARTHUR_ULTIMATE_FIELD_BIRTH_SOURCE='+json.dumps(dict(url='/reference/native-combat/arthur-ultimate-field-birth.json',sha256=digest))+' as const;\n');print(digest,len(groundFixtures),sorted({f['output'][1]for f in groundFixtures}))
