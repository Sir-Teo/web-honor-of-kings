#!/usr/bin/env python3
"""Retain selected3D fallback dispatch and host-execute exact box/sphere arithmetic only."""
import hashlib,json,struct
from pathlib import Path
from elftools.elf.elffile import ELFFile
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');rec=ref/'recovered';out=root/'public/reference/native-combat';base=0x72faec6000
sha=lambda b:hashlib.sha256(b).hexdigest();load=lambda p:json.loads(p.read_text())
manifest=load(rec/'gamecore-live-executable/manifest.json');binary=rec/'gamecore-live-executable/libGameCore-live-code.so';assert sha(binary.read_bytes())==manifest['derivedSha256'];f=binary.open('rb');elf=ELFFile(f);segments=[dict(s.header)for s in elf.iter_segments()if s['p_type']=='PT_LOAD'];rels={r['r_offset']:r['r_addend']for sec in elf.iter_sections()if sec.name=='.rela.dyn'for r in sec.iter_relocations()}
def read(a,l):
 s=next(s for s in segments if s['p_vaddr']<=a and a+l<=s['p_vaddr']+s['p_filesz']);f.seek(a-s['p_vaddr']+s['p_offset']);return f.read(l)
cs=Cs(CS_ARCH_ARM64,CS_MODE_LITTLE_ENDIAN);ranges=[]
for name,a,l in [('false2D common3D caller and optional projection argument',0x2f4ab2c,0x168),('3D entity entry, projection gating and handled-pair dispatch',0x3886244,0x2d0),('shared pair algorithm',0x3e2aa84,0xd0),('selected3D box callbackvirtualc0',0x3e2a7a4,0x10),('sphere3D box delegation trampoline',0x388903c,0xc),('sphere3D box delegation via boxvirtuald0',0x3888f70,0xa0),('box3D sphere trampoline',0x3892e0c,0xc),('box sphere3D current-position predicate',0x3892c64,0x1a8),('box fullXYZ closest point',0x3893eb4,0x400),('base shape constructor clears projection flag3',0x3884e0c,0x2c)]:
 b=read(a,l);ranges.append({'name':name,'rva':hex(a),'length':l,'sha256':sha(b),'instructions':[{'rva':hex(i.address),'mnemonic':i.mnemonic,'operands':i.op_str}for i in cs.disasm(b,a)]})
slots={0x4b50728:0x3886244,0x4bbb0c8:0x3e2aa84,0x48f3258:0x388903c,0x4b50d50:0x3888f70,0x48f3a88:0x3892e0c,0x4b517b0:0x3892c64,0x4b51940:0x3893eb4}
for a,value in slots.items():assert rels[a]==value
captures={}
for name in ['hit3d-dispatch-masks','hit3d-dispatch-callbacks']:
 p=rec/'angela-s1-collision'/(name+'.bin');receipt=load(p.with_suffix('.bin.json'));b=p.read_bytes();assert sha(b)==receipt['sha256'];captures[name]={'receipt':receipt,'hex':b.hex()}
masks=list(struct.unpack('<16I',bytes.fromhex(captures['hit3d-dispatch-masks']['hex'])));callbacks=[v-base if v else 0 for v in struct.unpack('<16Q',bytes.fromhex(captures['hit3d-dispatch-callbacks']['hex']))];assert masks[2]&(1<<1)and callbacks[1]==0x3e2a7a4
# Host-only fixture harness. No native target call, state write or actor creation.
u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
for a,n in[(0x3891000,0x5000),(0x4b50000,0x2000),(0x100000,0x10000),(0x200000,0x10000),(0x300000,0x10000)]:u.mem_map(a,n)
for a,l in[(0x3892c64,0x1a8),(0x3893eb4,0x400)]:u.mem_write(a,read(a,l))
UPDATE=0x100000;CENTER=0x100010;RETURN=0x100030;BOX=0x200000;SPHERE=0x201000;HANDLE=0x202000
for a in[UPDATE,CENTER,RETURN]:u.mem_write(a,bytes.fromhex('c0035fd6'))
u.mem_write(0x4b505f8,struct.pack('<Q',UPDATE));u.mem_write(0x4b50a58,struct.pack('<Q',CENTER));u.mem_write(0x4b51940,struct.pack('<Q',0x3893eb4));calls=[]
def hook(uc,a,size,user):
 if a==UPDATE:calls.append('update-noop')
 elif a==CENTER:
  obj=uc.reg_read(UC_ARM64_REG_X0);assert obj in[BOX,SPHERE];uc.reg_write(UC_ARM64_REG_X0,obj+0x48);calls.append('common-frame-center')
u.hook_add(UC_HOOK_CODE,hook)
def word(a,v):u.mem_write(a,struct.pack('<I',v&0xffffffff))
def packet(a,p):u.mem_write(a,struct.pack('<iiiBB',*p,0,1))
def setup():
 u.mem_write(BOX,bytes(0x1000));u.mem_write(SPHERE,bytes(0x1000));u.mem_write(HANDLE,struct.pack('<Q',SPHERE));word(BOX+0x90,750);word(BOX+0x94,4000);word(BOX+0x98,750);word(BOX+0x9c,5656)
def regs():u.reg_write(UC_ARM64_REG_SP,0x30fff0);u.reg_write(UC_ARM64_REG_X30,RETURN)
I=((1000,0,0),(0,1000,0),(0,0,1000));Y=((800,0,-600),(0,1000,0),(600,0,800));T=((600,800,0),(-800,600,0),(0,0,1000))
cases=[]
for axes in[I,Y,T]:
 for center in[(0,0,0),(1234,-4321,7890)]:
  for delta,radius in[((0,0,0),0),((850,0,0),100),((851,0,0),100),((0,4100,0),100),((0,4101,0),100),((810,4080,750),100),((811,4080,750),100),((0,10000,0),100),((1300,0,700),250)]:cases.append((axes,center,tuple(a+b for a,b in zip(center,delta)),radius))
cases.extend([(I,(2147483600,-2147483600,100),(-2147483600,2147483600,100),200),(Y,(0,0,0),(2147483647,-2147483648,2147483647),100),(I,(0,0,0),(50000,50000,50000),2147483647)])
fixtures=[]
def signed32(v):return struct.unpack('<i',struct.pack('<I',v&0xffffffff))[0]
for index,(axes,center,sphere,radius)in enumerate(cases):
 setup();packet(BOX+0x48,center);packet(SPHERE+0x48,sphere)
 for off,axis in zip([0xa0,0xb0,0xc0],axes):packet(BOX+off,axis)
 word(SPHERE+0x88,radius);regs();calls.clear();u.reg_write(UC_ARM64_REG_X0,BOX);u.reg_write(UC_ARM64_REG_X1,HANDLE);u.emu_start(0x3892c64,RETURN,count=20000);hit=bool(u.reg_read(UC_ARM64_REG_X0)&1);predicateCalls=list(calls)
 regs();u.reg_write(UC_ARM64_REG_X0,BOX);u.reg_write(UC_ARM64_REG_X1,(sphere[0]&0xffffffff)|((sphere[1]&0xffffffff)<<32));u.reg_write(UC_ARM64_REG_X2,sphere[2]&0xffffffff);u.emu_start(0x3893eb4,RETURN,count=20000);xy=u.reg_read(UC_ARM64_REG_X0);z=u.reg_read(UC_ARM64_REG_X1);point={'x':signed32(xy),'y':signed32(xy>>32),'z':signed32(z)}
 fixtures.append({'index':index,'boxCenterRaw':dict(zip('xyz',center)),'sphereCenterRaw':dict(zip('xyz',sphere)),'rightAxisRaw':dict(zip('xyz',axes[0])),'upAxisRaw':dict(zip('xyz',axes[1])),'forwardAxisRaw':dict(zip('xyz',axes[2])),'effectiveSphereRadiusRaw':radius,'closestPointRaw':point,'overlap3D':hit,'hostAccessorCalls':predicateCalls})
proof={'schemaVersion':1,'authority':'Retained source/caller instructions, relocation-validated virtual delegates, passive3D pair table receipts and host Unicorn replay. No native target invocation, cast, hit or installed-shape assumption.','dependencies':{name:{'url':'/reference/native-combat/'+name+'.json','sha256':sha((out/(name+'.json')).read_bytes())}for name in['angela-s1-hit2d','projectile-collision-helper','angela-s1-collision']},'nativeImage':{'sourceSha256':manifest['sourceSha256'],'derivedRuntimeSha256':manifest['derivedSha256']},'code':ranges,'slots':{hex(a):hex(v)for a,v in slots.items()},'captures':captures,'dispatch':{'false2D':'2f4ac88 branches to2f4ab2c; fallback resolves current candidate shape, passes current trigger handle to3886244. w2 is(component33a==0); no field semantic/default is invented.','projectionGuard':'3886294..639c has optional projected route whenw2bit0, global mode!=2 and either shape30bit3. Conditional exported helper requires both installed shape flagsbit3clear, so this branch is bypassed independent of unresolvedcomponent33a/globalmode.','shapeNumbering':'Selected AGE SetCollisionTick type0 constructs runtime VCollisionBox kind1. Runtime VCollisionSphere kind2 is a distinct admitted current target, never inferred from ActorInfo collision-type0/configured radius.','selected3DPair':'CandidateSpherekind2 and triggerBoxkind1 use mask2bit1→callback1=3e2a7a4→Spherevirtualc0=388903c→4b50d50=3888f70→Boxvirtuald0=3892e0c→4b517b0=3892c64. This supported pair is handled even when overlapfalse; no generic convex fallback then.','otherPairs':'Other current shape kinds, projected route, target-only-location/edge-check flags and coordinate conversion branches remain outside conditional helper.','masks':masks,'callbacks':[hex(x)if x else None for x in callbacks]},'profile':{'halfExtentsRaw':{'x':750,'y':4000,'z':750},'ordinaryBoundRaw':5656,'axisBasis':1000,'projectionDivisor':1000000,'installedTriggerKind':1,'installedTargetKind':2},'math':{'closestPoint':'Source current common-frame sphere center minus box center uses signed32 differences. Three signed32 dot products clamp to halfExtent*1000. Axis-component*clampedDot products are signed64, individually rounded with sign*500000 then truncation/1000000; each coordinate sums three projections plus center with signed32 wrapping.','broadBound':'Source centerXYZ distance uses signed32 differences and signed64 wrapped sum of three squares; reject when signed greater than signed64 square of signed32(radius+5656).','predicate':'Accept signed64 wrapped squared distance between sphere center and fullXYZ closest point <= signed64 radiusSquared. Tangency is inclusive.','2DRelationship':'For ordinary horizontal axes/common frame/nonoverflowing distance arithmetic,3D overlap implies the existing2D overlap. A failed2D result then staysfalse. Full native overflow cases and non-horizontal frames must not be simplified to that implication.'},'emulation':{'engine':'Unicorn ARM64','targetInvocations':0,'stubs':['Update no-op because explicit fixture geometry is already updated.','Center accessor returns caller-populated initialized common-frame packet atobject+48.'],'unhandledCalls':'Any unexpected coordinate conversion/external call is unmapped and fails execution.','retainedRegions':[{'rva':hex(a),'length':l,'sha256':sha(read(a,l))}for a,l in[(0x3892c64,0x1a8),(0x3893eb4,0x400)]]},'fixtures':fixtures,'conditions':['Caller separately admits currently installed runtimeBoxkind1 and Spherekind2; source/configured collision-type fields alone do not admit this helper.','Unchanged selected box half-extents750/4000/750 and cached bound5656, actual already-updated centers/axes supplied.','Both installed shape30bit3 flagsclear; no optional projection route. Update/dirty bit0 must also be clear for supplied cached geometry.','Native caller handles/generations must already be valid; the pure helper represents narrowphase geometry, not handle lifetime admission. All point/axis packets share initialized common coordinate frame. Effective radius is separately admitted, not inferred from ActorInfo radius.','No Game/UI integration, geometry installation, source scheduling, successful hit or HP result is claimed.']}
path=out/'angela-s1-hit3d.json';path.write_text(json.dumps(proof,indent=2)+'\n');small={'proofUrl':'/reference/native-combat/angela-s1-hit3d.json','proofSha256':sha(path.read_bytes()),**proof['profile']};(root/'src/native-projectile-collision-3d-profile.ts').write_text('// Generated conditional native3D predicate evidence profile.\nexport const NATIVE_PROJECTILE_COLLISION_3D_SOURCE = '+json.dumps(small,indent=2)+' as const;\n');print('hit3D',sha(path.read_bytes()),'hostfixtures',len(fixtures))
