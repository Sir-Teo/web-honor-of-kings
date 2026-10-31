"""Original world/circle projection with an explicit negative surface result."""
from pathlib import Path
import hashlib,json,sys,struct
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,rel
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2]
REF=Path('/Users/teodev/Developer/hok-reference')
sha=lambda b:hashlib.sha256(b).hexdigest()
RANGES=[(0x3872c90,0xf4),(0x3870720,0x118),(0x4350094,0x2cc),(0x43510ec,0x58),(0x4334f84,0xe0),(0x434f9f0,0x4c),(0x4350810,0x24),(0x2288500,0x3c8),(0x38704b8,0xa4),(0x3871ee8,0x68),(0x4351768,0x3c)]
SLOTS=[0x4bf1418,0x4bf1478,0x4bf13a0,0x4bf0328,0x4bf1430,0x4a46c70,0x4b4fae8,0x4bf14b0]
def probe(cur,dest):
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
 def put(a,b):
  for page in range(a&~4095,(a+len(b)+4095)&~4095,4096):
   if page not in pages:u.mem_map(page,4096);pages.add(page)
  u.mem_write(a,b)
 def q(a,n):put(a,struct.pack('<Q',n))
 def w(a,n):put(a,struct.pack('<I',n&0xffffffff))
 for a,n in RANGES:put(a,data(a,n))
 for a in [0x100000,0x101000,0x102000,0x103000,0x104000,0x200000]:put(a,bytes(4096))
 provider,geom,out,curp,destp,vt=0x100000,0x101000,0x102000,0x103000,0x104000,0x101500
 q(provider+0x10,geom);w(provider+0x18,7);q(geom,vt);w(geom+0xc,7);put(geom+0x10,struct.pack('<iiiBBxx',0,0,0,0,1));w(geom+0x20,100)
 q(vt+0x90,0x3870720);q(vt+0x78,0x38704b8)
 for a,v in [(out,[777,888,999]),(curp,cur),(destp,dest)]:put(a,struct.pack('<iiiBBxx',*v,0,1))
 for s in SLOTS:q(s,rel[s])
 q(0x4bf8158,0x100700);q(0x100708,1)
 q(0x49b0038,0x100800);q(0x100800,0x100900);put(0x100900,struct.pack('<iiiBBxx',0,0,0,0,1))
 q(0x4a54c50,0x300000);put(0x300000,bytes.fromhex('00008052c0035fd6'))
 surface=[]
 def hook(c,a,n,d):
  if a==0x300000:surface.append(list(struct.unpack('<iii',c.mem_read(c.reg_read(UC_ARM64_REG_X0),12))))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,provider),(UC_ARM64_REG_X1,out),(UC_ARM64_REG_X2,curp),(UC_ARM64_REG_X3,destp),(UC_ARM64_REG_W4,1),(UC_ARM64_REG_SP,0x200ff0),(UC_ARM64_REG_X30,0x400000)]:u.reg_write(r,v)
 u.emu_start(0x3872c90,0x400000,count=10000)
 result=dict(current=cur,dest=dest,success=bool(u.reg_read(UC_ARM64_REG_W0)&1),point=list(struct.unpack('<iii',u.mem_read(out,12))),surface=surface)
 assert result['point'][1]==888
 if not result['success']:assert result['point']==[777,888,999]
 return result
if __name__=='__main__':
 inputs=[([200,0,0],[0,0,0]),([0,0,0],[200,0,0]),([200,0,200],[0,0,0]),([200,0,0],[-200,0,0]),([0,0,0],[0,0,0]),([200,50,0],[0,100,0]),([200,0,0],[200,0,200]),([-200,0,0],[0,0,0]),([101,0,0],[0,0,0]),([100,0,0],[0,0,0]),([99,0,0],[0,0,0]),([50,0,0],[0,0,0])]
 fixtures=[probe(a,b)for a,b in inputs]
 deps=[ROOT/'public/reference/native-combat/world-provider-geometry.json',ROOT/'public/reference/native-combat/world-point-provider-loops.json']
 image=REF/'recovered/gamecore-live-executable/libGameCore-live-code.so'
 proof=dict(schemaVersion=1,authority='Whole original world projection wrapper, concrete native Circle90 and refinement/math on prepared host state. Surface sampling supplies an explicitly negative result; no native target invocation.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(image),sha256=sha(image.read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in deps],pointerFixups={hex(s):hex(rel[s])for s in SLOTS},code=[dict(rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=__import__('core_code').dis(a,n))for a,n in RANGES],fixtures=fixtures,
   prepared=dict(providerGeometryHandleValid=True,geometryClass='Physics::VCollisionCircle',center=[0,0,0],radius=100,frame=0,integerRepresentation=True,parentHandleAbsent=True,outputBefore=[777,888,999],modeW4=1,surfaceQueryResult=False,defaultDegenerateSegmentRational=[0,1]),
   findings=['Original Circle90 calls4350094 for a segment/circle point, then world wrapper invokes2288500 refinement using that point. No identity/navpoint replacement.', 'Cardinal crossing returns radius-minus-one99; diagonal crossing returns70/70 under integer sqrt/rounding. Both are native outputs for these fixtures, not a general floating geometric formula.', 'Output Y888 is preserved; currentY50/destinationY100 produces surface requestY76 while final outputY remains888. Height and output initialization belong to separate caller stages.', 'Nonintersecting segment and current-on-boundary-to-center cases returnfalse with all output words unchanged.'],
   emulation=dict(targetInvocations=0,geometryOrMathStubs=0,actual=['Whole3872c90','ConcreteCircle90=3870720','4350094 segment/circle worker','Original rational projection, integer sqrt, rounded vector normalization and inclusive containment','2288500 refinement and actual circle containment'],preparedEndpoints=['Surface sample4a54c50 records request and returnsfalse without output mutation. Actual world surface result is not inferred.', 'Common initialized frame0 output, candidate and center representations exclude conversion branches. Prepared canonical zero and degenerate rational0/1 constants.']),
   limits=['Does not select any actual refreshed provider, actor/map geometry or active world/TLS context.', 'Positive surface samples, other frames/representations, dynamic parent centers, different shape families and generic overflow/radius domains are not admitted by these fixtures.', 'No JavaScript projection adapter is exported; concrete supplied native projection results can be passed to existing provider arbitration only with all upstream admissions resolved.', 'Existing provider class/mode/entity gates must run separately before projection eligibility. This proof does not establish acceptance or a physical position commit.', 'No Game/existing proof edits, native calls/writes/hooks or UI operations.'])
 out=ROOT/'public/reference/native-combat/world-circle-projection.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),fixtures=len(fixtures),sha256=sha(out.read_bytes())))
