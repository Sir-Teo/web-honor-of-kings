"""Prepared concrete world provider and 2D geometry fixtures; no native access."""
from pathlib import Path
import hashlib,json,struct,sys
from unicorn import *
from unicorn.arm64_const import *
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
from core_code import data,dis,rel,p
sha=lambda b:hashlib.sha256(b).hexdigest()
REGIONS=[('Area predicate',0x3873350,0x78),('Block predicate',0x3873734,0x7c),('EnhancedBlock predicate',0x3874b14,0x6c),('Base entity admission',0x3872ea0,0x184),('Block entity admission',0x3873f3c,0x20),('Circle containment',0x38704b8,0xa4),('Circle center provider',0x3871ee8,0x68),('Inclusive horizontal circle',0x4351768,0x3c),('Rect containment',0x35aedbc,0x164),('Provider projection wrapper',0x3872c90,0xf4),('Projection geometry refinement',0x2288500,0x3d8),('Region BlockEntity provider registration',0x3930238,0x23c),('Provider registration visitor',0x2a132dc,0xfc),('Area constructor',0x38735b4,0x30),('Block constructor',0x3874994,0x30),('Enhanced constructor',0x3874f5c,0x44),('Circle constructor',0x3870344,0x70),('Rect constructor',0x35b0944,0xf0)]
KINDS={'area':dict(name='Physics::LimitMoveUnitArea',vtable=0x48f2700,entry=0x3873350,ctor=0x38735b4), 'block':dict(name='Physics::LimitMoveUnitBlock',vtable=0x48f27b0,entry=0x3873734,ctor=0x3874994), 'enhancedBlock':dict(name='Physics::LimitMoveUnitEnhancedBlock',vtable=0x48f2860,entry=0x3874b14,ctor=0x3874f5c)}
FACTORY_CHAINS=[('Physics::LimitMoveUnitArea',[0x4b6cef8,0x49e3120,0x4b75de8,0x49fe6d0]),('Physics::LimitMoveUnitBlock',[0x4b6cc58,0x49e2f80,0x4b75c48,0x49fd450]),('Physics::LimitMoveUnitEnhancedBlock',[0x4b6cc60,0x49e2f90,0x4b75c58,0x49fddf0]),('Physics::VCollisionCircle',[0x4b6c8c8,0x49e2e20,0x4b75968,0x49fcfd0]),('Physics::VCollisionRect',[0x4b6c8c0,0x49e2e10,0x4b75958,0x49fcfc0])]

def fixture(kind,shape,point,mode=1,provider_mode=1,e4=0,e5=0,valid=True):
    u=Uc(UC_ARCH_ARM64,UC_MODE_ARM);pages=set()
    def put(a,b):
        for page in range(a&~4095,(a+len(b)+4095)&~4095,4096):
            if page not in pages:u.mem_map(page,4096);pages.add(page)
        u.mem_write(a,b)
    def q(a,v):put(a,struct.pack('<Q',v))
    def w(a,v):put(a,struct.pack('<I',v&0xffffffff))
    for name,a,n in REGIONS[:9]:put(a,data(a,n))
    for page in [0x100000,0x101000,0x102000,0x103000,0x104000,0x200000]:put(page,bytes(4096))
    provider,geometry,entity,handle,pointptr,vt,gvt=0x100000,0x101000,0x102000,0x103000,0x104000,0x100500,0x101500
    q(provider,vt);q(provider+0x10,geometry);w(provider+0x18,7);w(geometry+0xc,7 if valid else 8);q(geometry,gvt)
    w(provider+0x40,provider_mode);w(provider+0x44,0);w(provider+0x50,0)
    q(handle,entity);put(entity+0xe4,bytes([e4,e5]));q(vt+0x98,0x3872ea0 if kind=='area' else 0x3873f3c)
    q(0x4b4fc30,0x3872ea0)
    put(pointptr,struct.pack('<iiiBBxx',*point,0,1))
    if shape=='circle':
        q(gvt+0x78,0x38704b8);q(0x4b4fae8,0x3871ee8);q(0x4bf14b0,0x4351768)
        put(geometry+0x10,struct.pack('<iiiBBxx',0,500,0,0,1));w(geometry+0x20,100)
        contains=point[0]**2+point[2]**2<=10000
    else:
        q(gvt+0x78,0x35aedbc)
        for i,(x,z)in enumerate([(-100,-100),(-100,100),(100,100),(100,-100)]):w(geometry+0x10+12*i,x);w(geometry+0x18+12*i,z)
        put(geometry+0x40,struct.pack('<iiii',-100,-100,100,100));contains=abs(point[0])<=100 and abs(point[2])<=100
    calls=[]
    def hook(c,a,n,d):
        if a in [0x38704b8,0x35aedbc]:calls.append('contains')
    u.hook_add(UC_HOOK_CODE,hook)
    for r,v in [(UC_ARM64_REG_X0,provider),(UC_ARM64_REG_X1,handle),(UC_ARM64_REG_X2,pointptr),(UC_ARM64_REG_W3,mode),(UC_ARM64_REG_SP,0x200ff0),(UC_ARM64_REG_X30,0x300000)]:u.reg_write(r,v)
    u.emu_start(KINDS[kind]['entry'],0x300000,count=10000)
    accepted=bool(u.reg_read(UC_ARM64_REG_W0)&1)
    mode_active=kind=='enhancedBlock' or mode==0 or mode==provider_mode
    gate=not(e4 and e5 and provider_mode!=1) if kind=='area' else not e5
    geometry_called=valid and mode_active and gate
    expected=(contains if kind=='area' else not contains) if geometry_called else True
    assert accepted==expected,(kind,shape,point,mode,provider_mode,e4,e5,accepted,expected)
    assert bool(calls)==bool(geometry_called)
    return dict(kind=kind,shape=shape,point=point,mode=mode,providerMode40=provider_mode,entityRawE4=e4,entityRawE5=e5,geometryGenerationValid=valid,sourceGeometryContains=contains,accepted=accepted,geometryCalls=calls)

fixtures=[]
for kind in KINDS:
    for shape in ['circle','rect']:
        for point in [[0,0,0],[100,99999,0],[101,0,0],[60,500,80],[100,0,100],[-100,-99999,-100]]:
            for mode,pm,e4,e5,valid in [(1,1,0,0,True),(1,2,0,0,True),(0,2,0,0,True),(1,1,1,1,True),(1,2,1,1,True),(1,1,0,0,False)]:fixtures.append(fixture(kind,shape,point,mode,pm,e4,e5,valid))
names_path=REF/'recovered/native-class-name-index/names.json';names=json.loads(names_path.read_bytes())['classes'];classes=[]
for name in [v['name']for v in KINDS.values()]+['Physics::VCollisionCircle','Physics::VCollisionRect']:
    r=next(r for r in names if r['name']==name);addr=int(r['descriptor'],16)
    page=REF/f'android-runtime/movement-native-class-name-page-{hex(addr&~65535)}.bin';raw=page.read_bytes()[addr%65536:addr%65536+0x168]
    classes.append(dict(**r,descriptorBytesHex=raw.hex(),descriptorSha256=sha(raw),factoryRva=hex((struct.unpack_from('<Q',raw,0x160)[0]&0xffffffffffffff)-0x72faec6000)))
deps=[ROOT/'public/reference/native-combat/world-point-provider-loops.json',ROOT/'public/reference/native-combat/world-region-empty-query.json',ROOT/'public/reference/native-combat/world-region-grid-counts.json']
proof=dict(schemaVersion=1,authority='Retained registered native provider/shape constructors and whole original predicates on explicit prepared host state. Not actual refreshed map provider geometry or actor movement.',generator=dict(path=str(Path(__file__).relative_to(ROOT)),sha256=sha(Path(__file__).read_bytes())),helper=dict(path='src/native-world-provider-geometry.ts',sha256=sha((ROOT/'src/native-world-provider-geometry.ts').read_bytes())),nativeSource=dict(path=str(p),sha256=sha(p.read_bytes())),classNameSource=dict(path=str(names_path),sha256=sha(names_path.read_bytes())),dependencies=[dict(path=str(f.relative_to(ROOT)),sha256=sha(f.read_bytes()))for f in deps],registeredClasses=classes,
    factoryChains=[dict(name=name,slots=[dict(slot=hex(slot),target=hex(rel[slot]),bytesHex=data(rel[slot],0x44 if i==0 else 0x18).hex(),sha256=sha(data(rel[slot],0x44 if i==0 else 0x18)),instructions=dis(rel[slot],0x44 if i==0 else 0x18))for i,slot in enumerate(slots)])for name,slots in FACTORY_CHAINS],
    providers={kind:{k:hex(v)if isinstance(v,int)else v for k,v in info.items()}for kind,info in KINDS.items()},
    virtualBindings={hex(k):hex(rel[k])for k in [0x48f2770,0x48f2820,0x48f28d0,0x48f25f8,0x48b03c8,0x4b4fc78,0x4b4fcd0,0x4b4fd88,0x4b4fc30,0x4b4fd20,0x4b4fa08,0x4b2c330,0x4b4fae8,0x4bf14b0,0x4a46c70,0x4b6cc58,0x4b6cc60]},fixtures=fixtures,
    code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in REGIONS],
    contract=dict(registration='BlockEntity318=0 creates LimitMoveUnitBlock;318=1 creates EnhancedBlock. The resulting handle is retained at BlockEntity300/308 and appended by the category9 visitor. Area is separately registered concrete class; no live Area row observed.',
      predicate='After geometry handle/generation, mode and entity admission, Area returns geometry containment and Block/Enhanced return its inverse. Nonzero caller mode must equal provider40 for Area/Block; Enhanced omits that check.',
      entity='Block/Enhanced entity rawE5!=0 skips geometry and accepts. No semantic IgnoreCollision alias is inferred. Base CCMP guard rejects only rawE4!=0 &&rawE5!=0 &&provider40!=1. Fixtures admit provider50=0/no exclusion ID and provider44=0/no category switch.',
      circle='Concrete Physics::VCollisionCircle78 ->38704b8 ->4351768: inclusive XZ squared distance to resolved center, ignoring Y. Parentless literal center, initialized integer representation and valid frame admitted.',
      rect='Concrete Physics::VCollisionRect78 ->35aedbc: current bounds40..4c then four directed edge comparisons; boundary included. Fixtures admit no parent58, current clockwise authored rectangle corners/caches and integer common frame.',
      projection='3872c90 requests geometry virtual90, then calls2288500 through4a46c70. Refinement performs surface sampling through4a54c50 and geometry78 checks; geometryB0 fallback also exists. This is distinct from a navigation-point identity or the circle containment result.'),
    emulation=dict(fixtures=len(fixtures),targetInvocations=0,geometryStubs=0,actual='Whole concrete virtual70 bodies, original entity admission raw prefix/default branch and concrete Circle/Rect virtual78 bodies. Circle center getter/4351768 execute natively. No dictionary or geometry predicate stub.',admissions=['Prepared current geometry handle, generation and class, literal circle center/radius or explicit cached rectangle corners/bounds.', 'Provider50=0 and provider44=0; no exclusion list or category-specific entity admission. No frame conversion, parent-driven shape transform, current-world registration or projection execution.']),
    limits=['Actual refreshed candidate provider identities, modes, entity flags and geometry parameters remain unresolved. Existing all-empty category9 snapshots are separate guarded evidence, not a permanent provider-list assumption.', 'Does not supply unconditional world40fe138/41017d0 results. Prepared concrete inputs can now provide a predicate result to existing traversal helpers.', 'Projection geometry90 implementations and2288500 refinement are retained static routes only, not executed fixtures. Ground/material/height/navmesh and position commit remain separate.', 'No source-bound map polygon/actor installation join for these prepared Circle/Rect shapes; other geometry families remain unsupported. No Game/existing proof edits or native/UI operations.'])
out=ROOT/'public/reference/native-combat/world-provider-geometry.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(dict(path=str(out),fixtures=len(fixtures),sha256=sha(out.read_bytes())))
