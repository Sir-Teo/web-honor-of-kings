"""Seal conditional original-entry registration and UID normalization; no scene-order claim."""
import json
from build_native_hou_yi_s2_slow import ROOT, REF, data, sha, lib, manifest
from native_jungle_registration_fixture import fixture, REGISTER, REGISTER_LENGTH, rs

cases=[{}]
for operation in ['register','initialize']:
 for enabled,owner in [(True,True),(False,True),(True,False)]:
  for uid,counter,keys in [(0,0,[]),(86,0,[]),(86,100,[86]),(0,0,[1]),(0,4294967295,[]),(86,4294967295,[86,0])]:
   cases.append(dict(operation=operation,enabled=enabled,ownerActive=owner,uid=uid,counter=counter,uids=keys))
cases.extend([dict(candidateNull=True),dict(existingVectorGeneration=7),dict(existingVectorGeneration=8),
              dict(ownerHandleGeneration=999),dict(generation=4294967295,existingVectorGeneration=4294967295)])
fixtures=[fixture(**case) for case in cases]
assert len(fixtures)==42
assert fixtures[-4]['events'][-1]==dict(kind='vector-assert',passed=False)
assert len(fixtures[-4]['vectorAfter'])==2
assert fixtures[-2]['vectorAfter']==fixtures[0]['vectorAfter']
ranges=[('whole Map Register',REGISTER,REGISTER_LENGTH),('contains wrapper',0x3d66588,0x48),
 ('whole base initializer',0x2cb5d6c,0x7c),('UID allocator',0x2cb5ea8,0x3c),('Map UID counter',0x3d686b8,0x14),
 ('enabled byte',0x2c99348,8),('owner active byte',0x2fa3a20,8),('base no-op',0x2c991a4,4),
 ('original vector find',0x2c7a450,0x50),('original non-growth append',0x2c7a898,0x210),
 ('handle copy',0x2c7c0dc,0x48),('handle release',0x2c7c124,0x4c),('raw handle init',0x2399cf0,0x48),
 ('Common initial virtual78 receiver',0x36b8d9c,0x100),('difficulty predicate',0x36b80e0,0x100),
 ('Common initialization through base tail',0x36b3148,0x214),('later CommonStartUp re-registration',0x36b77d0,0x134)]
slots=[0x4bb07b8,0x4bb07a8,0x4acaea8,0x4acaee8,0x4bb0818,0x4ac9bb0,0x4ae9708,
       0x4ac8ca0,0x4ac8d20,0x4a1eef0,0x4a58680,0x4ac9b60,0x4b382b8,0x4b385c0,
       0x4b35530,0x4b34ef0,0x4b383f8]
scene_path=REF/'recovered/native-scene-config.json';scene=json.loads(scene_path.read_text())
alt=next(s for s in scene['scenes'] if s['rootSourceKey']=='1cd66375ce632345')
groups=[m for m in alt['monoBehaviours'] if m['scriptName']=='CommonSpawnGroup']
assert len(groups)==35
assert all(m['data']['EnableProb']==0 for m in groups)
deps=['public/reference/native-entities/jungle-map-startup.json','public/reference/native-jungle-config/current-map-selection.json']
proof=dict(schemaVersion=1,sourceVersion='Official Android12.1.1.6/revision5193994',
 authority='Offline retained original ARM64 whole Map.Register/base initializer, explicit dictionary/class/assertion providers. No target calls.',
 sourceImage=dict(path=str(lib),sha256=manifest['derivedSha256']),
 source=[dict(name=name,rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex()) for name,a,n in ranges],
 relocationTargets=[dict(slot=hex(a),targetRva=hex(rs[a])) for a in slots],
 dependencies=[dict(path=p,sha256=sha((ROOT/p).read_bytes())) for p in deps],
 fixtureProgram=dict(path='tools/extraction/native_jungle_registration_fixture.py',sha256=sha((ROOT/'tools/extraction/native_jungle_registration_fixture.py').read_bytes())),
 fixtureInfrastructure=[dict(path=p,sha256=sha((ROOT/p).read_bytes())) for p in ['tools/extraction/native_hou_yi_16930_cleanup_fixtures.py','tools/extraction/build_native_hou_yi_s2_slow.py']],
 helper=dict(path='src/native-jungle-registration.ts',sha256=sha((ROOT/'src/native-jungle-registration.ts').read_bytes())),
 authored=dict(sourcePath=str(scene_path),sha256=sha(scene_path.read_bytes()),sceneKey=alt['rootSourceKey'],
  groupCount=len(groups),allEnableProbZero=True,
  exportedObjectTableGroupUids=[m['data']['uid'] for m in groups],
  orderMeaning='Filtered exporter object-table order only; not native lifecycle visitation or Map140 order.'),
 fixtures=fixtures,
 findings=[
  'Register entry3d665d0 rejects null, disabled byte29, inactive raw owner byteB4, then existing UID. These are not incoming generation guards.',
  'Map60 dictionary insertion precedes class predicates and Map140 assertion/append. Exact Common class is supplied after ReviveRegion/SoldierRegion false results.',
  'Base initializer2cb5d6c replaces UID0 or an already registered UID by Map418 old+1, incrementing that counter once with uint32 wrap; it does not retry a collision.',
  'UID allocation can occur before disabled/inactive Register rejection. Direct Register does not normalize UID0.',
  'Original Map140 find compares pointer and generation. A duplicate exact handle asserts; if the assertion provider returns, original code still appends. A stale generation is not found.',
  'Common virtual78 receiver36b8d9c gates on difficulty36b80e0, calls36b3148, then base2cb5d6c. This differs from later CommonStartUp36b77d0 re-registration.',
  'All35 alternate authored group probabilities are0. Current23 registrations and reported33 active authored groups do not establish initial visitation/order.'],
 contract=dict(wholeRegisterOriginal=True,wholeBaseInitializerOriginal=True,originalNonGrowthVectorAlgorithms=True,
  targetCalls=0,originalReferenceHelpers=True,mapObserver2cZero=True,vectorCapacity=64,
  selectedClassPredicatesExternal=True,dictionaryPrimitivesExternal=True,assertionReturns=True,
  providersNonreentrant=True,providersHaveOnlyDeclaredEffects=True,
  declaredProviderEffects=['Dictionary find reads explicit UID set and returns present/index.',
   'Dictionary insert adds UID, increments prepared count and retained object reference.',
   'Class getters/predicates return declared Revive=false,Soldier=false,Common=true hierarchy.',
   'Assertion records boolean and returns without mutation.'],
  initialSceneVisitationAdmitted=False,initialCampSetAdmitted=False,initialCampOrderAdmitted=False),
 limits=['Serialized engine activation calling virtual78 for this exact initial scene remains unbound.',
  'Difficulty acceptance, member construction36b3148 and concrete dictionaries/class hierarchy are not executed by this registration fixture.',
  'CurrentMap140 is a later snapshot; authored object-table or hierarchy order is not substituted for original engine activation order.',
  'Raw candidate/owner readable lifetime is a caller contract. ownerHandleGeneration is intentionally not checked by this body.',
  'Vector growth, other registered class branches, nonzero Map2c observer and assertion abort behavior are outside the helper.',
  'Provider preservation and capacity are explicit host admissions, not observed native process state. No Game startup integration is justified.'])
out=ROOT/'public/reference/native-entities/jungle-registration-entry.json'
encoded=json.dumps(proof,indent=2)+'\n'
if out.exists():assert out.read_text()==encoded,'Immutable registration proof differs; create an addendum'
else:out.write_text(encoded)
print(json.dumps(dict(path=str(out),sha256=sha(out.read_bytes()),fixtures=len(fixtures))))
