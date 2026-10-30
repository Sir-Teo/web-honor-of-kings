#!/usr/bin/env python3
"""Guarded full360 Sector/Sphere source arithmetic; no target operations."""
import struct,json,hashlib,re
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
from types import SimpleNamespace
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference');R=REF/'recovered';sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text())
lib=R/'gamecore-live-executable/libGameCore-live-code.so';blob=lib.read_bytes();manifest=load(lib.parent/'manifest.json');assert sha(blob)==manifest['derivedSha256']
with lib.open('rb')as f:ss=[dict(s.header)for s in ELFFile(f).iter_segments()if s['p_type']=='PT_LOAD']
def data(a,n):
 s=next(s for s in ss if s['p_vaddr']<=a<a+n<=s['p_vaddr']+s['p_filesz']);o=s['p_offset']+a-s['p_vaddr'];return blob[o:o+n]
core=SimpleNamespace(data=data)
from unicorn import *
from unicorn.arm64_const import *
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
def region(a,n):
 lo=a&~4095;hi=(a+n+4095)&~4095
 for p in range(lo,hi,4096):
  if p not in pages:u.mem_map(p,4096);pages.add(p)
def put(a,f,*v):region(a,struct.calcsize(f));u.mem_write(a,struct.pack(f,*v))
def un(a,f):return struct.unpack(f,u.mem_read(a,struct.calcsize(f)))
for a,n in [(0x388dd84,0x2bc),(0x388e760,0x504),(0x3890a08,0x1ec),(0x4334eb8,0xcc),(0x434f9f0,0x280),(0x3ff1c24,0x20)]:region(a,n);u.mem_write(a,core.data(a,n))
# Selected source half-angle LUT row and exact index constant, retained with end rereads.
o=Path('/Users/teodev/Developer/hok-reference/recovered/hou-yi-s2-sector');put(0x4d51c40,'<i',40960000)
put(0x49b1870,'<QQ',0x40008000,0x40008008);put(0x40008000,'<QQ',0x40009000,0x4000a000);put(0x40009000+2046*4,'<i',31);put(0x4000a000+2046*4,'<i',-10000)
for a,n in [(0x102ba50,16)]:region(a,n);u.mem_write(a,core.data(a,n))
for a,p in [(0x4b50688,0x4000f000),(0x4b505f8,0x4000f000),(0x4b50a58,0x4000f004),(0x4bf13c8,0x434fc04),(0x4bca120,0x3ff1c24),(0x4bf0318,0x4334eb8),(0x4bf13a0,0x434f9f0),(0x4b51498,0x388dd84),(0x4b514a0,0x388de58),(0x4b514a8,0x388de84)]:put(a,'<Q',p)
region(0x40000000,0x20000);region(0x50000000,0x10000)
SECTOR=0x40000000;SPHERE=0x40001000;HANDLE=0x40002000;FORWARD=0x40003000;RETURN=0x4000ff00
for a in[0x4000f000,0x4000f004,RETURN]:u.mem_write(a,bytes.fromhex('c0035fd6'))
def hook(cpu,a,n,d):
 if a==0x4000f004:cpu.reg_write(UC_ARM64_REG_X0,cpu.reg_read(UC_ARM64_REG_X0)+0x48)
u.hook_add(UC_HOOK_CODE,hook)
def packet(a,p):put(a,'<iiiBB',*p,0,1)
def run(a,x0,x1=0,x2=0):
 for r,v in [(UC_ARM64_REG_X0,x0),(UC_ARM64_REG_X1,x1),(UC_ARM64_REG_X2,x2),(UC_ARM64_REG_LR,RETURN),(UC_ARM64_REG_SP,0x5000f000),(UC_ARM64_REG_FPCR,0)]:u.reg_write(r,v)
 u.emu_start(a,RETURN,count=100000);return u.reg_read(UC_ARM64_REG_X0)&1
fixtures=[];boundaryFixtures=[]
cases=[((0,0,0),0),((0,0,-1250),0),((0,0,-1250),1),((0,0,-1250),10),((0,0,-2500),0),((0,0,-2500),1),((0,0,-2500),10),((3350,0,0),350),((3349,0,0),350),((0,5350,0),350),((0,5349,0),350),((0,-5350,0),350),((0,-5349,0),350),((3100,5100,0),350),((1800,5000,0),350),((1750,5000,0),350),((0,0,3000),0),((0,0,2999),0),((0,0,1500),0),((0,0,1499),0),((0,0,-1499),0),((0,0,-1499),5),((9000,0,9000),350)]
for forward in [(0,0,1000),(1000,0,0),(600,0,800),(707,0,707),(-800,0,600),(-707,0,-707),(0,0,-1000),(-1000,0,0)]:
 for radius in [1500,3000]:
  u.mem_write(SECTOR,bytes(0x200));put(SECTOR+0x84,'<iiiii',radius,0,360,0,10000);put(SECTOR+0xa5,'<B',1);put(SECTOR+0xb5,'<B',1);packet(SECTOR+0x48,(0,0,0));packet(FORWARD,forward);run(0x3890a08,SECTOR,SECTOR+0x48,FORWARD)
  boundaries={'forwardRaw':list(forward),'boundary98':list(un(SECTOR+0x98,'<iii')),'boundaryA8':list(un(SECTOR+0xa8,'<iii'))}
  if radius==1500:boundaryFixtures.append(boundaries)
  for index,(p,r)in enumerate(cases):
   # A translated cell-free common frame is an independent input fixture.
   c=(12345,100,-9876)if index%2 else(0,0,0);target=tuple(a+b for a,b in zip(c,p));packet(SECTOR+0x48,c);packet(SPHERE+0x48,target);put(SPHERE+0x88,'<i',r);put(HANDLE,'<Q',SPHERE)
   overlap3d=run(0x388e760,SECTOR,HANDLE);overlap2d=run(0x388e9dc,SECTOR,HANDLE)
   fixtures.append({'sectorCenterRaw':list(c),'targetSphereCenterRaw':list(target),'forwardRaw':list(forward),'effectiveSectorRadiusRaw':radius,'effectiveSphereRadiusRaw':r,'overlap3D':bool(overlap3d),'overlap2D':bool(overlap2d)})
base=0x72faec6000;captures={}
for path in sorted(o.glob('*.bin')):
 if path.stem.endswith('-end'):continue
 b=path.read_bytes();receipt=load(path.with_suffix('.bin.json'));assert sha(b)==receipt['sha256']
 end=path.with_name(path.stem+'-end.bin')
 if end.exists():assert b==end.read_bytes()
 captures[path.stem]={'receipt':receipt,'bytesHex':b.hex(),'endRereadIdentical':end.exists()}
for name,a in [('sector-sphere3d-code',0x388e760),('sector-sphere2d-code',0x388e9dc),('sector-update-code',0x3890a08)]:assert bytes.fromhex(captures[name]['bytesHex'])==data(a,captures[name]['receipt']['length'])
assert struct.unpack('<i',bytes.fromhex(captures['sector-angle-index-constant']['bytesHex']))[0]==40960000
assert struct.unpack('<i',bytes.fromhex(captures['sector-sine2046']['bytesHex']))[0]==31
assert struct.unpack('<i',bytes.fromhex(captures['sector-cosine2046']['bytesHex']))[0]==-10000
assert struct.unpack('<4i',bytes.fromhex(captures['sector-template-default-quad']['bytesHex']))==(1000,0,500,160)
for name,want in [('sector-resolver-slot',0x22db804),('sector-factory-slot',0x39ca8c8),('sector-placement-slot',0x3a6e148),('sector-constructor-cell',0x388dadc),('sector-kind-slot',0x388dc98),('sector-update-slot',0x3890a08),('sector-sincos-slot',0x434fc04),('sector-angle-index-slot',0x3ff1c24),('sector-sqrt-slot',0x434f9f0),('sector-boundary-normalize-slot',0x4334eb8)]:assert struct.unpack('<Q',bytes.fromhex(captures[name]['bytesHex']))[0]-base==want
code=[];cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
for name,a,n in [('SetCollision template defaults',0x35e5700,0xf4),('common Duration template omitted2D initialization',0x3512b34,0x1d0),('ordinary shared3D shape dispatch',0x3886244,0x4c0),('Sector3D callback3',0x3e2a85c,0x10),('Sector2D callback3',0x3e2a86c,0x10),('Sphere3D delegatesSector',0x3889120,0xcc),('Sphere2D delegatesSector',0x38891f8,0xcc),('Sector requested factory/reuse',0x22db804,0x178),('Sector named constructor',0x388dadc,0x78),('Sector kind3',0x388dc98,8),('sector closestpoint',0x388dd84,0xd4),('Sector cross',0x388de58,0x2c),('Sector contains',0x388de84,0x1bc),('SectorSphere3D',0x388e760,0x270),('SectorSphere2D',0x388e9dc,0x288),('Sector ordinary update',0x3890a08,0x1ec),('native angle index',0x3ff1c24,0x20),('native sincos',0x434fc04,0x60),('inplace boundary normalize',0x4334eb8,0xcc),('integer sqrt',0x434f9f0,0x78)]:
 b=data(a,n);code.append({'name':name,'rva':hex(a),'length':n,'sha256':sha(b),'bytesHex':b.hex(),'instructions':[f'{i.address:x} {i.mnemonic} {i.op_str}'for i in cs.disasm(b,a)]})
deps={}
for name in ['hou-yi-s2','angela-s1-hit3d','angela-s1-hit2d','shape-installation-policy','movement-arithmetic','angela-s1-trajectory']:
 p=ROOT/'public/reference/native-combat'/(name+'.json');deps[name]={'url':'/reference/native-combat/'+name+'.json','sha256':sha(p.read_bytes())}
proof={'schemaVersion':1,'authority':'Original12.1.1.6 source-equal retained GameCore code + bounded fresh dispatch/LUT reads with end guards + host original update/intersection fixtures. No target invocation or selected battle collider claim.','dependencies':deps,'nativeImageSha256':manifest['derivedSha256'],'captures':captures,'code':code,'dispatch':{'omitted2DDefault':False,'defaultProof':'Template3512b34 zeroesq0. x12=template+1b4;3512cf4 storeszero8B atx12+f3=2a7..2ae. HouYi source omits bApplyIntersects2D2a7.','ordinary3D':'Source current target Sphere2/current triggerSector3; mask2bit3→callback3=3e2a85c→Spherevirtuale0=38891ec→slot4b50d70=3889120→Sectorvirtuald0=388e9d0→slot4b514f8=388e760. Both shape projectionbits3clear bypassoptionalprojectedroute.','otherShapes':'Only current valid installed Sector3/Sphere2 admitted. Source target ActorInfo/config alone does not prove current kind/radius.','reuse':'SetCollision eventtype2 requestskind3 via22db804; exactfactory39ca8c8→pool49e2ff0→3a6e158→3a6e148→constructor388dadc installs48f37b0; getter388dc98 returns3.'},'profile':{'radiiRaw':[1500,3000],'heightRaw':10000,'innerRadiusRaw':0,'degreeRaw':360,'rotationRaw':0,'omittedDefaults':'35e57a8 stores capturedq1(1000,0,500,160) attemplatecc..db, proving omittedSectorInnerRadiusd0=0. sturq0 at68 provesomittedPos0;stpq0at e0 proveszeroSector growths. Source overridesradius/height/degree/rotation explicitly.','shapeCenter':'Already updated current common-frame center; no offset/cell conversion performed.','boundaryConstruction':'3890a08 clampsdegree1..360, evaluatesdegree*314/36000 throughsource434fc04→3ff1c24;index=(40960000*113040/(36000*62832))&4095=2046. RetainedrowSin31/Cos−10000,bothdenominator10000; constructsroundedboundaryvectors theninplace4334eb8 normalizes1000.','sourceBoundaryForwardZ':{'boundary98':[3,0,-1000],'boundaryA8':[-3,0,-1000]},'tinyRearGapPreserved':True},'math':{'vertical':'Strictreject ifsphereY+R<=sectorY−(height>>1) orsphereY−R>=sectorY+(height>>1), allADD/SUB32. Ifcenteroutsideclosedheightinterval, reducedradialR=floorSqrt(signed32(R²−dy²)).','radial':'Signed32XZdifference,signed64wrapped sum squares. OuterboundstrictdistanceSquared<(sectorRadius+reducedR)²; innerbound>=max(innerRadius−reducedR,0)².','boundary':'Closestpoints on two normalized cached rays; dotclamped[0,radius*1000], signed64 componentproduct plus source signed500000 then trunc/1000000 andsigned32addition. Edge-distance<=signed32(originalSphereR²).','contains':'Degree>180 returnscrossLeft<=0 ORcrossRight>=0, withsigned32MUL/MADDwrap. Doesnotreplace360withcircle.','order':'vertical→radial→edgeA8→edge98→pointcontains. Native2D sibling excludesvertical and reducedradius; itisfixturecrosscheck,notselectedordinaryAfterglow.'},'boundaryFixtures':boundaryFixtures,'fixtures':fixtures,'emulation':{'hostOnly':True,'originalUpdateAndIntersection':True,'targetInvocations':0,'fpcr':0,'stubs':['Shape update/baseupdate no-op under explicit alreadyupdatedcenter/commonframe inputs.','Currentcenter returns caller-provided object48 initialized commonframe packet.'],'nativeNotStubbed':['Sin/cos andangleindex instructions consume exact retained selectedLUTrow.','Integer normalization/sqrt, closestpoint,cross,contains and3D/2D predicate runoriginalinstructions.']},'conditions':['Unchanged effectiveSector fieldsradius1500or3000,inner0,height10000,degree360,rotation0; later numericratio/shape mutation excluded.','Current valid installedSector3/Sphere2; dirtybit0/projectionbit3clear and initializedcommonframe packetd1.','Prepared horizontal approximately1000-basis forward and actual alreadyupdatedcenters/effectiveSphereradius.','Source-generated cached boundarybasis from retainedLUTrow; no floating rotation/re-normalization or circle approximation.'],'limits':['Collider installation validity/targetfilter/candidatebudget/hitacceptance/history/ageclock and source_cast remain independent.','LUTrow was read passively fromsameGameCoreprocess withendguards; activebattle/rootstate not observed.','No Game/shared renderer/UI changes.']}
out=ROOT/'public/reference/native-combat/hou-yi-s2-sector.json';out.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(out.read_bytes());module=ROOT/'src/native-hou-yi-s2-sector.ts';module.write_text(re.sub(r"sha256:'[0-9a-f]{64}'","sha256:'"+digest+"'",module.read_text(),count=1));print(out,digest,len(fixtures))
