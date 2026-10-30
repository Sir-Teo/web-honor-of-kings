"""Reconcile retained guarded query selection with original code; no live access."""
import hashlib,json,struct,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
REC=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REC/'angela-s3-particle-transform'))
import core_code as c
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(c.b)=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
expected={
'current-actor-message-receiver-1029-dv':'864cf4b099f8a70bbd9b32e1da5a4ee100aac281d285199ab72854c7b6744a68',
'current-actor-message-table-1029-dw':'e4095355a3673ff24568e36bad65ccbfb7e12d5707f2a5ee5f324753a3875656',
'current-actor-listener-callbacks-1029-ea':'be02f97c7340ab9e58272b0b4613586ba008de0bddc80b8d78c1d2703b2057a4',
'current-actor-creation-policy-1029-ec':'afea6bfe589c33676fe958984d1ff942b0f0cd8b8f2d0a046790e37bef477a17',
'current-actor-policy-callbacks-1029-ee':'ca40f52f2d373ed018560f7724b9d91d9d15d77d5101ccaf61f99f7dbe73ebaa',
'current-query-shape-scene-1029-eh':'34255b8aab616e35b087fb1ecec64ae498fe4021d0500ce3a7e5823a7ae625d4',
'current-query-shape-indexed-1029-el':'5e6c9ddc2e585acc5c4b579e59c0e3e0777ae61d773794e744ef696efc7387f5'}
deps=[];reports={}
for name,digest in expected.items():
 path=REC/'arthur-solo'/name/'summary.json';raw=path.read_bytes();assert sha(raw)==digest
 d=json.loads(raw);assert d['stableUsedBytes'] and d['usedMappingsEqual']
 assert d['host']=='0x6ee8ac4fb8' and d['hostGeneration']==2393 and d['hero']==169 and d['frame5c']==273465 and d['frameRunning48']==False
 reports[name]=d;deps.append(dict(path=str(path),sha256=digest,wholeMapsEqual=d['mapsEqual'],usedMappingsEqual=d['usedMappingsEqual']))
el=reports['current-query-shape-indexed-1029-el'];q=el['queryShape']
assert q['queryMode60']==1 and q['selectorFlag50']==0 and q['index']==0
assert q['entityGeneration']==2369 and q['containerGeneration']==q['containerExpectedGeneration']==12
assert q['actualGeneration']==q['expectedGeneration']==160 and q['constant2Source'] and q['localCenter38']==[0,200,0] and q['raw84']==q['effective88']==500 and q['ratio34']==1
# Validate the underlying typed handle/owner bytes, preserving ARM top-byte tags.
rawReceipts=[]
base=REC/'arthur-solo/current-query-shape-indexed-1029-el'
for name in ['host-logical-entity-handle2f0','logical-entity-header','query-indexed-container-handle80','query-indexed-container-header','query-indexed-selected-shape-handle','query-shape-owner-header','query-sphere-fields','query-shape-kind-source']:
 path=base/(name+'.bin');raw=path.read_bytes();assert raw==(base/(name+'-end.bin')).read_bytes()
 rawReceipts.append(dict(name=name,path=str(path),length=len(raw),sha256=sha(raw),bytesHex=raw.hex()))
read=lambda name:(base/(name+'.bin')).read_bytes()
U64=lambda b,o:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
U32=lambda b,o:struct.unpack_from('<I',b,o)[0]
assert U64(read('host-logical-entity-handle2f0'),0)==int(q['entity'],16)
assert U32(read('host-logical-entity-handle2f0'),8)==q['entityGeneration']
assert U64(read('query-indexed-container-handle80'),0)==int(q['container'],16)
assert U32(read('query-indexed-container-header'),0x50)==0
assert U64(read('query-indexed-selected-shape-handle'),0)==int(q['pointer'],16)
assert U32(read('query-indexed-selected-shape-handle'),8)==q['actualGeneration']
assert U64(read('query-shape-owner-header'),0x18)==int(q['entity'],16)
assert U32(read('query-shape-owner-header'),0x20)==q['entityGeneration']
fields=read('query-sphere-fields')
assert list(struct.unpack_from('<iii',fields,0x38))==q['localCenter38']
assert U32(fields,0x84)==U32(fields,0x88)==500 and U32(fields,0x34)==1 and fields[0x30]==0
# This table is actual retained runtime data; do not substitute encoded original rodata.
tp=REC/'arthur-solo/current-actor-message-table-1029-dw/actor-message-jump-table10fae60.bin'
table=tp.read_bytes();assert len(table)==108
branch=0x3900f88+4*struct.unpack_from('<H',table,6)[0];assert branch==0x3901058
regions=[]
for label,rva,length in [
('Hit query direct versus indexed selection',0x2f4b050,0x80),
('Controller query same indexed selector',0x358ae9c,0xac),
('Selected kind method',0x3888c88,0x10),
('Generic shape owner/property installation',0x3885330,0x1bc),
('Shape property indexed/direct assignment',0x370ccd4,0x194),
('ActorRoot initialization event ordering',0x38761c0,0x18c),
('ActorRoot startup entry and type callback',0x38766fc,0xb4),
('ActorType callback map dispatch',0x25e3bd4,0x7c),
('ActorType signed binary search',0x25e2f88,0x74),
('ActorType callback inline forwarder',0x3ad4974,0xc),
('Selected message4 branch',0x3901058,0x100),
('Event4 nested handle getter',0x3879018,0x12c),
('Event4 display continuation',0x3906290,0x154),
('Current hero creator target',0x3f7182c,0x21c),
('Current monster creator target',0x3f71b24,0x2ec),
('Base controller initialization/policy call',0x3585e10,0xe0),
('Selected creation policy forwarder',0x2683758,0x14),
('Creation policy inline callback',0x3ad62b0,0x10),
('Unbound default initializer callback seed',0x3586ab0,0x24),
('Scene activation registration boundary',0x35c7d7c,0xb4)]:
 raw=c.data(rva,length);regions.append(dict(label=label,rva=hex(rva),length=length,sha256=sha(raw),bytesHex=raw.hex(),assembly=c.dis(rva,length)))
external=REC/'actor-collision-message4-source-1029-dw'
ap=external/'analysis.json';assert sha(ap.read_bytes())=='14fee03de3963f287703acf9d523763acdaa90e6e6cf5da4c7ccb3ee6106242b'
fp=external/'type-callback-fixtures.json';fixtures=json.loads(fp.read_bytes());assert len(fixtures['fixtures'])==25
proof=dict(schemaVersion=1,authority='Original recovered ARM64 plus accepted guarded passive captures; selected final state and installed callback identities, not observed creation execution.',nativeImage=dict(path=str(c.p),sha256=sha(c.b)),dependencies=deps,externalEvent4Analysis=dict(path=str(ap),sha256=sha(ap.read_bytes())),currentAnchor={k:el[k]for k in ['pid','bias','root','host','hostGeneration','hero','frame5c','logical80']},selectedQueryShape=q,typedQueryReceipts=rawReceipts,currentScene=el['scene'],actualMessage4Table=dict(path=str(tp),sha256=sha(table),index=3,branchRva=hex(branch)),creationRegistrations={n:reports[n]['headers']for n in ['current-actor-listener-callbacks-1029-ea','current-actor-creation-policy-1029-ec','current-actor-policy-callbacks-1029-ee']},code=regions,originalActorTypeLookupFixtures=dict(path=str(fp),sha256=sha(fp.read_bytes()),**fixtures),findings=[
'Current host ActorRoot+2f0 Entity is valid generation2369 and uses property mode1. The query path selects its valid container generation12, whose flag50=0 selects index0. The chosen24byte handle names shape generation160; its owner18/+20 matches the exact Entity/generation. This binds query role, not merely an arbitrary Sphere allocation.',
'Actual selected virtualA0 source is3888c88 returning constant2. Current flags30=0, numericratio34=1, localCenter38=[0,200,0], raw84=500 and effective88=500. These are current fields only; this capture did not execute a collision query, constructor or setter.',
'Original generic installer3885330 passes own shape handle to Entity+60 property370ccd4 and retains Entity handle at shape18/+20/+28. Mode1 writes the selected indexed source; mode0 writes direct+68. This explains the owner/property contract, but the producer invoking it for this particular shape remains unknown.',
'Fresh actual message4 dispatch table selects3901058. The branch copies a nested valid HANDLE from3879018 into recipient158 and ends through owner UnityObject message3. It is not a position packet, and no direct ActorInfo collision field transfer is established in the inspected branch. This does not exclude nested callback effects.',
'ActorRoot initialization requests separate event23 after display/event4. Startup invokes a signed ActorType map callback. Current keys0/1 have installed forwarder3ad4974 and actual creator slots4bc72f0/4bc72f8 select3f7182c/3f71b24. Current hostA8=0 selects policyvirtualC0→2683758, with five primary inline callbacks3ad62b0. These are current registrations; startup/event dispatch execution was not observed.',
'Scenevirtual78→35c7d7c consumes Entity identity/handle and invokes registration bookkeeping in the inspected function. No ActorInfo geometry supplier is positively joined in that inspected boundary.'
],admission=dict(querySelectedCurrentShapeEstablished=True,currentShapeFieldsEstablished=True,actorInfoInstallerEstablished=False,allNormalActorsGeneralization=False,newRuntimeHelper=False,gameChanges=False,targetCalls=0,targetWrites=0,newLiveReads=0),limits=[
'One retained host169 in one paused context; no hero/lane/jungle-wide installed geometry claim.',
'Whole maps changed during EL capture, but every used mapping/endpoint pair and source guard passed; retain both facts.',
'Configured center/radius equality does not prove constructor causality, scaling, later overrides or lack of overrides.',
'Controller359c3d4 static204 sphere writes remain a separate qualified route until lifecycle and selected property argument are joined.',
'ActorType fixtures execute only original map lookup/search against prepared offline maps and callback recorder. They establish dispatch mechanics, not callback creation effects.',
'Original relocation targets are static code identity, not automatically current installed slots; only captured slots/virtual methods carry current identity.',
'No proof that event4, event23, selected creation policy or scene activation executed for the captured current shape.'
],nextSeed=dict(rva='0x3586ab0',contract='Base controller initializer tail-forwards incoming ActorRoot handle to global root+520 object inlinefunctor5fc virtual10. Current callback identity requested header-only from sole live reader. SourceHero98 conditional gates remain separate; do not infer invocation or geometry semantics.'))
out=ROOT/'public/reference/native-combat/actor-query-selected-shape.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),out)
