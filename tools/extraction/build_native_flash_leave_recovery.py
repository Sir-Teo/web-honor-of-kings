#!/usr/bin/env python3
"""Conditional original Leave recovery workers with actual five-map geometry."""
from pathlib import Path
import sys,struct,json,hashlib
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'tools/extraction';sys.path.insert(0,str(D))
s=(D/'build_native_flash_fallback_navigation.py').read_text();ns={'__file__':str(D/'build_native_flash_fallback_navigation.py')};exec(compile(s[:s.index('trace=[]')],str(D/'build_native_flash_fallback_navigation.py'),'exec'),ns)
u=ns['u'];B=ns['B'];pg=ns['pg'];ensure=ns['ns']['ensure'];ENT=ns['ENT'];entity=ns['entity'];W=ns['W'];Q=ns['Q']
from core_code import *
from unicorn.arm64_const import *
from unicorn import UC_HOOK_CODE
for a,n in [(0x2389050,0x1c4),(0x23893f0,0x218),(0x237fa68,0x58c),(0x2380100,0xd0)]:ensure(a,data(a,n))
ensure(0x4c01878,struct.pack('<ii',1000,2000));ensure(0x4c01690,bytes.fromhex('00000000000000000000000000010000'))
W(B+0x811010,4000);W(B+0x811014,2000)
fixtures=[];tr=[]
def point(a):return list(struct.unpack('<iii',u.mem_read(a,12)))
def hook(uc,pc,size,_):
 if pc==0x237fe1c:tr.append(dict(rva=hex(pc),current=point(uc.reg_read(UC_ARM64_REG_X1)),candidate=point(uc.reg_read(UC_ARM64_REG_X2)),radius=uc.reg_read(UC_ARM64_REG_W4)))
 if pc in [0x237fd08,0x2380100,0x35b5654]:tr.append(dict(rva=hex(pc),trial=point(uc.reg_read(UC_ARM64_REG_X1)),center=point(uc.reg_read(UC_ARM64_REG_X2))))
 if pc==0x237fa68:tr.append(dict(rva=hex(pc)))
u.hook_add(UC_HOOK_CODE,hook)
def run(completed,c,p,d,radii):
 ensure(0x4c01878,struct.pack('<ii',*radii))
 P=B+0x870000;u.mem_write(P,struct.pack('<iiiBBH',*c,0,1,0)+struct.pack('<iiiBBH',*p,0,1,0)+struct.pack('<iiiBBH',*d,0,1,0)+bytes(16));tr.clear()
 pg['execute'](0x23893f0 if completed else 0x2389050,[ENT,P,P+32,P+48]if completed else[ENT,P,P+16,P+32,P+48,0,0,0])
 out=list(struct.unpack('<iii',struct.pack('<QI',u.reg_read(UC_ARM64_REG_X0),u.reg_read(UC_ARM64_REG_W1))))
 fixtures.append(dict(completed=completed,current=c,initial=p,direction=d,radiusA=radii[0],radiusB=radii[1],positionRaw=out,success=bool(u.mem_read(P+48,1)[0]),calls=tr.copy()))
for radii in [(1000,2000),(500,1500),(2000,3000)]:
 for c,p,d in [([0,70,0],[4000,70,0],[1000,0,0]),([-13164,70,77],[-9164,70,77],[1000,0,0]),([-9164,70,77],[-5164,70,77],[1000,0,0]),([-90000,37,-90000],[-95000,37,-95000],[-707,0,-707]),([54000,70,0],[58000,70,0],[1000,0,0]),([-9164,70,77],[-5164,70,77],[0,0,0]),([0,70,0],[300,70,0],[707,0,707])]:
  for completed in [False,True]:run(completed,c,p,d,radii)
sha=lambda b:hashlib.sha256(b).hexdigest()
ranges=[('whole initial-invalid recovery',0x2389050,0x1c4),('whole completed-current-invalid recovery',0x23893f0,0x218),('whole perpendicular fallback',0x237fa68,0x2a0),('whole radius clamp',0x237fe1c,0x20c),('whole entity projection wrapper',0x237fd08,0x114),('whole physical projection receiver',0x2380100,0xd0),('whole segment extension',0x237f7e4,0x19c),('Physics table initializer prefix',0x2baa6bc,0xdc),('trig rational constants',0x434fc04,0x60)]
globalPath=Path('/Users/teodev/Developer/hok-reference/volume-0/d35a73e1a13e5716.bin');globalBytes=globalPath.read_bytes()
rows=[dict(id=i,value=v,byteOffset=o,rawHex=globalBytes[o:o+8].hex())for i,v,o in [(928,4000,7240),(929,2000,7248)]]
assert all(struct.unpack_from('<Ii',globalBytes,r['byteOffset'])==(r['id'],r['value'])for r in rows)
deps=[ROOT/'public/reference/native-combat/flash-fallback-navigation.json',ROOT/'public/reference/native-combat/flash-leave.json',ROOT/'public/reference/native-combat/arthur-five-map-core.json',ROOT/'public/reference/native-combat/arthur-primary-projection.json',ROOT/'public/reference/native-combat/flash-optimized-search.json']
proof=dict(schemaVersion=1,scope='Original2389050/23893f0 through actual original five-map35b5654 geometry, conditioned on explicit supplied BSS radii. No target operations.',
 dependencies=[dict(path=str(p.relative_to(ROOT)),sha256=sha(p.read_bytes()))for p in deps],helper=dict(path='src/native-flash-leave-recovery.ts',sha256=sha((ROOT/'src/native-flash-leave-recovery.ts').read_bytes())),
 globalTable=dict(path=str(globalPath),sha256=sha(globalBytes),rows=rows),
 recoveryRadii=dict(radiusARva='0x4c01878',radiusBRva='0x4c0187c',valuesRecovered=False,fixtureValues='Explicit host provider pairs1000/2000,500/1500,2000/3000; none is asserted as source default.'),
 code=[dict(name=n,rva=hex(a),length=l,bytesHex=data(a,l).hex(),sha256=sha(data(a,l)),instructions=dis(a,l))for n,a,l in ranges],
 pointerFixups={hex(k):hex(rel[k])for k in [0x4a58528,0x4a584c8,0x4a54b60,0x4a54b58,0x4a54b70,0x4a54b40,0x4b2c708,0x4bf13c8]},
 emulation=dict(fixtures=fixtures,targetInvocations=0,projectionOutputStubs=0,endpointOutputStubs=0,actualMapCount=5,adapters=['Previously proved five-map oracle and byte-key scratch storage adapter.','Prepared masks129/0/0, frame0 initialized, actual retained primary geometry and B9false5/6 conversions.','RadiiA/B are explicit host inputs; source extension config928/929=4000/2000.']),
 contract=dict(initial='2389050 tests initial94 with radiusA then radiusB via237fe1c; failure and nonzero direction select perpendicular fallback237fa68.',completed='23893f0 constructs current minus normalize(direction,radiusA/B); it then uses the same237fe1c and perpendicular fallback. This is backward recovery, not an unchanged-current assumption.',radiusClamp='237fe1c retains candidate if XZdistanceSquared<radiusSquared; otherwise candidate=current+normalize(candidate-current,radius).',projection='237fd08/2380100 calls237f7e4(current,candidate), extending from candidate through current by min(trunc(distance*4000/10000),2000);35b5654 receives that trial and the clamped candidate as center. This is segment projection, not point acceptance.',perpendicular='Original angle numerator2827440 denominator1800000 yields frozen tableindex1024,sine10000,cosine0. Two probes use normalized(directionZ,0,-directionX) and its negative, at radiusA.',failure='Final geometry failure still returns the last candidate packet with successfalse. Caller381221c must select its own completion-dependent fallback; returned failure point is not committed.',ground='These recovery workers return geometryY or failed candidateY.381221c separately applies height/postprocessor and physical request.'),
 limits=['Recovery radii BSS values have no retained binding; production invalid-point Leave remains unsupported without an explicit radius provider.', 'Whole381221c is not executed in these fixtures; existing flash-leave proof retains exact caller selection with explicit recovery success/failure.', 'Retained five-map/frame0/masks129/0/0 and unchanged primary cache are explicit policy; no source live cast.', 'Conditional helper is bounded to horizontal direction, same initial/currentY, radii1..6000 and componentsabs<=100000; rare post-ring navigation remains outside this projection path.'],
 generator=dict(path='tools/extraction/build_native_flash_leave_recovery.py',sha256=sha(Path(__file__).read_bytes())))
out=ROOT/'public/reference/native-combat/flash-leave-recovery.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
