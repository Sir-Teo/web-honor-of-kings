"""Whole Flash initializer -> teleport worker with actual retained nav geometry."""
from pathlib import Path
import ast,hashlib,json,struct,sys
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'tools/extraction'
base=D/'build_native_flash_initial_recovery.py';text=base.read_text();text=text[:text.index('fixtures=[init')]
text=text.replace('u.hook_add(UC_HOOK_CODE,init_hook)','INITIAL_HOOK=u.hook_add(UC_HOOK_CODE,init_hook)')
text=text.replace(';print(r,flush=True)','')
ns={'__file__':str(base)};exec(compile(text,str(base),'exec'),ns)
u=ns['u'];B=ns['B'];Q=ns['Q'];W=ns['W'];q=ns['q'];ensure=ns['ensure'];pg=ns['pg'];C=ns['C'];ACT=ns['ACT'];entity=ns['entity'];T=ns['T'];TV=ns['TV'];POS=ns['POS'];WORLD=ns['WORLD']
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE,UC_HOOK_MEM_INVALID
from unicorn.arm64_const import *
sys.path.insert(0,'/Users/teodev/Developer/hok-reference/recovered/angela-s3-particle-transform')
from core_code import data,dis,rel
u.hook_del(ns['INITIAL_HOOK'])
REGIONS=[('Whole teleport worker',0x380fbb0,0xc44),('Whole postprocessor',0x41017d0,0x280),('Metadata scratch wrapper',0x23854ec,0x38),('Metadata query',0x2385768,0x11c),('Native completion setter',0x381a8d8,0x10),('Completion flags and notifications',0x381b918,0x268),('Motion notification',0x381ad50,0x160),('Empty movement packet getter',0x380b1e4,0x18c),('Physical metadata update',0x222c9a0,0x150),('Source radius1000 grid rectangle',0x35c57c0,0xc8)]
for _,a,n in REGIONS:ensure(a,data(a,n))
for slot in [0x4a54cd0,0x4bddf18,0x4a54c40,0x4a54c58,0x4a43a88,0x4b3bd80,0x4b2c698,0x4b4b168,0x4b4b218,0x4b4b1a8,0x4b4ae10]:ensure(slot,struct.pack('<Q',rel[slot]))
STUB=B+0x890000;DISPATCH=B+0x891000;DVT=B+0x892000
ensure(STUB,bytes.fromhex('c0035fd6')*8)
Q(B+0x86c298,DISPATCH);Q(DISPATCH,DVT);Q(DVT+0x228,STUB+4);Q(DVT+0xb0,STUB+8)
Q(TV+0x138,STUB)
# Diagnostic gates and notifications remain neutral; geometry/result providers do not.
ensure(0x4a4e9c8,struct.pack('<Q',STUB+12));ensure(0x4a4e9e8,struct.pack('<Q',STUB+12));ensure(0x4a4ea08,struct.pack('<Q',STUB+16));ensure(0x4a7f990,struct.pack('<Q',STUB+20))
grid_path=ROOT/'public/reference/native-combat/world-region-grid-counts.json';grid=json.loads(grid_path.read_text())
world_source=(D/'build_native_world_region_query.py').read_text()
world_node=next(n for n in ast.parse(world_source).body if isinstance(n,ast.FunctionDef)and n.name=='rectangle')
exec(ast.get_source_segment(world_source,world_node),globals())
assert len(grid['profiles'])==2
for profile in grid['profiles']:
 assert len(profile['capturedCells'])==169 and all(c['category9Count']==0 for c in profile['capturedCells'])
def frozen_world(candidate):
 assert all(isinstance(n,int) and abs(n)<=100000 for n in candidate)
 queries=[]
 for profile in grid['profiles']:
  assert profile['candidateFrame']==profile['resolvedFrame']==0
  sx,sz,cx,cz=rectangle(profile['gridParameters'],candidate[0],candidate[2])
  counts={c['cellIndex']:c['category9Count']for c in profile['capturedCells']}
  cells=[(sz+z)*profile['gridParameters'][3]+sx+x for z in range(cz)for x in range(cx)]
  assert all(cell in counts and counts[cell]==0 for cell in cells)
  queries.append(dict(fallbackIndex=profile['fallbackIndex'],nativeRectangle=[sx,sz,cx,cz],cells=cells,discoveredProviderCount=0))
 return queries
events=[];last=[];phase='initializer';ground_stack=[]
def point(ptr):return list(struct.unpack('<iii',u.mem_read(ptr,12)))
def hook(uc,pc,size,_):
 global phase
 last.append(hex(pc))
 if len(last)>10:last.pop(0)
 if pc==0x40fe138:
  candidate=point(uc.reg_read(UC_ARM64_REG_X1));events.append(dict(kind='frozen-world-validator',phase=phase,point=candidate,args=[uc.reg_read(UC_ARM64_REG_W2),uc.reg_read(UC_ARM64_REG_W3)],queries=frozen_world(candidate),actualTlsSelectionObserved=False))
  uc.reg_write(UC_ARM64_REG_W0,1);uc.reg_write(UC_ARM64_REG_PC,uc.reg_read(UC_ARM64_REG_X30));return
 ns['init_hook'](uc,pc,size,_)
 if pc==0x2385b30:
  owner=uc.reg_read(UC_ARM64_REG_X0);h=uc.reg_read(UC_ARM64_REG_X2);m=uc.reg_read(UC_ARM64_REG_X3)
  event=dict(kind='actual-ground-entry',point=point(uc.reg_read(UC_ARM64_REG_X1)),heightSeed=struct.unpack('<i',u.mem_read(h,4))[0],metadataSeed=u.mem_read(m,1)[0],ownerActualGeneration=struct.unpack('<I',u.mem_read(q(owner)+12,4))[0],ownerExpectedGeneration=struct.unpack('<I',u.mem_read(owner+8,4))[0])
  events.append(event);ground_stack.append((h,m))
 if pc==0x2385cac:
  h,m=ground_stack.pop();events.append(dict(kind='actual-ground-output',accepted=bool(uc.reg_read(UC_ARM64_REG_W0)&1),height=struct.unpack('<i',u.mem_read(h,4))[0],metadata=u.mem_read(m,1)[0]))
 if pc in [0x2388cfc,0x23854ec,0x2385768,0x2385b30,0x35b3e24,0x238096c,0x41017d0,0x2383444,0x23834ec,0x2384060]:
  event=dict(kind='original-route',phase=phase,rva=hex(pc))
  if pc==0x2388cfc:event.update(displacement=point(uc.reg_read(UC_ARM64_REG_X1)),current=point(uc.reg_read(UC_ARM64_REG_X2)))
  if pc in [0x2383444,0x23834ec,0x2384060]:event.update(displacement=point(uc.reg_read(UC_ARM64_REG_X1 if pc==0x2383444 else UC_ARM64_REG_X2)))
  events.append(event)
 if pc==STUB:
  events.append(dict(kind='physical-virtual138',point=point(uc.reg_read(UC_ARM64_REG_X1)),argumentW2=uc.reg_read(UC_ARM64_REG_W2)))
 elif pc==STUB+4:events.append(dict(kind='neutral-controller-notification'))
 elif pc==STUB+8:events.append(dict(kind='neutral-completion-notification',selector=uc.reg_read(UC_ARM64_REG_W1)))
 elif pc in [STUB+12,STUB+16]:uc.reg_write(UC_ARM64_REG_W0,0)
 elif pc==STUB+20:events.append(dict(kind='neutral-motion-notification'))
u.hook_add(UC_HOOK_CODE,hook)
def invalid(uc,access,address,size,value,_):
 print('invalid',hex(address),'PC',hex(uc.reg_read(UC_ARM64_REG_PC)),'LR',hex(uc.reg_read(UC_ARM64_REG_X30)),flush=True)
 return False
u.hook_add(UC_HOOK_MEM_INVALID,invalid)
def fixture(current,direction):
 global phase
 events.clear();ground_stack.clear();phase='initializer'
 # ActorRoot+2f0 is an inline generation handle, not just its pointer word.
 W(ACT+0x2f8,struct.unpack('<I',u.mem_read(entity+12,4))[0])
 assert struct.unpack('<i',u.mem_read(entity+0x80,4))[0]==0
 u.mem_write(entity+0xe0,bytes([199]))
 initialized=ns['init'](current,direction)
 if not initialized['success']:return dict(initialized=initialized,workerExecuted=False,reason='Initializer rejected')
 phase='teleport-worker';owner_e0_before_worker=u.mem_read(entity+0xe0,1)[0]
 try:pg['execute'](0x380fbb0,[C,0])
 except Exception:print('last',last,flush=True);raise
 result=dict(initialized=initialized,workerExecuted=True,completion1A4=u.mem_read(C+0x1a4,1)[0],completion1CB=u.mem_read(C+0x1cb,1)[0],motion1CA=u.mem_read(C+0x1ca,1)[0],events=events.copy(),retainedDirection=point(C+0x58),retainedDestination=point(C+0x94),entityHandleGenerationValid=struct.unpack('<I',u.mem_read(entity+12,4))[0]==struct.unpack('<I',u.mem_read(ACT+0x2f8,4))[0],sourceFlags={name:u.mem_read(ns['TPL']+offset,1)[0]for name,offset in [('teleport',0x150),('keepY',0x152),('IgnoreCollision',0x153),('bIgnoreAreaLimit',0x15c),('bUseFlushMoveOptimization',0x16a)]},runtimeC5=u.mem_read(C+0xc5,1)[0],physicalB0=70,physicalB4=30,ownerE0Seed=199,ownerE0BeforeWorker=owner_e0_before_worker,ownerE0Final=u.mem_read(entity+0xe0,1)[0])
 commits=[e for e in events if e['kind']=='physical-virtual138'];assert len(commits)==1
 assert result['completion1A4']==result['completion1CB']==result['motion1CA']==1
 assert result['entityHandleGenerationValid']
 assert all(e['accepted'] for e in events if e['kind']=='actual-ground-output')
 return result
if __name__=='__main__':
 fixtures=[fixture(c,d)for c,d in [([0,70,0],[1000,0,0]),([-13164,70,77],[1000,0,0]),([-5164,70,77],[-1000,0,0]),([54000,70,0],[1000,0,0]),([-54000,70,0],[-1000,0,0]),([0,-70,0],[1000,0,0]),([-13164,70,77],[1000,0,1000]),([-90000,37,-90000],[-1000,0,0]),([-90000,37,-90000],[-1000,0,-1000])]]
 sha=lambda b:hashlib.sha256(b).hexdigest()
 dependencies=[ROOT/'public/reference/native-combat'/name for name in ['flash-initial-target.json','flash-initial-recovery.json','flash-outer-optimized.json','flash-postprocessor.json','flash-fallback-navigation.json','flash-lifecycle.json','arthur-five-map-core.json','arthur-five-map-ground.json','world-region-grid-counts.json']]
 helpers=[D/name for name in ['build_native_flash_initial_recovery.py','build_native_arthur_five_map_core.py','build_native_arthur_primary_projection.py','native_navigation_stateless_oracle.py','build_native_world_region_query.py']]
 image=Path('/Users/teodev/Developer/hok-reference/recovered/gamecore-live-executable/libGameCore-live-code.so')
 regions=REGIONS+[('Whole literal initial recovery',0x3814998,0x2400),('Actual optimized wrapper',0x2388cfc,0x354),('Actual owner ground callback',0x2385b30,0x194)]
 proof=dict(schemaVersion=1,authority='Joint whole original Flash initializer and380fbb0 teleport worker over actual retained five-map navigation/ground, with frozen category9-derived world acceptance and neutral notification/physical sink endpoints. No live cast or actual physical storage.',
  generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),nativeSource=dict(path=str(image),sha256=sha(image.read_bytes())),
  dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in dependencies],harnessDefinitions=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in helpers],
  reusedInitializerDefinitions=dict(path=str(base.relative_to(ROOT)),stopBefore='fixtures=[init',executedPrefixSha256=sha(text.encode()),oldPublishingCodeExecuted=False),
  frozenWorldProfiles=grid['profiles'],fixtures=fixtures,
  code=[dict(name=name,rva=hex(a),length=n,bytesHex=data(a,n).hex(),sha256=sha(data(a,n)),instructions=dis(a,n))for name,a,n in regions],
  pointerFixups={hex(slot):hex(rel[slot])for slot in [0x4a54cd0,0x4bddf18,0x4a54c40,0x4a54c58,0x4b2c698,0x4a54c68,0x4b4b168,0x4b4b218,0x4b4b1a8]},
  emulation=dict(targetInvocations=0,actualRegistryMapCount=5,wholeOriginalInitializer=True,wholeOriginalTeleportWorker=True,geometryOrDestinationOutputStubs=0,groundOutputStubs=0,metadataQueryOutputStubs=0,physicalPositionResultSupplied=False,
   actual=['Whole3814998 and original type2 recovery/search/height','Whole380fbb0 through returned completion flags','Whole2388cfc with actual retained five-map point/search/ground','Whole41017d0/23854ec/2385768 with original35b3e24 metadata selection','Original1A4/1CB completion and1CA notification field writes','Separate original35c57c0 rectangle arithmetic at every frozen-world validation request'],
   endpoints=['Typed actor and direction lookup use explicit unchanged source initializer providers.', 'World40fe138 derives true from both169-count frozen profiles at each actual candidate rectangle. Actual TLS selection and future category9 registration are not observed.', 'Physical virtual138 records original computed candidate and W2 without changing transform storage; no position result is supplied to the worker.', 'Controller/motion/completion notifications and debug/profiling gates are nonmutating or false. Reference/scratch-container adapters come from retained navigation oracle.']),
  contract=dict(entityCarrier='ActorRoot+2f0/+2f8 must be a valid pointer/generation handle. This joint fixture fills the generation from the prepared Entity+c before initialization; a pointer-only carrier would make owner ground fail its generation guard.',
   order='Initializer recovered58/38 ->worker normalization/displacement ->world validation ->2388cfc point/search/ground ->41017d0 metadata scratch ->keepY ->physical virtual138 ->source completion.',
   rounding='Wall initial destination[-9175,0,-320] retains direction[3989,-70,-397] and distance4008. Worker re-normalization producesX−9176, not−9175, before ground+B4.',
   height='On admitted ground-invoking paths, valid actor Entity handle and retained current primary height0 make source ground return0;B4=30 yields physicalY30 even when currentY is70 or−70. SourcekeepYfalse preserves this output.',
   c5False='Both far-outside initial searches fail and clearC5, but initializer returns1. Whole teleport worker still enters original2388cfc, preserves nonzero displacement through2383444/23834ec/2384060 and records currentXYZ with ownerE0=1 and completion. C5false is not an early rejection of this worker.',
   completion='Original worker returns with1A4=1,1CB=1,1CA=1. Physical sink records one computed candidate; actual actor storage and downstream packet/visual side effects remain outside this fixture.'),
  limits=['Frozen world frame0/count profiles and no new category9 registration are explicit source-profile admissions; actual current native TLS/world is not observed.', 'Actual five-map metadata and chosen primary geometry/cell cache, masks129/0/0, retained heightreceiverworld0, literal template and nonmutating callback admissions remain unchanged.', 'The fixture is joint initializer+teleport worker, not whole NORMAL event clock/Enter/Leave, cast acceptance or active skill-slot observation.', 'Physical virtual138 is a recorder sink, not execution of the actual installed position storage implementation. Completion packet XYZ can still reflect prepared current transform; no packet equivalence is asserted.', 'Unsupported provider mutation, changed heights/frames/entity flags, handle generations and out-of-domain geometry are not inferred. No Game/frozen proof changes or native/UI operations.'])
 out=ROOT/'public/reference/native-combat/flash-joint-teleport.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures)),flush=True)
