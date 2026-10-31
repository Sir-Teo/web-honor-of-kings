#!/usr/bin/env python3
"""Flash radius-zero ordered search with real retained five-map geometry."""
from pathlib import Path
import hashlib,json,struct
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'tools/extraction';sha=lambda b:hashlib.sha256(b).hexdigest()
# Execute definitions/input setup only. Never run older builders' publishing code.
base=D/'build_native_arthur_five_map_core.py';text=base.read_text();ns={'__file__':str(base)};exec(compile(text[:text.index('pointProof=')],str(base),'exec'),ns)
pg=ns['pg'];u=pg['u'];B=pg['B']
sg={'__file__':str(D/'build_native_arthur_optimized_search.py'),'project':pg['fixture']}
s=Path(sg['__file__']).read_text();s=s[:s.index('fixtures=[fixture')]
a=s.index("   ok=mode!='none'");b=s.index('   calls.append(',a)
s=s[:a]+"   geometry=project(trial,center);ok=geometry['success'];result=geometry['positionRaw']\n"+s[b:]
s=s.replace('def fixture(current,requested,mode):',"ranges += [('Original default radius',0x237f980,0xe8),('Physics handle getter',0x3714104,8)]\ndef fixture(current,requested,mode):")
s=s.replace('0x49b0000,0x49b1000,','0x4a54000,0x49b0000,0x49b1000,')
s=s.replace('for a,v in slots.items():Q(a,v)',"slots.update({0x4a54b48:0x237f980,0x4b3bd90:0x3714104})\n for a,v in slots.items():Q(a,v)\n Q(A+0xa0,BASE+0x3800);W(BASE+0x3818,4000);W(BASE+0x381c,2000)")
s=s.replace('[H,R,C,S,2200,0]','[H,R,C,S,0,0]')
exec(compile(s,sg['__file__'],'exec'),sg)
from unicorn.arm64_const import UC_ARM64_REG_W0
fixtures=[]
def accepted(pt):
 ptr=B+0x702000;u.mem_write(ptr,struct.pack('<3iBB',*pt,0,1));pg['execute'](0x237f228,[pg['c']['ENT'],ptr,0]);return bool(u.reg_read(UC_ARM64_REG_W0)&1)
for current,requested in [([-13164,0,77],[-9164,0,77]),([-5164,0,77],[-9164,0,77]),([54000,0,0],[58000,0,0]),([-54000,0,0],[-58000,0,0]),([-13164,70,77],[-9164,70,77])]:
 assert accepted(current)and not accepted(requested)
 f=sg['fixture'](current,requested,'native-five-map-radius0');f['currentAccepted']=True;f['requestedAccepted']=False
 f['configuredRadiusRaw']=0;f['computedRadiusRaw']=1600;fixtures.append(f)
 print(requested,f['success'],f['result'],len(f['calls']),flush=True)
# Exact original controller and validator bindings, native computed provider outputs.
from core_code import data,dis,rel
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import *
def radius_leaf(current,requested):
 arm=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def write(a,b):
  for page in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if page not in pages:arm.mem_map(page,4096);pages.add(page)
  arm.mem_write(a,b)
 def q(a,v):write(a,struct.pack('<Q',v))
 def w(a,v):write(a,struct.pack('<I',v))
 for a,n in [(0x237f980,0xe8),(0x223e8e8,0x64),(0x3714104,8),(0x434f9f0,0x4c)]:write(a,data(a,n))
 for a in [0x100000,0x200000,0x201000,0x202000,0x203000,0x300000]:write(a,bytes(0x1000))
 owner,config,first,second=0x200000,0x201000,0x202000,0x203000
 q(0x4d6d438,owner);q(owner+0xa0,config);w(owner+0xa8,7);w(config+0xc,7);w(config+0x18,4000);w(config+0x1c,2000)
 for slot,target in [(0x4a43a88,0x223e8e8),(0x4b3bd90,0x3714104),(0x4bf13a0,0x434f9f0)]:q(slot,target)
 for a,v in [(first,current),(second,requested)]:write(a,struct.pack('<iiiBBH',*v,0,1,0))
 observed=[]
 def observe(uc,pc,size,extra):
  if pc==0x237fa34:observed.append(uc.reg_read(UC_ARM64_REG_W0))
 arm.hook_add(UC_HOOK_CODE,observe)
 for reg,value in [(UC_ARM64_REG_X0,first),(UC_ARM64_REG_X1,second),(UC_ARM64_REG_X30,0x100000),(UC_ARM64_REG_SP,0x300ff0)]:arm.reg_write(reg,value)
 arm.emu_start(0x237f980,0x100000,count=300)
 value=arm.reg_read(UC_ARM64_REG_W0);assert len(observed)==1
 assert value==min(2000,(observed[0]*4000)//10000)
 return dict(current=current,requested=requested,nativeIntegerXZDistance=observed[0],radiusRaw=value)
radiusFixtures=[]
for delta in [(0,0,0),(1,99,0),(2,0,0),(3,0,0),(3999,0,0),(4000,0,0),(4999,0,0),(5000,0,0),(5001,0,0),(2828,0,2828),(2999,0,4000),(3000,0,4000),(3001,0,4000),(-3999,-500,0)]:
 current=[111,77,-333];requested=[a+b for a,b in zip(current,delta)];radiusFixtures.append(radius_leaf(current,requested))
regions=[('whole zero-radius optimized controller',0x238096c,0x6a4),('whole point wrapper',0x237f228,0x100),('whole five-map point predicate',0x35b3570,0x23c),('whole projection provider',0x35b5654,0x46c),('default search radius',0x237f980,0xe8),('singleton getter nonzero branch',0x223e8e8,0x64),('integer square root',0x434f9f0,0x4c),('PhysicsStaticMembers handle getter',0x3714104,8),('Physics config initializer prefix',0x2baa6bc,0xdc),('PhysicsStaticMembers class getter',0x3dcb1fc,0x98),('PhysicsStaticMembers constructor',0x3dcb2b0,0x114),('singleton install Physics handle',0x37130ac,0x98)]
links={s:rel[s]for s in [0x4a54b08,0x4a54ba0,0x4b2c658,0x4b2c708,0x4a54b48,0x4b3bd90,0x4b6c8f8,0x49fd010,0x4bb7500]}
globalPath=Path('/Users/teodev/Developer/hok-reference/volume-0/d35a73e1a13e5716.bin');globalBytes=globalPath.read_bytes();globalRows=[dict(id=i,value=v,byteOffset=o,rawHex=globalBytes[o:o+8].hex(),sha256=sha(globalBytes[o:o+8]))for i,v,o in [(1407,4000,10920),(1408,2000,10928)]];assert all(struct.unpack_from('<Ii',globalBytes,r['byteOffset'])==(r['id'],r['value'])for r in globalRows)
proof=dict(schemaVersion=1,helper=dict(path='src/native-flash-optimized-search.ts',sha256=sha((ROOT/'src/native-flash-optimized-search.ts').read_bytes())),scalarOwner=dict(className='PhysicsStaticMembers',classNameRva='0x105b26e',classNameBytesHex=data(0x105b26e,21).hex(),singletonCellRva='0x4d6d438',handleOffset='0xa0',basisPointsOffset='0x18',maximumRawOffset='0x1c',runtimeObserved=False),globalTable=dict(key='d35a73e1a13e5716',sourceSha256=sha(globalBytes),rows=globalRows),scope='Original Flash radius0 search/point consumers with actual retained five-map geometry; no supplied projection output or ordinary wall-slide approximation.',policy=dict(configuredRadiusRaw=0,basisPoints=4000,maximumRadiusRaw=2000,computedRadiusRawFor4000XZ=1600,frame=0,initialized=True,entityMasks=[129,0,0],registryKeys=[0,5,6,13,14],componentAbsMax=100000,excludedFrameKeys=[],primaryGeometry='Chosen retained1132vertex/1323node/900cell source cache; no fresh all-cell equality claim.'),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in [ROOT/'public/reference/native-combat/flash-projection.json',ROOT/'public/reference/native-combat/flash-initial-target.json',ROOT/'public/reference/native-combat/basic-attack-amount.json',ROOT/'public/reference/native-combat/arthur-five-map-core.json',ROOT/'public/reference/native-combat/arthur-composed-search.json',ROOT/'src/native-flat-navigation-mesh-profile.ts',ROOT/'src/native-arthur-five-map-core.ts',base,D/'build_native_arthur_optimized_search.py']],pointerFixups={hex(k):hex(v)for k,v in links.items()},code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l))for n,a,l in regions],emulation=dict(targetInvocations=0,radiusLeaf=dict(completeOriginal237f980=True,originalSingletonGetterNonzero=True,originalHandleGetter=True,originalIntegerSqrt=True,calleeStubs=0,providerScalars=[4000,2000],fixtures=radiusFixtures),originalPointWrapper=True,originalSearchController=True,providerOutputStubs=0,actualRegistryMapCount=5,geometryProvider='Whole original35b5654 plus retained source grid/cell/triangle/segment/repair routines in separate Unicorn host engine',fixtures=fixtures),limits=['Zero authored radius selects original237f980; ordinary initialized scalar values require unchanged source global rows1407/1408 and successful2baa6bc initialization.','Five-map masks/frame/domain and current unchanged geometry must be admitted for a live consumer.','Point237f228 is not the earlier teleport world validator40fe138; they cannot substitute for each other.','Source optimized wrapper2388cfc height/fallback and later41017d0 world/height processing remain separate from selected search result.','No successful physical Flash cast, final position, wall crossing or repeated update cadence is claimed.'],generator=dict(path='tools/extraction/build_native_flash_optimized_search.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-optimized-search.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
