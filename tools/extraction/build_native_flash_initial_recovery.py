from pathlib import Path
import sys,struct,json,inspect
D=Path(__file__).resolve().parent;p=D/'build_native_arthur_five_map_core.py';s=p.read_text();ns={'__file__':str(p)};exec(compile(s[:s.index('pointProof=')],str(p),'exec'),ns)
pg=ns['pg'];u=pg['u'];B=pg['B'];Q=pg['Q'];W=pg['W'];q=pg['q'];ENT=pg['c']['ENT'];WORLD=B+0x190000;entity=q(ENT)
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data,rel
from unicorn.arm64_const import *
from unicorn import UC_HOOK_CODE,UC_HOOK_MEM_INVALID
REF=Path('/Users/teodev/Developer/hok-reference/recovered');AC=REF/'arthur-solo/ground-height-1029-ac'
# Install the same admitted original height receiver/cache as ground proof.
TRANS=q(pg['M']+0x228);VT=q(TRANS);u.mem_write(TRANS,(AC/'primary-mesh-transform.bin').read_bytes());Q(TRANS,VT);Q(TRANS+0x78,B+0x810000);u.mem_write(B+0x810000,(AC/'primary-mesh-transform-world-point78.bin').read_bytes());Q(VT+0x90,0x389b244);Q(VT+0xa8,0x389b35c)
def ensure(a,b):
 for p in range(a&~4095,(a+len(b)+4095)&~4095,4096):
  if not any(lo<=p<=hi for lo,hi,_ in u.mem_regions()):
   u.mem_map(p,4096)
   try:u.mem_write(p,data(p,4096))
   except Exception:pass
   for slot,target in rel.items():
    if slot&~4095==p:u.mem_write(slot,struct.pack('<Q',target))
 u.mem_write(a,b)
for a,n in [(0x2388cfc,0x354),(0x2385b30,0x194),(0x238096c,0x6a4),(0x237f980,0xe8),(0x434fc04,0x60),(0x3ff1c24,0x20),(0x4334f84,0xd8),(0x434f9f0,0x4c)]:ensure(a,data(a,n))
for slot in [0x4a54c68,0x4a54ba0,0x4a54b08,0x4a54bc8,0x4a54b48,0x4b3bd90]:ensure(slot,struct.pack('<Q',rel[slot]))
Q(WORLD+0xa0,B+0x811000);W(B+0x811018,4000);W(B+0x81101c,2000)
cap=REF/'arthur-solo/projection-constants-1029-ah';su=json.loads((cap/'summary.json').read_text());ensure(0x4d51c40,struct.pack('<I',su['projectionConstants']['angleMultiplier']))
for i,name in enumerate(['sine','cosine']):
 holder=B+0x812000+i*0x100;tab=B+0x820000+i*0x5000;ensure(0x49b1870+i*8,struct.pack('<Q',holder));Q(holder,tab);u.mem_write(tab,(cap/(name+'-4096-values.bin')).read_bytes())
ensure(0x49b0d80,struct.pack('<Q',B+0x830000));Q(B+0x830000,B+0x830100)
# Owner's current transform is ordinary selector28=0 -> handle30.
T=B+0x840000;TV=B+0x841000;POS=B+0x842000;Q(entity+0x30,T);Q(T,TV);W(entity+0x38,7);W(T+0xc,7);Q(T+0x60,POS);Q(TV+0x90,0x389aa50)

# Prepared full Flash initializer with the same real geometry/ground engine.
C=B+0x861000;TPL=B+0x862000;ACT=B+0x860000;EX=B+0x863000;SH=B+0x864000;NULL=B+0x865000;OUT=B+0x866000
src=json.loads((D.parents[1]/'public/reference/native-combat/flash-initial-target.json').read_text());tpl=bytes.fromhex(src['constructor']['ordinaryFlashBytesHex'])
for a,n in [(0x3814998,0x2400),(0x3810d98,0x4c4),(0x381a3ac,0x280)]:ensure(a,data(a,n))
ensure(0x4ad03f0,struct.pack('<Q',B+0x880000));ensure(0x4acfff8,struct.pack('<Q',B+0x880004));u.mem_write(B+0x880000,bytes.fromhex('c0035fd6')*2)
ensure(0x49b0c48,struct.pack('<Q',B+0x868000));Q(B+0x868000,B+0x868100)
ensure(0x49b0bf8,struct.pack('<Q',B+0x867000));Q(B+0x867000,B+0x867100)
ensure(0x49afff0,struct.pack('<Q',B+0x86a000));Q(B+0x86a000,B+0x86b000);Q(B+0x86b000,B+0x86c000);Q(B+0x86c3e8,B+0x86d000);ensure(0x4b5e580,struct.pack('<Q',B+0x880008))
calls=[];direction=[1000,0,0]
def init_hook(uc,pc,size,_):
 if pc==0x38156fc:calls.append(dict(kind='initial-prefix',direction58=list(struct.unpack('<iii',u.mem_read(C+0x58,12))),distance38=struct.unpack('<i',u.mem_read(C+0x38,4))[0],destination94=list(struct.unpack('<iii',u.mem_read(C+0x94,12)))))
 if pc==B+0x880000:uc.reg_write(UC_ARM64_REG_X0,SH if uc.reg_read(UC_ARM64_REG_W1)==0 else NULL);uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 if pc==B+0x880004:u.mem_write(uc.reg_read(UC_ARM64_REG_X2),struct.pack('<iii',*direction));uc.reg_write(UC_ARM64_REG_W0,1);uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 if pc==B+0x880008:
  calls.append(dict(kind='nonmutating-move-event-recorder'));uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 if pc==0x40fe138:
  calls.append(dict(kind='world-accept',point=list(struct.unpack('<iii',u.mem_read(uc.reg_read(UC_ARM64_REG_X1),12))),arg2=uc.reg_read(UC_ARM64_REG_W2),arg3=uc.reg_read(UC_ARM64_REG_W3)))
  uc.reg_write(UC_ARM64_REG_W0,1);uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30))
 if pc in [0x3810d98,0x381a3ac,0x238096c,0x2384f1c]:calls.append(dict(kind='source-route',rva=hex(pc)))
u.hook_add(UC_HOOK_CODE,init_hook)
def init(current,d):
 global direction;direction=d;calls.clear()
 u.mem_write(C,bytes(0x1000));u.mem_write(TPL,tpl);Q(C,TPL);Q(C+0xe8,ACT);W(C+0xf0,7);W(ACT+0xc,7);W(ACT+8,1);Q(ACT+0x250,T);W(ACT+0x258,struct.unpack('<I',u.mem_read(T+0xc,4))[0]);Q(ACT+0x2f0,entity);W(ACT+0x2f8,struct.unpack('<I',u.mem_read(entity+0xc,4))[0]);Q(EX,ACT);Q(ACT+0x1d0,B+0x869000);Q(SH,ACT);W(SH+8,7)
 W(C+0x38,4000);W(C+0x28,1000000);u.mem_write(C+0xc5,b'\1');u.mem_write(POS,struct.pack('<iiiBBH',*current,0,1,0));W(T+0xb0,70);W(T+0xb4,30)
 u.mem_write(entity+0xf4,b'\1')
 pg['execute'](0x3814998,[C,EX,0,OUT])
 carrier=dict(actorEntityExpectedGeneration=struct.unpack('<I',u.mem_read(ACT+0x2f8,4))[0],entityGeneration=struct.unpack('<I',u.mem_read(entity+0xc,4))[0],actorTransformExpectedGeneration=struct.unpack('<I',u.mem_read(ACT+0x258,4))[0],transformGeneration=struct.unpack('<I',u.mem_read(T+0xc,4))[0]);assert carrier['actorEntityExpectedGeneration']==carrier['entityGeneration']and carrier['actorTransformExpectedGeneration']==carrier['transformGeneration']
 r=dict(carrier=carrier,current=current,direction=d,success=u.reg_read(UC_ARM64_REG_W0),destination=list(struct.unpack('<iii',u.mem_read(C+0x94,12))),retainedDirection=list(struct.unpack('<iii',u.mem_read(C+0x58,12))),distance=struct.unpack('<i',u.mem_read(C+0x38,4))[0],speed=struct.unpack('<i',u.mem_read(C+0x28,4))[0],remaining=struct.unpack('<i',u.mem_read(C+0x19c,4))[0],initialDuration=struct.unpack('<i',u.mem_read(C+0x1a0,4))[0],C5=u.mem_read(C+0xc5,1)[0],oneac=u.mem_read(C+0x1ac,1)[0],calls=calls.copy());print(r,flush=True)
 return r
fixtures=[init(c,d)for c,d in [([0,70,0],[1000,0,0]),([-13164,70,77],[1000,0,0]),([-5164,70,77],[-1000,0,0]),([54000,70,0],[1000,0,0]),([-54000,70,0],[-1000,0,0]),([-90000,37,-90000],[-1000,0,-1000])]]
import hashlib
ROOT=D.parents[1];sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[('whole literal Flash destination initializer',0x3814998,0x2400),('type2 optimized initial recovery',0x3810d98,0x4c4),('search adapter',0x381a3ac,0x280),('height output callback',0x2384f1c,0x188),('duration estimator',0x3812090,0x180)]
proof=dict(schemaVersion=1,scope='Whole original3814998 literal Flash type2 after prepared prefix actor/input providers, with actual five-map point/search/height; explicit world-positive and nonmutating event callbacks.',helper=dict(path='src/native-flash-initial-recovery.ts',sha256=sha((ROOT/'src/native-flash-initial-recovery.ts').read_bytes())),dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in [ROOT/'public/reference/native-combat/flash-initial-target.json',ROOT/'public/reference/native-combat/flash-optimized-search.json',ROOT/'public/reference/native-combat/arthur-five-map-core.json',ROOT/'public/reference/native-combat/arthur-five-map-ground.json',ROOT/'public/reference/native-combat/world-region-grid-counts.json',ROOT/'src/native-flash-frozen-world.ts']],code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=__import__('core_code').dis(a,l))for n,a,l in regions],pointerFixups={hex(s):hex(rel[s])for s in [0x4b4aed8,0x4b4b148,0x4a54c20,0x4b4af08,0x4b429d0]},emulation=dict(targetInvocations=0,wholeOriginalInitializer=True,pointOutputStubs=0,searchOutputStubs=0,groundOutputStubs=0,actualRegistryMapCount=5,explicitProviders=['Actor lookup returns prepared self handle and invalid target handle','Typed skill direction returns exact supplied XYZ','Actor inlineEntity2f0/2f8 and physical250/258 handles carry matching object+c generations; current frame is prepared','Move event callback records without mutation','World40fe138 records arg0/0 and returns true unchanged: frozen zero-category9-world profile admission, not actualTLS'],fixtures=fixtures),limits=['Typed input/controller/current actor handles and callback nonmutation remain admitted host providers.','World accepted seam must be positively joined to frozen world profile; actualTLS/current native profile is not observed.','SourceC5false after searchfailure is not admitted as a teleport-commit path by this proof.','Initializer19c/1a0 are before outerEnter later duration estimate and commands; fullEnter/NORMALUpdate remains separate.','NORMALteleport must use recovered58/38; reusing original prefix direction/distance after successful recovery is incorrect.','No Game, native target calls, UI, hooks, writes or lifecycle changes.'],generator=dict(path='tools/extraction/build_native_flash_initial_recovery.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-initial-recovery.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()))
