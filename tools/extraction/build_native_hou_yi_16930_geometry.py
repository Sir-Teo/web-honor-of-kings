"""16930 own Box/Sphere geometry + caller source, offline originalARM only."""
import ast,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
from elftools.elf.elffile import ELFFile
from build_native_hou_yi_s2_slow import ROOT,REF,data,sha
O=ROOT/'public/reference/native-combat';flight=json.loads((O/'hou-yi-16930-flight.json').read_bytes());child=next(p for p in flight['programs']if p['key']=='9cef8032ce9a85d0');tracks=[t for t in child['tracks']if t['index']in[1,2,4,8,9,11]]
def props(t):return{p['name']:p['value']for p in t['events'][0]['properties']}
assert props(child['tracks'][2])==dict(targetId=2,type=0,Pos=[0,0,-500],Size=[3500,8000,3500]);assert props(child['tracks'][9])==dict(targetId=3,Radius=3500)
for t in[child['tracks'][4],child['tracks'][11]]:
 for event in t['events']:assert not any(p['name']=='bApplyIntersects2D'for p in event['properties'])
# Reuse ONLY existing selected hostfixture functions, not producers/imports.
def functions(path,names):
 tree=ast.parse((ROOT/'tools/extraction'/path).read_text());return[n for n in tree.body if isinstance(n,ast.FunctionDef)and n.name in names]
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a,n in[(0x3891000,0x5000),(0x4b50000,0x2000),(0x100000,0x10000),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
for a,n in[(0x3892c64,0x1a8),(0x3893eb4,0x400)]:u.mem_write(a,data(a,n))
BOX=0x200000;SPHERE=0x201000;HANDLE=0x202000;RETURN=0x100030;UPDATE=0x100000;CENTER=0x100010;read=data
for a in[RETURN,UPDATE,CENTER]:u.mem_write(a,bytes.fromhex('c0035fd6'))
u.mem_write(0x4b505f8,struct.pack('<Q',UPDATE));u.mem_write(0x4b50a58,struct.pack('<Q',CENTER));u.mem_write(0x4b51940,struct.pack('<Q',0x3893eb4))
def hook(uc,pc,n,_):
 if pc==CENTER:uc.reg_write(UC_ARM64_REG_X0,uc.reg_read(UC_ARM64_REG_X0)+0x48)
u.hook_add(UC_HOOK_CODE,hook)
def word(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
def packet(a,p):u.mem_write(a,struct.pack('<iiiBB',*p,0,1))
def setup():
 u.mem_write(BOX,bytes(4096));u.mem_write(SPHERE,bytes(4096));u.mem_write(HANDLE,struct.pack('<Q',SPHERE))
def regs():u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_LR,RETURN)
exec(compile(ast.Module(body=functions('native_arthur_box_fixtures.py',['dimensions','run']),type_ignores=[]),'existing-generic-host-fixtures','exec'),globals());box_run=run
exec(compile(ast.Module(body=functions('build_native_arthur_s2_combat.py',['sphere']),type_ignores=[]),'existing-generic-sphere-host-fixture','exec'),globals())
# Whole ordinary SpawnObject helper with explicit objectSpace actor2 resolved.
s=(ROOT/'tools/extraction/native_hou_yi_s1_sector_spawn_fixture.py').read_text();node=functions('native_hou_yi_s1_sector_spawn_fixture.py',['run'])[0];src=ast.get_source_segment(s,node).replace('def run(position,forward,direction):','def spawn(position,forward,direction,translation):').replace('V(c+0x48,[0,0,-250])','V(c+0x48,translation)');exec(src,globals())
size=(3500,8000,3500);axesList=[((1000,0,0),(0,1000,0),(0,0,1000)),((800,0,-600),(0,1000,0),(600,0,800)),((698,0,-716),(0,1000,0),(716,0,698))]
boxFixtures=[]
for axes in axesList:
 for center in[(0,0,0),(-20000,1200,-20000)]:
  for delta,r in[((0,0,0),0),((2150,0,0),400),((2151,0,0),400),((0,4400,0),400),((0,4401,0),400),((1990,4320,1750),400),((1991,4320,1750),400),((0,10000,0),500),((2400,0,2000),500)]:
   target=tuple(a+b for a,b in zip(center,delta));boxFixtures.append(box_run(size,axes,center,target,r))
assert all(f['halfExtentsRaw']==dict(x=1750,y=4000,z=1750)and f['boxBoundRaw']==5656 for f in boxFixtures)
sphereFixtures=[]
for center in[(0,1200,0),(-20000,1200,-20000)]:
 for delta in[(3900,0,0),(3901,0,0),(0,3900,0),(0,3901,0),(3500,2000,0),(2400,0,3200),(0,0,4000),(0,0,4001)]:
  for r in[400,500]:
   target=tuple(a+b for a,b in zip(center,delta));sphereFixtures.append(dict(centerRaw=center,targetCenterRaw=target,targetRadiusRaw=r,overlap3D=sphere(center,3500,target,r,3),overlap2D=sphere(center,3500,target,r,2)))
birthFixtures=[spawn([10000,1200,-10000],f,[0,0,0],[0,1200,0])for f in[[0,0,1000],[1000,0,0],[600,0,800]]];assert all(f['outputPositionRaw']==[10000,2400,-10000]for f in birthFixtures)
# Original query dimension selector: omittedfalse skips fast2D entirely.
def caller(optional2D,hit2D,hit3D):
 c=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in[(0x2f4a000,4096),(0x4b50000,4096),(0x100000,4096),(0x200000,0x10000)]:c.mem_map(a,n)
 c.mem_write(0x2f4ab24,data(0x2f4ab24,0x170));Q=lambda a,x:c.mem_write(a,struct.pack('<Q',x));Q(0x2000c8,0x201000);c.mem_write(0x2012a7,bytes([int(optional2D)]));Q(0x202000,0x203000);Q(0x2032f0,0x204000);Q(0x204068,0x205000)
 for slot,a in[(0x4b50728,0x100010),(0x4b50738,0x100020)]:Q(slot,a);c.mem_write(a,bytes.fromhex('c0035fd6'))
 calls=[]
 def h(uc,pc,n,_):
  if pc in[0x100010,0x100020]:calls.append('3D'if pc==0x100010 else'2D');uc.reg_write(UC_ARM64_REG_W0,int(hit3D if pc==0x100010 else hit2D))
 c.hook_add(UC_HOOK_CODE,h);c.reg_write(UC_ARM64_REG_X20,0x200000);c.reg_write(UC_ARM64_REG_X21,0x202000);c.reg_write(UC_ARM64_REG_X19,0x206000);c.emu_start(0x2f4ab24,0x2f4aa00,count=500)
 return dict(optional2D=optional2D,provided2D=hit2D,provided3D=hit3D,calls=calls,result=bool(c.reg_read(UC_ARM64_REG_W0)&1))
callerFixtures=[caller(flag,a,b)for flag in[False,True]for a in[False,True]for b in[False,True]];assert all(f['calls']==['3D']and f['result']==f['provided3D']for f in callerFixtures if not f['optional2D'])
# Full nativeboxupdate with real center/axes arithmetic; frameprovider explicit.
with(REF/'recovered/libGameCore-valid.so').open('rb')as f:
 e=ELFFile(f);want={0x4b50688,0x4b516c0,0x4b50a18,0x4b50a38,0x4b50a68,0x4b50a98,0x4bf02c8,0x4bf02f8,0x4bf0318,0x4bf13a0};rel={a:c for a,b,c in struct.iter_unpack('<QQq',e.get_section_by_name('.rela.dyn').data())if a in want}
def pose(p,f,frameAccepted):
 c=Uc(UC_ARCH_ARM64,UC_MODE_ARM);ranges=[(0x38917fc,0x100),(0x3891040,0x500),(0x38858a8,0x1f0),(0x3886f80,0x150),(0x4334b1c,0x14c),(0x4334c68,0x1a0),(0x4334eb8,0xcc),(0x434f9f0,0x4c)]
 pages={pg for a,n in ranges for pg in range(a&~4095,(a+n+4095)&~4095,4096)}|{a&~4095 for a in rel}|{0x4bf8000,0x49b0000,0x4a54000,0x100000}
 for pg in pages:c.mem_map(pg,4096)
 c.mem_map(0x200000,0x10000);c.mem_map(0x300000,0x10000)
 for a,n in ranges:c.mem_write(a,data(a,n))
 Q=lambda a,x:c.mem_write(a,struct.pack('<Q',x));W=lambda a,x:c.mem_write(a,struct.pack('<I',x));V=lambda a,x:c.mem_write(a,struct.pack('<iiiBB',*x,0,1));S=0x200000;VT=0x201000;P=0x202000;F=0x203000;CACHE=0x204000;UP=0x205000;ZERO=0x206000
 for a,v in rel.items():Q(a,v)
 Q(S,VT);Q(VT+0x1f0,0x100010);Q(S+0x48,CACHE);V(S+0x38,[0,0,-500]);V(S+0xb0,[0,1000,0]);V(P,p);V(F,f);V(UP,[0,1000,0]);V(ZERO,[0,0,0]);Q(0x4bf80d8,UP);Q(0x49b0038,0x207000);Q(0x207000,ZERO)
 for off,v in zip([0x84,0x88,0x8c],size):W(S+off,v)
 Q(0x4a54c50,0x100020)
 for a in[0x100010,0x100020]:c.mem_write(a,bytes.fromhex('c0035fd6'))
 frame=[]
 def h(uc,pc,n,_):
  if pc==0x100020:
   inp=uc.reg_read(UC_ARM64_REG_X0);out=uc.reg_read(UC_ARM64_REG_X2);frame.append(list(struct.unpack('<iii',uc.mem_read(inp,12))));uc.mem_write(out,bytes(uc.mem_read(inp,14)));uc.mem_write(uc.reg_read(UC_ARM64_REG_X1),b'\0');uc.reg_write(UC_ARM64_REG_W0,int(frameAccepted))
 c.hook_add(UC_HOOK_CODE,h)
 for reg,v in[(UC_ARM64_REG_X0,S),(UC_ARM64_REG_X1,P),(UC_ARM64_REG_X2,F),(UC_ARM64_REG_SP,0x30fff0),(UC_ARM64_REG_LR,0x100000)]:c.reg_write(reg,v)
 
 try:c.emu_start(0x38917fc,0x100000,count=5000)
 except UcError:
  print("POSEPC",hex(c.reg_read(UC_ARM64_REG_PC)));raise
 assert c.reg_read(UC_ARM64_REG_PC)==0x100000
 return dict(actor2PositionRaw=p,actor2ForwardRaw=f,centerFrameProviderAccepted=frameAccepted,centerFrameProviderInputs=frame,boxCenterRaw=list(struct.unpack('<iii',c.mem_read(CACHE,12))),rightAxisRaw=list(struct.unpack('<iii',c.mem_read(S+0xa0,12))),upAxisRaw=list(struct.unpack('<iii',c.mem_read(S+0xb0,12))),forwardAxisRaw=list(struct.unpack('<iii',c.mem_read(S+0xc0,12))),halfExtentsRaw=list(struct.unpack('<iii',c.mem_read(S+0x90,12))),boundRaw=struct.unpack('<i',c.mem_read(S+0x9c,4))[0],flagsAfter=c.mem_read(S+0x30,1)[0])
poseFixtures=[pose([-20000,1200,-20000],f,accepted)for f in[[0,0,1000],[1000,0,0],[600,0,800],[716,0,698],[600,0,799]]for accepted in[False,True]]
proof=dict(schemaVersion=1,scope='16930 source-qualified flightBox1/Sphere2 and burstSphere2/Sphere2 current-position leaves; no broadphase/filter/lifecycle inference',sourceTracks=tracks,profile=dict(skillId=16930,flightFullSize=[3500,8000,3500],flightHalfExtents=[1750,4000,1750],flightBound5656=True,flightLocalCenter=[0,0,-500],burstActor3ObjectSpace=2,burstBirthTranslation=[0,1200,0],burstRadius=3500,omittedHitApply2DFalse=True,omittedBurstSetCollisionType1=True),dependencies=[dict(url='/reference/native-combat/'+n+'.json',sha256=sha((O/(n+'.json')).read_bytes()))for n in['hou-yi-16930-flight','shape-installation-policy','angela-s1-hit3d','arthur-query-box','arthur-s2-combat','actor-collision-config','angela-s1-spawn-space','angela-s1-spawn-context']],boxFixtures=boxFixtures,sphereFixtures=sphereFixtures,birthFixtures=birthFixtures,callerFixtures=callerFixtures,poseFixtures=poseFixtures,code=[dict(name=n,rva=hex(a),length=z,bytesHex=data(a,z).hex(),sha256=sha(data(a,z)))for n,a,z in[('SetCollision template omittedtype andflags',0x35e5700,0xf4),('HitDuration omitted2Dfalse constructor',0x3512b34,0x1d0),('Exactdimension caller',0x2f4ab24,0x170),('WholeordinaryBoxupdate/bound',0x38917fc,0x100),('OrdinaryBoxaxes',0x3891040,0x500),('Shapeaffinecenter andframeprovider',0x38858a8,0x1f0),('OriginalBoxSphere3D',0x3892c64,0x1a8),('OriginalBoxClosestXYZ',0x3893eb4,0x400),('OriginalSphereSphere3D',0x3888da0,0xe4)]],findings=['EachflightHitDuration eventandburstHitDuration omitbApplyIntersects2D; originalconstructorfalse directlyselects3D. Optionaltrue controlfixturesprovefast2D can shortcircuit orfallback, butisnotselectedsource.', 'FlightSetCollisiontype0→Box1 withfull3500/8000/3500, half1750/4000/1750; originalmaxhalf4000≥3001 multiplies1414/1000→bound5656.', 'OrdinaryBoxupdatebit2clear/CalcUpAxisfalse copiesrawforward, retainsup1000Y andcross(up,F)right. ItsnonzeroZlocalcenter usesflat normalizedF andaffine−500, thenactualframeprovider result/fallback.', 'Exportedpose requiresactualcenterframeprovider preservesaffinepoint/commonframe0; providerchangedpoint/projectedframesunadmitted. No implicitidentity forunknownprovider.', 'BurstSetCollisiontypeomittedconstructor1→Sphere2,3500radius; sourceSpawnActor3 resolvesobjectSpace2 actualactor2 andordinarylocalY1200. Birthsnapshotisnotalwaysfollowingcaster orflightcurrentpose.', 'SphereSphere3D useswrappedXYZdifferences, signed64wrapped sum andsquare ofADDW radiusSum; tangencyinclusive. Itisnot a2Dcircle.', 'Target142/166/169 and31lane sourceprofiles allhaveXZlocalcenter0; selectedconfiguredSpherepolicy addslocalY anduseschosenradius400/500etc. Actualnativeinstallation remainsunproved.', 'Overlaprequest !=acceptedcandidate !=publishedHitTriggerresult !=successfulcombine/hurt.'],emulation=dict(targetCalls=0,engine='BoundedofflineoriginalARM64Unicorn',box='Originalsize/bound+wholepredicate+closestpoint, withalreadyupdatedgeometry accessor/update adapters.',sphere='Whole3Dand2D sphere predicates withexplicitcleancommonframe centers/radii.',pose='WholeBoxupdate+nativecenter/axes/cross/affine/normalize/sqrt; explicitresolvedframeproviderfalseortrueunchanged, postupdatecallbacknonmutating.',birth='WholeordinarySpawnObjectpositionhelper withresolvedobjectSpaceactor2/currentpose andoverride1eafalse.',caller='Original2Dflagdecision+actualslotcallsrecorded. No targetenumeration orhitfilters.'),limits=['Currentpose/forward/shapehandle/generation/owner/entity/frame must be supplied by actual or explicitlychosenpreparedproviders.','Dirtybit0/projectionbit3clear, Boxbit2clear/CalcUpAxisfalse, no ratio/growth/mutation andcurrentcachearithmetic required.','No sweptvolume,ray,circle,screenradius,broadphase,targetbudget/order/category/vision/generation/globalresultclaim.','Burstactualconditionalentry clock andStopTrack/removal/followlifecycle remainparent-adapterobligations.','No Game/oldproof/nativeUI/livecalls/hooks/writes modifications.'])
p=O/'hou-yi-16930-geometry.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());(ROOT/'src/native-hou-yi-16930-geometry-profile.ts').write_text('export const NATIVE_HOU_YI_16930_GEOMETRY_SOURCE='+json.dumps(dict(url='/reference/native-combat/hou-yi-16930-geometry.json',sha256=digest))+' as const;\n');print(digest,len(boxFixtures),len(sphereFixtures),len(poseFixtures))
