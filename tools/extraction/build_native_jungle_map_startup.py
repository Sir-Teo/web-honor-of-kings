"""Seal original Map startup ordering with explicit prepared provider boundaries."""
import json
from build_native_hou_yi_s2_slow import ROOT, data, sha
from native_jungle_map_startup_fixture import fixture, START, LENGTH, CHANCE, CHANCE_LENGTH

def e(identity, **values):
    return dict(id=identity, **values)

cases = [
    ({}, True, []),
    ({0x140: [e('zero'), e('negative', probability=-1)]}, True, []),
    ({0x140: [e('equal', probability=50), e('fail', probability=50), e('pass', probability=50)]}, True, [50,51,49]),
    ({0x140: [e('chance', probability=1)]}, False, []),
    ({0x140: [e('null', null=True), e('stale', generation=8), e('valid', probability=1)]}, True, [1]),
    ({0x140: [e('wrapped', probability=2)]}, True, [65538]),
    ({0x120: [e('pre'),e('pre-stale', handleGeneration=9)], 0x240:[e('unchecked-a',handleGeneration=9)],
      0x300:[e('unchecked-b')], 0x140:[e('removed-a',probability=1),e('kept'),e('removed-b',probability=1)],
      0x160:[e('after')], 0x2a0:[e('late-unchecked')],0x1c0:[e('late')]}, True,[2,3]),
    ({0x140:[e('unsigned-wrap',generation=4294967295,handleGeneration=4294967295),e('stale-zero',generation=0)]},True,[]),
    ({0x140:[e('max',probability=2147483647)]},True,[65535]),
    ({0x140:[e('signed-roll',probability=1)]},True,[-65535]),
]
fixtures=[fixture(*case) for case in cases]
for f in fixtures:
    assert ('temporary-storage-release' in f['externalCalls']) == any(e['kind']=='deferred-remove-request' for e in f['requests'])
assert fixtures[2]['requests']==[
    dict(kind='startup-request',vectorOffset='0x140',identity='equal'),
    dict(kind='startup-request',vectorOffset='0x140',identity='pass'),
    dict(kind='deferred-remove-request',vectorOffset='0x140',identity='fail')]
assert fixtures[6]['requests'][-4:]==[
    dict(kind='deferred-remove-request',vectorOffset='0x140',identity='removed-a'),
    dict(kind='deferred-remove-request',vectorOffset='0x140',identity='removed-b'),
    dict(kind='startup-request',vectorOffset='0x2a0',identity='late-unchecked'),
    dict(kind='startup-request',vectorOffset='0x1c0',identity='late')]
deps=['public/reference/native-entities/jungle-fresh-clock.json',
      'public/reference/native-entities/jungle-startup-dispatch.json',
      'public/reference/native-jungle-config/current-map-selection.json']
proof=dict(schemaVersion=1,sourceVersion='Official Android12.1.1.6/revision5193994',
    authority='Whole retained original ARM64 MapStartUp and chance predicate under declared prepared nonreentrant providers. No native process execution.',
    source=[dict(rva=hex(a),length=n,sha256=sha(data(a,n)),bytesHex=data(a,n).hex())
            for a,n in [(START,LENGTH),(CHANCE,CHANCE_LENGTH)]],
    dependencies=[dict(url='/'+str((ROOT/p).relative_to(ROOT/'public')),sha256=sha((ROOT/p).read_bytes())) for p in deps],
    fixtureProgram=dict(path='tools/extraction/native_jungle_map_startup_fixture.py',sha256=sha((ROOT/'tools/extraction/native_jungle_map_startup_fixture.py').read_bytes())),
    helper=dict(path='src/native-jungle-map-startup.ts',sha256=sha((ROOT/'src/native-jungle-map-startup.ts').read_bytes())),
    fixtures=fixtures,
    findings=['Map source marks380 started and zeroes shared config438/43c before the selected ordinary group phase.',
              'Prepared source vector C8 request order is120,240,300,140,160,then deferred140 removals,then2a0,1c0 with1a0 empty.',
              'The140 phase checks nonnull/generation before chance. BattleLogic38A false or nonpositive signed EnableProb230 bypasses RNG.',
              'Positive probability requests RNG with10000 and compares signed probability against unsigned low16 result; equality passes.',
              'Rejected140 entries are queued and removed only after160 callbacks, preserving rejection order.',
              '240/300/2a0 source loops have no null/generation guards; this prepared domain requires nonnull objects.120/140/160/1c0 reject stale handles.'],
    contract=dict(wholeOriginalMap=True,wholeOriginalChance=True,targetCalls=0,
      mapLogging2cZero=True,mapDelegate4d0InitiallyFalse=True,
      emptyLists=['320 pending cleanup','260 actor selection','1a0 assertion-bearing phase'],
      zeroFields=['3d0','3d4','3d8'],modePredicateFalse=True,
      recordingBoundaries=['C8 callback bodies','delegate init/copy/destruction','observer init/final dispatch','container clear/temporary append/remove','object observer','RNG provider'],
      callbacksNonreentrant=True,providersHaveOnlyDeclaredFixtureEffects=True,
      preservedAcrossProviders=['source vectors and counts','object generations','EnableProb fields','shared config438/43c after source reset'],
      declaredProviderEffects=['delegate-init sets prepared local vtable only','temporary append stores24-byte handles/count/positive capacity for deferred removal and original storage-release branch traversal',
                               'mode predicate returnsfalse','handle-init returns0 and leaves initially empty local handle empty',
                               'RNG returns explicit integer without changing fields','all remaining providers record only'],
      uniquePreparedIdentities=True,nativeContainerAlgorithmsExecuted=False,currentVectorConstructionAdmitted=False),
    limits=['Current paused140 vector is not its historical initial vector or an observed order of startup requests.',
            'Prepared C8 records do not execute group startup, member creation, registration or availability callbacks.',
            'Nonreentrancy alone is insufficient: providers must preserve vectors, generations and probabilities except declared temporary-list effects. Prepared IDs are unique; aliased entries are outside this fixture.',
            'The setup320/260/1a0 branches, nonzero map timer settings and true mode predicate require separate execution contracts.',
            'RNG output distribution/seed and callback reentrancy remain external; supplied rolls are explicit fixture inputs.',
            'This adds no normal Game scheduler or native activation claim.'])
p=ROOT/'public/reference/native-entities/jungle-map-startup.json'
p.write_text(json.dumps(proof,indent=2)+'\n')
profile=ROOT/'src/native-jungle-map-startup-profile.ts'
profile.write_text('export const NATIVE_JUNGLE_MAP_STARTUP_SOURCE = '+json.dumps(dict(url='/reference/native-entities/jungle-map-startup.json',sha256=sha(p.read_bytes()),normalBrowserSchedulerAdmitted=False),indent=2)+' as const;\n')
print(json.dumps(dict(path=str(p),sha256=sha(p.read_bytes()),fixtures=len(fixtures))))
