"""Bounded offline search receipt. This never admits an ActorInfo installer."""
import sys,json,struct,hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];REF=Path('/Users/teodev/Developer/hok-reference')
sys.path.insert(0,str(REF/'recovered/angela-s3-particle-transform'))
import core_code as c
from capstone import Cs,CS_ARCH_ARM64,CS_MODE_ARM
sha=lambda b:hashlib.sha256(b).hexdigest();cs=Cs(CS_ARCH_ARM64,CS_MODE_ARM)
manifest=json.loads((c.p.parent/'manifest.json').read_bytes());assert sha(c.b)==manifest['derivedSha256']
intervals=[];pairs=[];slotCandidates=[]
for segment in c.ss:
 if not segment['p_flags']&1:continue
 start=max(segment['p_vaddr'],0x2100000);end=min(segment['p_vaddr']+segment['p_filesz'],0x4540000)
 if start>=end:continue
 raw=c.data(start,end-start);intervals.append(dict(start=hex(start),endExclusive=hex(end),sha256=sha(raw)))
 for j,(word,) in enumerate(struct.iter_unpack('<I',raw)):
  address=start+4*j
  if (word&0xffc00000)==0xf9400000 and ((word>>10)&4095)==0x988//8:
   # Syntactic candidate only: selected page appears in seven preceding instructions.
   window=list(cs.disasm(c.data(address-28,48),address-28))
   if any(i.mnemonic=='adrp'and '#0x4a4b000'in i.op_str for i in window):
    slotCandidates.append(dict(rva=hex(address),bytesHex=c.data(address-28,48).hex(),instructions=[f'{i.address:x}: {i.mnemonic} {i.op_str}'for i in window]))
  if ((word>>15)&127)in[44,22,11] and (word&0x3b400000)==0x29400000:
   one=list(cs.disasm(c.data(address,4),address))
   if one and one[0].mnemonic=='ldp'and '#0xb0]'in one[0].op_str:
    pairs.append(dict(rva=hex(address),operands=one[0].op_str))
assert len(slotCandidates)==10 and len(pairs)==1973
nonStackInteger=[r for r in pairs if r['operands'].startswith('w')and '[sp,'not in r['operands']]
folder=ROOT/'public/reference/native-combat'
code=[]
for name,address,size in [
 ('ActorRoot ordinary pre-init constructs Entity',0x387b944,0x360),
 ('ActorRoot display init event4 boundary',0x388093c,0x28),
 ('Entity shape property initialized empty',0x392bf7c,0x5c),
 ('Scripted CreateCollisionSphere center/radius inputs',0x2228440,0x74),
 ('SCollisionComponent shape inputs and kind branch',0x2ca0f58,0x30),
 ('SCollisionComponent own center/sizeX sphere writes',0x2ca10cc,0x60),
 ('Distinct controller-selected Entity sphere writer',0x359c3d4,0x40),
 ('Separate cfg packet writes ActorStaticData204/1f8',0x2a1ccd8,0x30)]:
 raw=c.data(address,size);code.append(dict(name=name,rva=hex(address),length=size,bytesHex=raw.hex(),sha256=sha(raw)))
schemaPath=REF/'recovered/attack-actorinfo-schema/schemas.json';schema=json.loads(schemaPath.read_bytes());info=next(x for x in schema['classes']if x['name']=='CActorInfo');fields=[m for m in info['members']if m['name']in['collisionType','iCollisionCenter','iCollisionSize']];assert [m['nativeFieldOffset']for m in fields]==[0xb0,0xb4,0xc0]
proof=dict(schemaVersion=1,authority='Bounded offline source gap receipt; no ActorInfo-to-runtime shape assignment or universal negative claim.',nativeImage=dict(path=str(c.p),sha256=sha(c.b),manifestSha256=sha((c.p.parent/'manifest.json').read_bytes())),dependencies=[dict(url='/reference/native-combat/'+name,sha256=sha((folder/name).read_bytes()))for name in['collision-resource-route.json','collision-geometry-policy.json','shape-installation-policy.json','actor-collision-config.json']],nativeActorInfoFields=dict(schemaPath=str(schemaPath),schemaSha256=sha(schemaPath.read_bytes()),members=fields),search=dict(executableIntervals=intervals,scope='Mapped executable bytes intersected with RVA[2100000,4540000). Fixed4byte alignment. Only two explicit instruction-pattern queries; not a full dataflow/xref analysis.',sphereHelper=dict(slot='0x4a4b988',originalRelocationTarget=hex(c.rel[0x4a4b988]),candidateRule='64-bit unsigned LDR immediate988, preceding28bytes contain ADRP page4a4b000, Capstone contiguous48byte window. Syntactic candidates; page/base/indirect flow beyond window not exhaustively resolved.',count=len(slotCandidates),candidates=slotCandidates),pairLoad=dict(rule='LDP decoded with literal+B0; candidate pair-encoding prefilter; all element widths retained for inventory count. Narrow review selected W-register pairs whose printed base is notSP.',totalCount=len(pairs),completeInventorySha256=sha(json.dumps(pairs,sort_keys=True).encode()),reviewedNonStackIntegerCandidates=nonStackInteger,qualification='Stack/vector/64-bit pairs and register-indirect/other offsets are not fully traced. An offset match is not a CActorInfo type identity. This query only closes the scalar-load inventory blind spot for these explicit W pair candidates.')),code=code,findings=[dict(status='source-bound',claim='Native CActorInfo reflected collision fields areB0/B4/C0. ManagedCActorInfo offsetsC0/D0/DC and stCActorInfoCC/D0/DC are distinct layouts.'),dict(status='unresolved',claim='ActorRoot+b0 asset and Entity+2f0 are source-bound, but selected field transfer into the query-selected current shape is not joined.'),dict(status='source-bound-conditional',claim='SCollisionComponent own type2/Pos/Size.x creates sphere and writes localcenter/radius without /2. No selected ActorInfo→that component or body-shape installation is established.'),dict(status='qualified-distinct-writer',claim='359c3d4 requests Sphere through owner Entity+2f0 and writes radius84 from ownerStatic204.2a1ccd8..cd04 copies a separate cfg packet30..38→static204..20c,24..2c→static1f8..200. Controller route, selected property mode/index/layer and target-body query role remain unjoined. It is not admitted as an override of the selected normal body collider.'),dict(status='unresolved-next-seed',claim='Event4 from388093c..960 dispatches ActorRoot+30 through3cdd028, selected recipientvirtual48. charged_routes owns contract and native_arthur sole coordinated passive capture. Listener identity/branch and its exact parameter/reflection suppliers are the concrete next seed.')],admission=dict(actualActorInfoInstallerEstablished=False,effectiveCurrentNativeShapeAdmitted=False,newRuntimeHelper=False,gameChanges=False,targetCalls=0,targetWrites=0,newLiveReads=0),limits=['A matching configured radius and observed finalshape cannot prove constructor causality, selected body layer or absence of later mutation.','Same Sphere allocator or owner Entity does not prove identical indexed property selection, ordinary actor lifecycle or query role.','Literal helper slot and selected pairload queries exclude aliases, longer register propagation, reflection/parameter interpreters, resource graphs and uninspected ranges. No universal absence claim.','No scaling relation to render/model/battleScale or inferred radius multiplier. Existing configured browser choice remains qualified.','Default actor graph/listener, ordinary constructor notification ordering and selected actual geometry overrides remain open.'])
assert c.rel[0x4a4b988]==0x22db67c
out=folder/'actor-collision-assignment-gap.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),'slotCandidates',len(slotCandidates),'pairCandidates',len(nonStackInteger))
