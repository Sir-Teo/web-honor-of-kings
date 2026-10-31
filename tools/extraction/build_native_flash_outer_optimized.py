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
seen=[];events=[]
def hook(uc,pc,size,_):
 if pc in [0x2385b30,0x2385c9c,0x238096c,0x2383444,0x23834ec,0x2389034]:seen.append(hex(pc))
 if pc==0x2383444:events.append(dict(kind='fallback-wrapper-entry',argumentX1=list(struct.unpack('<iii',u.mem_read(uc.reg_read(UC_ARM64_REG_X1),12))),argumentX2Pointer=hex(uc.reg_read(UC_ARM64_REG_X2))))
 if pc==0x23834ec:events.append(dict(kind='fallback-navigator-entry',argumentX2=list(struct.unpack('<iii',u.mem_read(uc.reg_read(UC_ARM64_REG_X2),12))),argumentX3Pointer=hex(uc.reg_read(UC_ARM64_REG_X3))))
 if pc==0x2385b30:events.append(dict(kind='ground-entry',point=list(struct.unpack('<iii',u.mem_read(uc.reg_read(UC_ARM64_REG_X1),12))),heightSeed=struct.unpack('<i',u.mem_read(uc.reg_read(UC_ARM64_REG_X2),4))[0],metadataSeed=u.mem_read(uc.reg_read(UC_ARM64_REG_X3),1)[0]))
 if pc==0x2385c9c:events.append(dict(kind='ground-output',accepted=bool(uc.reg_read(UC_ARM64_REG_X23)),height=struct.unpack('<i',u.mem_read(uc.reg_read(UC_ARM64_REG_X20),4))[0],metadata=u.mem_read(uc.reg_read(UC_ARM64_REG_X19),1)[0]))
u.hook_add(UC_HOOK_CODE,hook)
def whole(current,delta,b0,b4):
 seen.clear();events.clear();u.mem_write(POS,struct.pack('<iiiBBH',*current,0,1,0));W(T+0xb0,b0);W(T+0xb4,b4);u.mem_write(entity+0xe0,bytes([199]))
 P=B+0x850000;C=P+0x100;O=P+0x200
 u.mem_write(P,struct.pack('<iiiBBH',*delta,0,1,0));u.mem_write(C,struct.pack('<iiiBBH',*current,0,1,0));u.mem_write(O,bytes([27]))
 pg['execute'](0x2388cfc,[ENT,P,C,O,1,0,0]);raw=struct.pack('<QI',u.reg_read(UC_ARM64_REG_X0),u.reg_read(UC_ARM64_REG_W1))
 return dict(current=current,displacement=delta,physicalB0=b0,physicalB4=b4,initializedFrame0=True,metadataSeed=27,ownerE0Seed=199,positionRaw=list(struct.unpack('<iii',raw)),metadata=u.mem_read(O,1)[0],ownerE0After=u.mem_read(entity+0xe0,1)[0],branches=seen.copy(),events=events.copy())
def ground(point):
 seen.clear();events.clear();P=B+0x850000;H=P+0x100;O=P+0x200
 u.mem_write(P,struct.pack('<iiiBBH',*point,0,1,0));W(H,999);u.mem_write(O,bytes([27]));pg['execute'](0x2385b30,[ENT,P,H,O])
 return dict(point=point,initializedFrame0=True,heightSeed=999,metadataSeed=27,accepted=bool(u.reg_read(UC_ARM64_REG_W0)&1),height=struct.unpack('<i',u.mem_read(H,4))[0],metadata=u.mem_read(O,1)[0],events=events.copy())
groundFixtures=[ground(p)for p in [[0,70,0],[0,-70,0],[-9164,70,77],[-90000,37,-90000]]]
fixtures=[whole(c,d,b0,b4)for c,d,b0,b4 in [([0,70,0],[4000,0,0],70,30),([0,70,0],[4000,0,0],900,-30),([-13164,70,77],[4000,0,0],70,30),([54000,70,0],[4000,0,0],70,30),([-90000,37,-90000],[-5000,0,-5000],70,30)]]
import hashlib
ROOT=D.parents[1];sha=lambda b:hashlib.sha256(b).hexdigest()
regions=[('whole optimized outer wrapper',0x2388cfc,0x354),('whole entity ground callback',0x2385b30,0x194),('fallback current transform wrapper',0x2383444,0xa8),('fallback navigator prefix',0x23834ec,0x180)]
proof=dict(schemaVersion=1,helper=dict(path='src/native-flash-outer-optimized.ts',sha256=sha((ROOT/'src/native-flash-outer-optimized.ts').read_bytes())),scope='Whole original2388cfc with real retained five-map point/search/ground and actual selected original-displacement fallback; before41017d0 or physical commit.',dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in [ROOT/'public/reference/native-combat/flash-optimized-search.json',ROOT/'public/reference/native-combat/arthur-five-map-core.json',ROOT/'public/reference/native-combat/arthur-five-map-ground.json',ROOT/'public/reference/native-combat/arthur-prepared-ground.json']],code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=__import__('core_code').dis(a,l))for n,a,l in regions],pointerFixups={hex(s):hex(rel[s])for s in [0x4a54c68,0x4b2c698,0x4a54cc0,0x4bb9528,0x4a54bc8,0x4a54bd0]},emulation=dict(targetInvocations=0,groundOutputStubs=0,searchOutputStubs=0,pointPredicateStubs=0,fallbackOutputStubs=0,actualRegistryMapCount=5,adapters=['Existing source oracle container/scratch/refcount/profiling adapters','Source singleton selectedWORLD is prepared; nav/root handles and transforms are relocated','Physics scalars4000/2000 and source trig constants are supplied from frozen proof','Current transform point and B0/B4 are explicit inputs, not live snapshots','Original current primary ground height receiver/cached worldY0 from retained paired capture'],fixtures=fixtures,groundFixtures=groundFixtures),limits=['Only unchanged initialized frame0 with masks129/0/0 and retained primary geometry/current heightreceiver worldY0 is admitted.','PhysicalB0/B4 and metadata/ownerE0 seeds are explicit caller inputs.','False2385b30 height becomes pointY and metadata remains seed; boolfalse is not equivalent to no output write.','Whole fallback fixture executes original general navigator with the original displacement for far-outside current/request; other fallback outcomes/callback installation are not generalized.','Later41017d0/world callbacks,keepY,physicalstorage andLeave are outside this proof.'],generator=dict(path='tools/extraction/build_native_flash_outer_optimized.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-outer-optimized.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),[(f['positionRaw'],f['metadata'],f['ownerE0After'])for f in fixtures])
