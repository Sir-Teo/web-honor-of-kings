#!/usr/bin/env python3
"""Original Flash fallback wrapper with real five-map geometry and original delta."""
from pathlib import Path
import sys,struct,json,hashlib
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'tools/extraction';sha=lambda b:hashlib.sha256(b).hexdigest();sys.path.insert(0,str(D))
# Reuse the already proved byte-key scratch-storage adapter. It changes only
# host container storage, never original geometry/branch/height instructions.
patch={};canonical=D/'build_native_arthur_poststep_navigation.py';s=canonical.read_text();exec(compile(s[:s.index('from unicorn import UC_HOOK_CODE')],str(canonical),'exec'),patch)
import native_navigation_stateless_oracle as oracle_module
original_factory=oracle_module.create_oracle;oracle_module.create_oracle=patch['create_oracle']
outer=D/'build_native_flash_outer_optimized.py';s=outer.read_text();ns={'__file__':str(outer)}
try:exec(compile(s[:s.index('groundFixtures=')],str(outer),'exec'),ns)
finally:oracle_module.create_oracle=original_factory
u=ns['u'];B=ns['B'];pg=ns['pg'];Q=ns['Q'];W=ns['W'];T=ns['T'];POS=ns['POS'];ENT=ns['ENT'];entity=ns['entity']
from unicorn.arm64_const import *
from unicorn import UC_HOOK_CODE
from core_code import data,dis,rel
REF=Path('/Users/teodev/Developer/hok-reference/recovered');capture=REF/'arthur-solo/poststep-height-inputs-1029-ba';cap=json.loads((capture/'summary.json').read_bytes())
assert cap['stableUsedBytes']and cap['usedMappingsEqual']and cap['values']['globalStatePointer']=='0x0'
state=bytes.fromhex(cap['values']['globalStateHex']);assert state==bytes(23)+b'\x70';ns['ensure'](0x4d6c3f0,state)
DYNAMIC=B+0x860000;Q(entity+0xb0,DYNAMIC);W(entity+0xb8,7);W(DYNAMIC+0xc,7)
trace=[]
def point(a):return list(struct.unpack('<iii',u.mem_read(a,12)))
def observe(uc,pc,size,_):
 if pc in [0x2383444,0x23834ec,0x2384060]:
  di,si=(1,2)if pc==0x2383444 else(2,3)if pc==0x23834ec else(2,4)
  trace.append(dict(kind='argument-forward',rva=hex(pc),displacementArgument=di,displacement=point(uc.reg_read(UC_ARM64_REG_X0+di)),stateArgument=si,statePointer=hex(uc.reg_read(UC_ARM64_REG_X0+si))))
 if pc in [0x3df4c64,0x3df4dd8,0x23878c0,0x238686c]:trace.append(dict(kind='native-call',rva=hex(pc)))
u.hook_add(UC_HOOK_CODE,observe)
def accepted(p):
 ptr=B+0x870000;u.mem_write(ptr,struct.pack('<iiiBBH',*p,0,1,0));pg['execute'](0x237f228,[ENT,ptr,0]);return bool(u.reg_read(UC_ARM64_REG_W0)&1)
def fixture(current,delta,b0=70,b4=30,dynamic=0):
 currentAccepted=accepted(current);requested=[(a+b+2**31)%2**32-2**31 for a,b in zip(current,delta)];requestedAccepted=accepted(requested)
 trace.clear();u.mem_write(POS,struct.pack('<iiiBBH',*current,0,1,0));W(T+0xb0,b0);W(T+0xb4,b4);W(DYNAMIC+0x80,dynamic)
 DELTA=B+0x850000;OUT=DELTA+0x200;u.mem_write(DELTA,struct.pack('<iiiBBH',*delta,0,1,0));u.mem_write(OUT,bytes([0xaa])*0x38)
 pg['execute'](0x2383444,[ENT,DELTA,0x4d6c3f0,0,0,0,0,0,OUT])
 raw=bytes(u.mem_read(OUT,0x38));assert bytes(u.mem_read(0x4d6c3f0,24))==state
 return dict(current=current,displacement=delta,physicalB0=b0,physicalB4=b4,entityHeightTerm80=dynamic,currentPointAccepted=currentAccepted,requestedPointAccepted=requestedAccepted,
  result=dict(positionRaw=list(struct.unpack_from('<iii',raw)),outputStatus=struct.unpack_from('<i',raw,0x30)[0],metadata=raw[0x34],ownerE0=raw[0x35]),rawResultHex=raw.hex(),calls=trace.copy())
pairs=[([0,70,0],[4000,0,0]),([-13164,70,77],[4000,0,0]),([54000,70,0],[4000,0,0]),([-90000,37,-90000],[-5000,0,-5000]),([-9164,70,77],[-4000,0,0]),([0,70,0],[0,0,0]),([-90000,37,-90000],[0,0,0]),([-16813,0,-17192],[990,0,0]),([0,-70,0],[2828,0,2828]),([0,70,0],[-2828,0,-2828]),([-58000,20,-17000],[-4000,0,0]),([-60000,20,-17000],[4000,0,0])]
fixtures=[fixture(c,d)for c,d in pairs]
for b0,b4,dynamic in [(900,-30,0),(-50,70,-11),(2147483647,1,0),(0,0,50),(-70,-30,-90)]:
 for c,d in [([0,70,0],[4000,0,0]),([0,70,0],[0,0,0]),([-90000,37,-90000],[-5000,0,-5000])]:fixtures.append(fixture(c,d,b0,b4,dynamic))
assert fixtures[0]['result']==dict(positionRaw=[4000,30,0],outputStatus=0,metadata=0,ownerE0=0)
assert fixtures[1]['result']['positionRaw']==[-9668,30,76]
assert fixtures[2]['result']['positionRaw']==[54150,30,0]
assert fixtures[3]['result']==dict(positionRaw=[-90000,37,-90000],outputStatus=70,metadata=0,ownerE0=1)
assert fixtures[4]['result']['positionRaw']==[-11709,30,1714]
for f in fixtures:
 entries=[e for e in f['calls']if e['kind']=='argument-forward'];assert len(entries)==3
 assert all(e['displacement']==f['displacement']and e['statePointer']=='0x4d6c3f0'for e in entries)
ranges=[('whole fallback transform wrapper',0x2383444,0xa8),('whole navigation receiver gate',0x23834ec,0x28c),('whole ordinary navigator',0x2384060,0x61c),('height arithmetic consumer',0x22ceb68,0x84),('outer fallback argument producer',0x2388f78,0x58)]
deps=[ROOT/'public/reference/native-combat/flash-outer-optimized.json',ROOT/'public/reference/native-combat/arthur-five-map-core.json',ROOT/'public/reference/native-combat/arthur-poststep-navigation.json',ROOT/'public/reference/native-navigation/stateless-primary-resolver.json',ROOT/'src/native-flat-navigation-mesh-profile.ts',ROOT/'src/native-flat-navigation-stateless.ts',ROOT/'src/native-navigation-recovery.ts',canonical,outer]
proof=dict(schemaVersion=1,scope='Original2383444/23834ec/2384060 Flash fallback using original displacement, actual retained five-map geometry, captured null state and explicit height terms. No target execution.',
 dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],helper=dict(path='src/native-flash-fallback-navigation.ts',sha256=sha((ROOT/'src/native-flash-fallback-navigation.ts').read_bytes())),
 capturedState=dict(summaryPath=str(capture/'summary.json'),summarySha256=sha((capture/'summary.json').read_bytes()),rva='0x4d6c3f0',bytesHex=state.hex(),pointer=0,generation=0,stableUsedBytes=True),
 policy=dict(initializedFrame=0,masks=[129,0,0],entityF4=1,entityE4E7=[0,0],entityFA=1,registryKeys=[0,5,6,13,14],heightParentNull=True,componentAbsMax=100000,displacementXZAbsMax=6000,displacementY=0),
 code=[dict(name=n,rva=hex(a),length=l,sha256=sha(data(a,l)),bytesHex=data(a,l).hex(),instructions=dis(a,l))for n,a,l in ranges],
 pointerFixups={hex(k):hex(rel[k])for k in [0x4a54bc8,0x4a54bd0,0x4a54bf0]},emulation=dict(targetInvocations=0,geometryOutputStubs=0,endpointOutputStubs=0,fixtures=fixtures,
 adapters=['Previously proved byte-key find/reserve/append scratch storage adapter; original branch/geometry instructions unchanged.','Captured null movement-state bytes and chosen full primary geometry relocated to host memory; actual five-map admission retained.','Current transform position, rawB0/B4 and dynamic term80 are prepared inputs; original height arithmetic executes.']),
 contract=dict(arguments='Outer2388d30 retains originalx1 displacement inx21;2388f78 passes that aswrapperX1. Global4d6c3f0 is the null MoveDirectionState handle. ReceiverX2 and navigatorX2 retain original displacement, not zero.',
  normal='Point/segment selection and null-state wall resolver determine XYZ. ResultY=max(wrap32(dynamic80+geometryY+deltaY),wrap32(B4+geometryY)); rawB0 is NOT an extra floor in this wrapper.',
  early='True inputXZzero or no selected point/segment node copies actual currentXYZ, retains status rawB0 and sets result35=1. Geometry/height are not invented for this early path.',
  outputs='Result34 is frame0 metadata here; result35 is copied into ownerE0 by the outerwrapper. Direct fallback itself returns the structured result; it does not commit actor position.'),
 limits=['Ordinary nav fallback is source-selected only after optimized search failure. Direct fixtures exercise it independently and do not claim every input reaches that outer branch.',
  'Chosen primary900cell cache, actual five-map domain and null-state admission remain explicit; no fresh all-cell equality or live Flash cast.',
  'The port retains unsupported for rare post-ring rational repair, out-of-domain steps, alternate state/frame/masks and different height/parent policy.',
  'Later41017d0,keepY,physical commit and Leave remain separate.'],generator=dict(path='tools/extraction/build_native_flash_fallback_navigation.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-fallback-navigation.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
