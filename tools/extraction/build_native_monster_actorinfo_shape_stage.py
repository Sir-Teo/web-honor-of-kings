"""Monster initializer D0 geometry stage and owned Azure current corroboration."""
import hashlib,json,struct,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2];REC=Path('/Users/teodev/Developer/hok-reference/recovered')
sys.path.insert(0,str(REC/'angela-s3-particle-transform'));import core_code as c
from native_source_thunk import resolve
from native_monster_actorinfo_shape_stage_fixtures import fixtures
sha=lambda b:hashlib.sha256(b).hexdigest()
assert sha(c.b)=='6af82b5f4baaf6cf86140dd25f5cfceb943c2ab9b81af5569da53abb2f481d40'
expected={
'current-map-group-actor-chain-1029-fc':'51738ef69263a5a1511caa55b8ed92a9e21817505845b06433b3ca5d473c0b97',
'current-azure-geometry-owner-headers-1029-fh':'111eebae95fecbad015646053a00d7eac95a1e2dc0bf25a0ae0e6c2bdf348ae2',
'current-azure-shape-policy-key0-1029-fk':'1042022d1046f5ffa07d3ca3195cef0bf4910bfc6dab855a282aaff87b0573cb'}
deps=[];reports={}
for name,h in expected.items():
 p=REC/'arthur-solo'/name/'summary.json';raw=p.read_bytes();assert sha(raw)==h
 d=json.loads(raw);assert d['stableUsedBytes']and d['usedMappingsEqual']and d['hostGeneration']==2393 and d['frame5c']==273465 and d['frameRunning48']==False
 reports[name]=d;deps.append(dict(path=str(p),sha256=h,wholeMapsEqual=d['mapsEqual'],usedMappingsEqual=d['usedMappingsEqual']))
fk=reports['current-azure-shape-policy-key0-1029-fk'];m=fk['mapGroups'];chain=next(x for x in m['actorChains']if x['index']==1);g=m['azureGeometryHeaders'];phase=m['azureGeometryPhase2']
assert chain['group']=='0x6ee8d4ca98'and chain['groupGeneration']==2 and chain['spawner']['pointer']=='0x6ee8d27760'and chain['spawner']['generation']==10
assert chain['wrapper']['pointer']=='0x6ee8925668'and chain['wrapper']['generation']==9
actor=chain['actor'];assert actor['pointer']=='0x6ee8ca7228'and actor['generation']==76 and(actor['cfg'],actor['type'],actor['difficulty'])==(266010,1,0)
assert chain['spawner']['cfg']==actor['cfg']and chain['spawner']['type']==actor['type']and chain['spawner']['difficulty']==actor['difficulty']
asset,entity,controller,policy=g['asset'],g['entity'],g['controller'],g['policy'];shape,key=phase['shape'],phase['D0key0']
assert asset['expectedGeneration']==asset['actualGeneration']==30 and asset['collisionTypeB0']==2 and asset['centerB4']==[0,200,0]and asset['sizeC0']==[500,400,400]
assert controller['ownerPointer']==actor['pointer']and controller['ownerGeneration']==actor['generation']and controller['expectedGeneration']==controller['actualGeneration']==11
assert controller['virtual68RVA']=='0x359db44'and controller['originalSourceEqual']
assert policy['virtualC8RVA']=='0x2683774'and policy['originalSourceEqual']and policy['primary']['count']==7 and policy['secondary']['count']==0
assert key['foundIndex']==0 and key['callbackRVA']=='0x3ad62b0'and key['forwardedTargetRVA']=='0x3eb32f4'and key['originalSourceEqual']and key['targetOriginalSourceEqual']
assert key['binarySearchPath']==[dict(index=3,key=392),dict(index=1,key=320),dict(index=0,key=0)]
assert entity['queryMode60']==0 and entity['directShape68']==shape['pointer']and entity['directShapeGen70']==shape['actualGeneration']==shape['expectedGeneration']==124
assert shape['owner']==entity['pointer']and shape['ownerGeneration']==entity['actualGeneration']==76 and shape['sourceConstant2']and shape['kindMethodRVA']=='0x3888c88'
assert shape['flags30']==0 and shape['ratio34']==1 and shape['localCenter38']==asset['centerB4']and shape['raw84']==shape['effective88']==asset['sizeC0'][0]
# Independently retain and validate the actual typed selected bytes and paired endreads.
base=REC/'arthur-solo/current-azure-shape-policy-key0-1029-fk';rawReceipts=[]
for name in ['azure-assetB0-handle','azure-assetB0-header','azure-asset-collision-fieldsB0','azure-entity2f0-handle','azure-entity-query-header90','azure-controller158-handle','azure-controller158-header','azure-policy-D0-headers','azure-query-shape-owner-header','azure-query-sphere-fields','azure-policy-D0-selected-key0-entry','azure-policy-D0-key0-forwarded-function20']:
 p=base/(name+'.bin');b=p.read_bytes();assert b==(base/(name+'-end.bin')).read_bytes();rawReceipts.append(dict(name=name,path=str(p),length=len(b),sha256=sha(b),bytesHex=b.hex()))
read=lambda n:(base/(n+'.bin')).read_bytes()
Q=lambda b,o:struct.unpack_from('<Q',b,o)[0]&0x00ffffffffffffff
W=lambda b,o:struct.unpack_from('<I',b,o)[0]
assert Q(read('azure-assetB0-handle'),0)==int(asset['pointer'],16)and W(read('azure-assetB0-handle'),8)==30
assert W(read('azure-assetB0-header'),0xc)==30
assert W(read('azure-controller158-header'),0xc)==11
assert W(read('azure-entity-query-header90'),0xc)==76
assert W(read('azure-policy-D0-headers'),0x1c)==7 and W(read('azure-policy-D0-headers'),0x3c)==0
assert struct.unpack('<7i',read('azure-asset-collision-fieldsB0'))==(2,0,200,0,500,400,400)
assert Q(read('azure-entity2f0-handle'),0)==int(entity['pointer'],16)and W(read('azure-entity2f0-handle'),8)==76
assert W(read('azure-entity-query-header90'),0x60)==0 and Q(read('azure-entity-query-header90'),0x68)==int(shape['pointer'],16)
assert Q(read('azure-controller158-header'),0x10)==int(actor['pointer'],16)and W(read('azure-controller158-header'),0x18)==76
assert Q(read('azure-query-shape-owner-header'),0x18)==int(entity['pointer'],16)and W(read('azure-query-shape-owner-header'),0x20)==76
b=read('azure-query-sphere-fields');assert W(b,0xc)==124;assert list(struct.unpack_from('<iii',b,0x38))==[0,200,0]and W(b,0x84)==W(b,0x88)==500 and W(b,0x34)==1 and b[0x30]==0
entry=read('azure-policy-D0-selected-key0-entry');assert len(entry)==116 and W(entry,0)==W(entry,4)==0 and Q(entry,8)==int(key['vtable'],16)and Q(entry,0x28)==int(key['rawTarget'],16)
sourceReceipts=[]
for name,a in [('azure-controller-virtual68-source',0x359db44),('azure-policy-virtualC8-source',0x2683774),('azure-query-shape-kind-source',0x3888c88),('azure-policy-D0-key0-callback-source',0x3ad62b0),('azure-policy-D0-key0-forwarded-source',0x3eb32f4)]:
 p=base/(name+'.bin');b=p.read_bytes();assert b==c.data(a,len(b))and b==(base/(name+'-end.bin')).read_bytes();sourceReceipts.append(dict(path=str(p),rva=hex(a),length=len(b),sha256=sha(b)))
nativeName=c.data(0x10e57c8,17);assert nativeName==b'MonsterControler\0'
code=[]
for label,a,n in [('Monster controller source descriptor',0x359d6f4,0x9c),('Monster controller constructor address point',0x359da04,0x74),('Monster controller initializer entry',0x359db44,0x140),('Monster initializer C8 selection',0x359dc74,0x150),('D0 component and geometry callback construction',0x2682c58,0x2f4),('D0 dispatcher original wrapper and leaf',0x2683774,0x1c),('Shared forward callback list walker',0x2681d78,0x98),('Primary signed-key binary search',0x2681780,0x74),('Actual primary callback forwarder',0x3ad62b0,0x10),('ActorInfo owner installer',0x3eb3230,0xa4)]:
 b=c.data(a,n);code.append(dict(label=label,rva=hex(a),length=n,sha256=sha(b),bytesHex=b.hex(),assembly=c.dis(a,n)))
prior=[]
for name in ['actorinfo-shape-installer.json','actor-query-selected-shape.json']:
 p=ROOT/'public/reference/native-combat'/name;prior.append(dict(url='/reference/native-combat/'+name,sha256=sha(p.read_bytes())))
fx=fixtures();assert len(fx)==5
proof=dict(schemaVersion=1,authority='Original MonsterControler initialization and D0 stage; fresh map-owned actual Azure registration/field corroboration. Source lifecycle contract, current state and historical invocation remain distinct.',nativeImageSha256=sha(c.b),dependencies=prior,passiveDependencies=deps,selectedOwnershipChain=chain,currentActorInfo=asset,currentController=controller,currentPolicy=policy,currentGeometryStage=key,currentQueryEntity=entity,currentQueryShape=shape,typedRawReceipts=rawReceipts,actualSourceReceipts=sourceReceipts,nativeControllerType=dict(name='MonsterControler',nameRva='0x10e57c8',bytesHex=nativeName.hex()),sourceThunkChains=[resolve(0x359df60),resolve(0x2683784),resolve(0x3eb32f4)],code=code,fixtures=dict(authority='Whole originalC8 wrapper/leaf, D0 walker, primary forwarder, ActorInfo installer/factory. Prepared one-entry key0 D0 table, ActorRoot/asset. Allocation, local transform preparation and shapevirtual78 recorder are explicit stubs. Monster controller initialization itself is source-traced, not fixture-invoked.',cases=fx),findings=[
'Original MonsterControler constructor359da04 installs vtableaddresspoint48ae810; virtual68 exactthunk359df60/cell4b2b460→359db44. The actual ownedAzure controller owner10/gen18 matches ActorRoot and currentvirtual68 directly selects source-equal359db44.',
'Monsterinitializer359db44 binds its incomingowner and reaches359dda0..ddc0, passing the SAME incomingActorRoot handle to GameDirector40 policyvirtualC8. ActualcurrentpolicyC8 selects2683774, which addsD0 then calls common2681d78.',
'Original D0setup2682c58 uses policy+D0 and inserts key0 geometry callback from49c7978→3eb32f4 after other registrations. Construction order alone is not used as execution order. Freshactual D0count7 signedsearch2681780 finds key0 atindex0 via[3:392,1:320,0:0]. Selectedinline+8 virtual10→3ad62b0 and explicit+20 functiontarget→3eb32f4 both source-equal.',
'The common walker invokes primaryentries forward with same incomingActorRoot handle. The source forwarder passes it to installer3eb3230, whose source input→shape→sameActorEntity property route is proved byactorinfo-shape-installer.json. This closes the ordinary MonsterControler source initialization stage, conditional on this selected registration and valid sourceasset.',
'Fresh map-owned actualcfg266010/type1/ActorMeta difficulty0 hasvalidActorInfo type2, center[0,200,0],size[500,400,400]. Its querymode0 directSphere generation124 owner matches exactEntity generation76, kindmethod constant2, flags0,ratio1,localcenter[0,200,0],raw/effective500. Currentfields agree with sourcefactory size.x; this is corroboration rather than observation of historical installer execution.',
'ActualActorMeta difficulty0 is preserved; no alias to configured-profile key266010:1 or native difficulty-provider result is inferred.'
],admission=dict(ordinaryMonsterSourceInitializationStageEstablished=True,currentOwnedMonsterControllerAndGeometryRegistrationEstablished=True,currentOwnedMonsterQuerySphereEstablished=True,historicalStartupInvocationObserved=False,absenceOfLaterOverridesEstablished=False,universalHeroLaneGeometryEstablished=False,gameChanges=False,targetCalls=0,targetWrites=0,newLiveReads=0),limits=['One source-owned actual Azure actor is sampled; no whole-jungle current field snapshot is claimed.','Source init-stage selection plus current final agreement does not prove constructor history or absence of later mutation.','Current policyD0 membership is a registration observation, not an invoked callback trace.','FB function-cell identity is separately pinned in the prior95c4 source proof; captures are separate guarded intervals, not an atomic global snapshot.','No model/render scaling or current world-space collision pose is inferred from local shape fields.','No Game/default policy change or runtime helper is introduced.'])
out=ROOT/'public/reference/native-combat/monster-actorinfo-shape-stage.json';out.write_text(json.dumps(proof,indent=2)+'\n');print(sha(out.read_bytes()),'5 original D0/installer fixtures pass')
