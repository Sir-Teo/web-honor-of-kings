"""Complete35b5654 prepared single-key0 world, original geometry, no output stubs."""
from pathlib import Path
import inspect,sys,struct,json,hashlib
sys.path.insert(0,str(Path(__file__).resolve().parent));from native_navigation_stateless_oracle import create_oracle
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform');from core_code import data,rel
from capstone import *
from unicorn import UC_HOOK_CODE
from unicorn.arm64_const import *
root=Path(__file__).resolve().parents[2];ref=Path('/Users/teodev/Developer/hok-reference');capture=ref/'recovered/arthur-solo/ground-map-1029-aa';run=create_oracle();c=inspect.getclosurevars(run).nonlocals;ic=inspect.getclosurevars(run.initial_query).nonlocals
u=c['u'];B=c['BASE'];Q=c['putq'];W=c['putw'];q=c['q'];execute=c['execute'];INST=ic['INST'];M=q(c['MR']);QUERY=q(M+0x190);sha=lambda b:hashlib.sha256(b).hexdigest()
# Explicit prepared map set: exact chosen primary, no secondary mesh providers.
W(INST+0x2c,1);queryGen=struct.unpack_from('<I',(capture/'primary-query-grid.bin').read_bytes(),12)[0];W(M+0x198,queryGen);W(QUERY+12,queryGen)
head=(capture/'map-0-record.bin').read_bytes();assert head[0x1f8:0x1fc]==bytes([0,0,1,1]);u.mem_write(M+0x178,head[0x178:0x188]);u.mem_write(M+0x1ad,head[0x1ad:0x1b1]);u.mem_write(M+0x1f8,head[0x1f8:0x1fc])
P=B+0x700000;C=P+0x100;S=P+0x200;V=P+0x300;Q(V,P+0x400);W(V+0x1c,0);observed=[]
def observer(uc,pc,size,_):
 if pc==0x3df5938:observed.append({'column':uc.reg_read(UC_ARM64_REG_W3),'row':uc.reg_read(UC_ARM64_REG_W4)})
u.hook_add(UC_HOOK_CODE,observer)
def fixture(trial,center):
 for addr,pt in[(P,trial),(C,center)]:u.mem_write(addr,struct.pack('<3iBB',*pt,0,1))
 u.mem_write(S,b'\0');observed.clear();execute(0x35b5654,[INST,P,C,S,129,0,0,V],[0]);raw=struct.pack('<QI',u.reg_read(UC_ARM64_REG_X0),u.reg_read(UC_ARM64_REG_W1));return dict(trial=trial,center=center,success=bool(u.mem_read(S,1)[0]),positionRaw=list(struct.unpack('<3i',raw)),cells=observed.copy())
points=[([-16000,0,-16000],[-16813,0,-17192]),([-10000,0,-17000],[-16813,0,-17192]),([-25000,0,-17000],[-16813,0,-17192]),([-17000,0,-25000],[-16813,0,-17192]),([-17000,0,-10000],[-16813,0,-17192]),([-10000,0,-10000],[-16813,0,-17192]),([0,0,0],[1000,0,0]),([-60000,0,-17000],[-58000,0,-17000])]
# Selected optimized search's actual37 candidate geometry samples, no projectedoutputs reused.
search=json.loads((root/'public/reference/native-combat/arthur-optimized-search.json').read_bytes())
for f in search['emulation']['fixtures']:
 if f['mode']=='none':
  for row in f['calls']:points.append((row['trial'],row['center']))
# PositiveY and reverse traversal; exact existing chosen triangle rows are retained input geometry.
points += [([p[0],37,p[2]],[q[0],-29,q[2]])for p,q in points[:6]]
fixtures=[];seen=set()
for p,q in points:
 key=tuple(p+q)
 if key in seen:continue
 seen.add(key);fixtures.append(fixture(p,q))
ranges=[('Whole map projection provider',0x35b5654,0x46c),('Exact grid coordinate clamp',0x3df4d68,0x70),('Grid admission node count',0x3df4ac8,0x19c),('Cell edge loop',0x3df5938,0x2f0),('Cell rectangle segment filter',0x3df5c28,0x110),('Native triangle vertices',0x4346d40,0x74),('Selected geometry callback forwarding',0x4350fe4,0xc),('Segment edge projection',0x4350ec0,0x124),('Segments strict crossing',0x434ffec,0xa8),('Triangle containment',0x43472e4,0xbc),('Ordered triangle repair',0x43474a8,0x98),('Ordered rectangle repair',0x4347540,0x120),('Sameframe transform copy',0x3dfa968,0x34),('Mesh inclusive bounds',0x3df9d84,0x5c)]
m=Cs(CS_ARCH_ARM64,CS_MODE_ARM);p={'schemaVersion':1,'scope':'Prepared selected single-key0 mesh35b5654 provider. Complete native geometry executes in host-only Unicorn; no target execution. No actual other-map fallback claim.','inputPolicy':{'singlePreparedPrimaryMap':True,'frame':0,'includeMask':129,'excludedFrameMask':0,'secondaryMask':0,'flags':0,'excludedFrameKeys':[],'mapEnabled':True,'materialOverride':True,'guardFlags1ad1b0':[head[0x1ad],head[0x1b0]],'bounds':dict(zip(['minimumX','minimumZ','width','height'],struct.unpack_from('<4i',head,0x178))),'meshModuleSha256':sha((root/'src/native-flat-navigation-mesh-profile.ts').read_bytes()),'queryHandle':'Prepared valid generation equality; current scalar query generation copied, storage relocated.','geometry':'Full chosen1132vertices/1323nodes/900cell immutablecache; only priorcell340 fresh equality, remaininggrid isexplicitpreparedinputpolicy.','sourceHeaders':{'directory':str(capture),'map0Sha256':sha(head),'queryScalarSha256':sha((capture/'primary-query-grid.bin').read_bytes())}},'actualOtherMapBoundary':'Native world hasfive records; preparedsinglemap policy is explicit. Current13/14materialfalse excludessecondary0, current5/6offarenabounds haveflags1ad/1b0false. Their actual transforms/provideroutputs are not inferred fromchosenkey0.','emulation':{'engine':'Unicorn ARM64 host-only','targetInvocations':0,'actual':'Whole35b5654 and complete grid/cell/segment intersection/containment/repair routines','providerOutputStubs':0,'adapters':['Existing oracle relocates finite fullgeometry into synthetic storage; prepared maprecordcount is explicitly1','3533ed0 container find uses synthetic emptyvector; scratch/refcount/profiling hostmodels retained','Validqueryhandle generation equality set explicitly, avoiding unrelated assert/log branch'],'fixtures':fixtures},'sourceSlots':{hex(a):hex(rel[a])for a in[0x49c1ea8,0x4bf1468,0x4bf1410,0x4bb92b0,0x4bb9200,0x4bf0b08,0x4bf0b78,0x4bf0b98]},'code':[dict(label=l,rva=hex(a),length=n,sha256=sha(data(a,n)),instructions=[dict(rva=hex(i.address),mnemonic=i.mnemonic,operands=i.op_str)for i in m.disasm(data(a,n),a)])for l,a,n in ranges]}
out=root/'public/reference/native-combat/arthur-primary-projection.json';out.write_text(json.dumps(p,indent=2)+'\n');print(sha(out.read_bytes()),len(fixtures),sum(x['success']for x in fixtures))
