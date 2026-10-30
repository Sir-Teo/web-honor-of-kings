"""Source-bound initializer continuation; original slots stay static-qualified."""
import hashlib,json,sys,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REC/'angela-s3-particle-transform'));import core_code as c
from unicorn import Uc,UC_ARCH_ARM64,UC_MODE_ARM,UC_HOOK_CODE
from unicorn.arm64_const import UC_ARM64_REG_X0,UC_ARM64_REG_X1,UC_ARM64_REG_LR
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(c.b)=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
deps=[];observations=[]
for n,h in [('current-actor-initializer-callback-1029-em','7bf66338390264f5f64f2fb9f30cff680d1234548655b02be547c6eb9e192a36'),('current-actor-initializer-target-1029-eo','bec8dd9aab0f9954889018b1e3e52198345a588a2bce3075bab995a03cb40fc6')]:
 p=REC/'arthur-solo'/n/'summary.json';b=p.read_bytes();assert sha(b)==h
 d=json.loads(b);assert d['stableUsedBytes']and d['usedMappingsEqual']and d['hostGeneration']==2393 and d['frame5c']==273465
 deps.append(dict(path=str(p),sha256=h,wholeMapsEqual=d['mapsEqual'],usedMappingsEqual=d['usedMappingsEqual']))
 observations.append({k:v for k,v in d.items() if k not in ['receipts','changedRanges']})
code=[]
for label,a,n in [('Source base controller initializer',0x3586ab0,0x24),('Actual current inline callback',0x3b09af4,0xc),('Actual current raw function target thunk',0x2be6c38,0xc),('Original component assignment body',0x2be6b34,0xe4),('Original component factory helper',0x22f44d8,0x44),('Original component allocation',0x39e4b18,0xb4),('Original constructor allocation pair',0x3a71e88,0x1c),('Original component constructor',0x2cfca3c,0xa4),('Original component virtual88 initializer',0x2cfd01c,0x174)]:
 b=c.data(a,n);code.append(dict(label=label,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=c.dis(a,n)))
slots={hex(a):hex(c.rel[a])for a in [0x4ac19e0,0x4a4ccc8,0x4b6ddf0,0x49e4bf0,0x4b77930,0x4a03800,0x473c378,0x4ace038]}
# Original three-instruction callback; synthetic callback only records incoming pointer.
fixtures=[]
for incoming in [0,0x201000,0x201018,0x201ff0]:
 u=Uc(UC_ARCH_ARM64,UC_MODE_ARM)
 for a,n in [(0x3b09000,4096),(0x200000,0x2000),(0x100000,4096)]:u.mem_map(a,n)
 u.mem_write(0x3b09af4,c.data(0x3b09af4,12));u.mem_write(0x200020,struct.pack('<Q',0x100010));u.mem_write(0x100010,bytes.fromhex('c0035fd6'))
 calls=[]
 def hook(uc,a,n,_):
  if a==0x100010:calls.append(uc.reg_read(UC_ARM64_REG_X0))
 u.hook_add(UC_HOOK_CODE,hook)
 for r,v in [(UC_ARM64_REG_X0,0x200000),(UC_ARM64_REG_X1,incoming),(UC_ARM64_REG_LR,0x100000)]:u.reg_write(r,v)
 u.emu_start(0x3b09af4,0x100000,count=20);assert calls==[incoming]
 fixtures.append(dict(incomingActorHandlePointer=hex(incoming),recordedArguments=[hex(x)for x in calls]))
proof=dict(schemaVersion=1,authority='Guarded passive current callback identities plus original static ARM64 continuation. Offline callback forwarding fixtures only; no target execution.',nativeImageSha256=sha(c.b),dependencies=deps,observations=observations,code=code,originalRelocations=slots,fixtures=fixtures,findings=[
'Current base-controller callback registration root520 object6ee8e86a20 inline5fc virtual10 selects source-equal3b09af4. This forwarder reads inlinefunctor+20, passes incoming ActorRoot handle pointer as x0, and tailcalls the function pointer.',
'Fresh raw function pointer at inlinefunctor+20 selects source-equal2be6c38. This thunk loads4ac19e0. Its original relocation points2be6b34, but that downstream slot has not been freshly captured here.',
'Original2be6b34 calls4a4ccc8 and assigns returned component handle to ActorRoot128, with retain/release. Original22f44d8 allocates through4b6ddf0 and calls componentvirtual88 with incoming ActorRoot handle.',
'Originalfactory39e4b18 allocation pair49e4bf0→3a71e98→4b77930→3a71e88→constructor2cfca3c installs vtable473c2f0. Its virtual88 goes2cfd184→4ace038→2cfd01c. This original code identity is conditional on the uncaptured downstream slots/allocator path.',
'Original2cfd01c retains controller158, resets component fields and delegates a separate root520 inline80 virtual10 with ActorRoot handle, storing returned x0/x1 atcomponentC8. That callback identity and final initialization effects are unknown. No direct ActorInfoB0/B4/C0→queryshape transfer is established in inspected bodies.'
],admission=dict(actualCurrentInitializerRegistration=True,actualInvocationObserved=False,downstreamCurrentSlotsEstablished=False,bodyInstallerEstablished=False,newRuntimeHelper=False,targetCalls=0,targetWrites=0,newLiveReads=0),limits=['SourceHero98 branch selection remains conditional; current registration is not historical invocation evidence.','Four isolated original callback forwarding fixtures establish only pointer forwarding, not component allocation or geometry effects.','Component class name is deliberately unassigned; vtable/offset identity alone is used.','The separate inline80 callback is an actionable boundary only; no request to follow it solely on a geometry assumption.'])
p=ROOT/'public/reference/native-combat/actor-initializer-boundary.json';p.write_text(json.dumps(proof,indent=2)+'\n');print(sha(p.read_bytes()),'4 original ARM64 fixtures pass')
