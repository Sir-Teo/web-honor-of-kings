#!/usr/bin/env python3
"""Host-only ARM64 emulation of retained box/sphere2D and closest-point instructions."""
import hashlib,json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');out=root/'public/reference/native-combat';sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text());source=out/'angela-s1-hit2d.json';assert sha(source.read_bytes())=='558a0ab7f1b73532a38400edcefc64da7be6d8d466328694006f9d66c6dac513';collision=out/'angela-s1-collision.json';assert sha(collision.read_bytes())=='485378ccab6482c43d309ecd2d734b7eae7d5cc366a935c954f2b679027a7c5e';manifest=load(ref/'recovered/gamecore-live-executable/manifest.json');binary=ref/'recovered/gamecore-live-executable/libGameCore-live-code.so';assert sha(binary.read_bytes())==manifest['derivedSha256']
f=binary.open('rb');e=ELFFile(f);segments=[dict(s.header)for s in e.iter_segments()if s['p_type']=='PT_LOAD']
def read(a,l):
 s=next(s for s in segments if s['p_vaddr']<=a and a+l<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(l)
regions=[('box sphere2D predicate',0x3892e18,0x190),('box closest-point helper',0x38942b4,0x2dc),('ordinary box bound arithmetic',0x3891848,0x60)]
# All code bytes are copied from the pinned runtime image, never assembled/reimplemented.
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);u.mem_map(0x3891000,0x5000);u.mem_map(0x4b50000,0x2000);u.mem_map(0x100000,0x10000);u.mem_map(0x200000,0x10000);u.mem_map(0x300000,0x10000)
for _,a,l in regions:u.mem_write(a,read(a,l))
UPDATE=0x100000;CENTER=0x100010;RETURN=0x100030;BOX=0x200000;SPHERE=0x201000;HANDLE=0x202000;POINT=0x203000
for a in [UPDATE,CENTER,RETURN]:u.mem_write(a,bytes.fromhex('c0035fd6'))
u.mem_write(0x4b505f8,struct.pack('<Q',UPDATE));u.mem_write(0x4b50a58,struct.pack('<Q',CENTER));u.mem_write(0x4b51950,struct.pack('<Q',0x38942b4));calls=[];trace=[]
def hook(uc,a,size,user):
 trace.append(a);del trace[:-20]
 if a==UPDATE:calls.append('update-noop')
 elif a==CENTER:
  obj=uc.reg_read(UC_ARM64_REG_X0);assert obj in[BOX,SPHERE];uc.reg_write(UC_ARM64_REG_X0,obj+0x48);calls.append('current-center')
u.hook_add(UC_HOOK_CODE,hook)
def word(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
def packet(a,x,z):u.mem_write(a,struct.pack('<iiiBB',x,0,z,0,1))
def setup():
 u.mem_write(BOX,bytes(0x1000));u.mem_write(SPHERE,bytes(0x1000));u.mem_write(HANDLE,struct.pack('<Q',SPHERE));word(BOX+0x84,1500);word(BOX+0x88,8000);word(BOX+0x8c,1500);word(BOX+0x90,750);word(BOX+0x98,750);word(BOX+0x9c,5656);u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X30,RETURN)
setup();u.reg_write(UC_ARM64_REG_X19,BOX);u.emu_start(0x3891848,0x38918a8,count=1000);bound=struct.unpack('<i',u.mem_read(BOX+0x9c,4))[0];assert bound==5656
fixtures=[]
cases=[(0,0,0,0,0,1000,1),(0,0,850,0,0,1000,100),(0,0,851,0,0,1000,100),(0,0,810,830,0,1000,100),(0,0,811,830,0,1000,100),(10000,-20000,11000,-20000,600,800,100),(0,0,1100,0,707,707,100),(0,0,1161,0,707,707,100),(0,0,-1161,0,707,707,100),(0,0,700,700,600,800,0),(0,0,0,100000,600,800,100),(2147483600,-2147483600,-2147483600,2147483600,600,800,200),(0,0,2147483647,-2147483648,707,707,100),(0,0,50000,50000,600,800,2147483647)]
for angle in[(0,1000),(1000,0),(600,800),(707,707),(-800,600),(-707,-707)]:
 for x,z in [(749,749),(750,750),(751,751),(-1300,99),(1999,-777)]:cases.append((1234,-4321,1234+x,-4321+z,*angle,250))
for index,(bx,bz,sx,sz,fx,fz,radius)in enumerate(cases):
 setup();packet(BOX+0x48,bx,bz);packet(SPHERE+0x48,sx,sz);packet(BOX+0xa0,fz,-fx);packet(BOX+0xc0,fx,fz);word(SPHERE+0x88,radius);calls.clear();u.reg_write(UC_ARM64_REG_X0,BOX);u.reg_write(UC_ARM64_REG_X1,HANDLE);
 try:u.emu_start(0x3892e18,RETURN,count=10000)
 except Exception:print('hostfixture',index,'trace',[hex(a)for a in trace]);raise
 result=u.reg_read(UC_ARM64_REG_X0)&1;predicateCalls=list(calls)
 # Independent run of exact closest-point function, including cases rejected by its caller's bound.
 u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X30,RETURN);u.reg_write(UC_ARM64_REG_X0,BOX);u.reg_write(UC_ARM64_REG_X1,(sx&0xffffffff));u.reg_write(UC_ARM64_REG_X2,sz&0xffffffff);u.emu_start(0x38942b4,RETURN,count=10000);packed=u.reg_read(UC_ARM64_REG_X0);z=u.reg_read(UC_ARM64_REG_X1)&0xffffffff;cx=struct.unpack('<i',struct.pack('<I',packed&0xffffffff))[0];cz=struct.unpack('<i',struct.pack('<I',z))[0]
 fixtures.append({'index':index,'boxCenterRaw':{'x':bx,'z':bz},'rightAxisRaw':{'x':fz,'z':-fx},'forwardAxisRaw':{'x':fx,'z':fz},'sphereCenterRaw':{'x':sx,'z':sz},'effectiveSphereRadiusRaw':radius,'closestPointRaw':{'x':cx,'z':cz},'overlap2D':bool(result),'hostAccessorCalls':predicateCalls})
proof={'schemaVersion':1,'authority':'Host Unicorn execution of exact retained ARM64 code with caller-populated explicit geometry packets; not native process observation or target invocation.','dependencies':{'hit2d':{'url':'/reference/native-combat/angela-s1-hit2d.json','sha256':sha(source.read_bytes())},'collision':{'url':'/reference/native-combat/angela-s1-collision.json','sha256':sha(collision.read_bytes())}},'nativeImageSha256':manifest['derivedSha256'],'emulation':{'engine':'Unicorn ARM64','retainedCode':[{'name':n,'rva':hex(a),'length':l,'sha256':sha(read(a,l))}for n,a,l in regions],'stubs':{'update':'No-op: supplied geometry is already updated and ordinary.','currentCenter':'Returns object+48 caller-populated common-coordinate packet, flagd1; no coordinate conversion branch.','otherExternalCalls':'None permitted by supplied flags/code path. Unmapped calls fail emulation.'},'coordinatePackets':'Explicit signed32 XYZ, Y0, common frame bytec0 and initialized byted1. Axis packets have same flags.','observedOrdinarySourceBoxBoundRaw':bound,'nativeTargetCalls':0},'profile':{'halfWidthRaw':750,'halfDepthRaw':750,'fullHeightRaw':8000,'ordinaryBoundRaw':bound,'axisBasis':1000,'closestPointProductDivisor':1000000,'sourceConfiguredTargetRadiusUsed':False},'arithmetic':{'dot':'signed32 SUB for sphere-center, signed32 MUL/MADD sum, clamp to±750000.','projection':'For each component of eachaxis: signed64 axisComponent*clampedDot; add sign*500000 then signed truncation /1000000. Add each individually rounded contribution to center with signed32 wrapping.','distance':'Signed32 center differences, signed64 squared terms and signed64 wrapped sum; compare signed<=radiusSquared. Preserve native overflow behavior.','bound':'Signed32 add radius+5656; compare current horizontal center distanceSquared against signed64 squared bound before closestpoint. Bound5656 independently emulated from source full dimensions.','scope':'Current-position box/sphere2D predicate only. False result may fall through to native3D caller predicate; no full collision admission claim.'},'fixtures':fixtures,'conditions':['Caller supplies already-updated original ordinary sourcebox center and horizontal1000-basis axes, common frame and nativeinteger coordinates.','Rightaxis=(forward.z,-forward.x); approximatelynormalized integer axis, no browser floating rotation or re-normalization inside helper.','Caller separately admits sphere target family and effective radius; configured-source browser policy is a distinct explicit choice.','No later geometry modifier, special bit2 box update, CalcUpAxis or coordinate conversion branch.'],'limits':['No inferred sweep, cadence, target category, successful hit or finalnativeHP behavior.','Configured target radius and current native radius remain distinct. Tutorial shapes do not populate fixtures.','Full native3D fallback and other shape families remain outside the module.']}
p=out/'projectile-collision-helper.json';p.write_text(json.dumps(proof,indent=2)+'\n');digest=sha(p.read_bytes());profile=root/'src/native-projectile-collision-profile.ts';profile.write_text('// Generated host-instruction fixtures source. See docs/native-projectile-collision.md.\nexport const NATIVE_PROJECTILE_COLLISION_SOURCE = '+json.dumps({'url':'/reference/native-combat/projectile-collision-helper.json','sha256':digest,**proof['profile']},indent=2)+' as const;\n');print(p,digest,len(fixtures),'host-executedfixtures')
