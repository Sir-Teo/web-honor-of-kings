"""Retained source/cell binding and offline fresh clock→Map request fixtures."""
import json
import struct
from build_native_hou_yi_s2_slow import ROOT, REF, data, sha
from native_jungle_fresh_clock_fixture import fixture

folder = REF / 'recovered/arthur-solo/current-fresh-clock-cells-1029-eq'
summary = json.loads((folder / 'summary.json').read_text())
assert summary['stableUsedBytes'] and summary['usedMappingsEqual'] and not summary['changedRanges']
output = ROOT / 'public/reference/native-entities/jungle-fresh-clock'
output.mkdir(exist_ok=True)
artifacts = {}
for p in sorted(folder.iterdir()):
    if p.suffix not in ['.bin', '.json', '.txt']:
        continue
    b = p.read_bytes()
    (output / p.name).write_bytes(b)
    artifacts[p.name] = dict(url='/' + str((output / p.name).relative_to(ROOT / 'public')), length=len(b), sha256=sha(b))
for r in summary['receipts']:
    assert artifacts[r['name'] + '.bin']['sha256'] == r['sha256']
    if not r['name'].endswith('-end'):
        assert artifacts[r['name'] + '-end.bin']['sha256'] == r['sha256']
bias = int(summary['bias'], 16)
bindings = [(0x4b27120, 0x354379c), (0x4bb9d58, 0x3e07a04), (0x4bb0868, 0x3d68cd0)]
for cell, target in bindings:
    r = next(r for r in summary['receipts'] if int(r['address'], 16) == bias + cell and r['length'] == 8 and not r['name'].endswith('-end'))
    assert struct.unpack('<Q', (folder / (r['name'] + '.bin')).read_bytes())[0] & 0x00ffffffffffffff == bias + target
fixtures = [fixture(*v) for v in [(0, 0), (123456, 12), (18048690, 273465), (99, 3, False), (99, 3, True, True)]]
for f in fixtures:
    assert f['afterLogicalMs'] == f['afterCompletedFrames'] == f['afterAdjacent84'] == 0
    assert f['afterRunning'] and f['afterOriginMs'] == 123456
    assert bool(f['mapRequests']) == (f['mapGenerationValid'] and not f['battleAlreadyStarted'])
    for request in f['mapRequests']:
        assert request['logical80'] == request['completed5c'] == 0 and request['running48']
dependency = ROOT / 'public/reference/native-entities/jungle-startup-dispatch.json'
ranges = [(0x3e074b0, 0x40), (0x354379c, 0x154), (0x35441c4, 0x6c), (0x3e07a04, 0x198), (0x3d68fb4, 0xa0)]
proof = dict(schemaVersion=1,
             authority='Fresh actual cells and retained source; offline whole FrameSynchr reset followed by original BattleLogic startup prefix through Map request. Not a live reset or full scene execution.',
             sourceVersion='Official Android12.1.1.6/revision5193994',
             bindings=[dict(cellRva=hex(c), actualTargetRva=hex(t)) for c, t in bindings],
             captureSummary=artifacts['summary.json'], captureArtifacts=artifacts,
             source=[dict(rva=hex(a), length=n, bytesHex=data(a, n).hex(), sha256=sha(data(a, n))) for a, n in ranges],
             fixtureProgram=dict(path=str(ROOT / 'tools/extraction/native_jungle_fresh_clock_fixture.py'), sha256=sha((ROOT / 'tools/extraction/native_jungle_fresh_clock_fixture.py').read_bytes())),
             fixtures=fixtures,
             dependency=dict(url='/' + str(dependency.relative_to(ROOT / 'public')), sha256=sha(dependency.read_bytes())),
             findings=['Selected fresh wrapper3e074b0 calls FrameSynchr354379c with1 before BattleLogic startup3e07a04.',
                       'This is a reset, distinct from Runsetter354374c: it clears completed5c/logical80/adjacent84, setsrunning48 and records timestamporigin98.',
                       'With validMap88/90 and initiallyfalseBattleLogic38a, originalprefix requests MapStartUp3d68cd0 at logicaltime0 under the declared nonreentrant observer contract.',
                       'Invalid map generation or already-startedBattleLogic suppresses Map startup, while the outer fresh wrapper still reset the clock. This path must not substitute for pause/resume.',
                       'Separate map source proves generation/chance-gated C8 requests, but the full map body and actual group order are not executed here.'],
             fixtureContract=dict(targetCalls=0, actualWholeClockReset=True, actualMicroControlSetter=True,
                                  actualBattleLogicStartupPrefix=True, mapBodyExecuted=False,
                                  explicitTimestampProviderMs=123456, explicitSharedRational=[1, 1],
                                  externalObserversNonreentrant=True,
                                  recordingBoundaries=['assertion logging', 'RNG reset', 'timestamp', 'container/queue reset', 'atomic provider/stores', 'battle/subsystem/director initialization', 'MapStartUp request']),
             freshMapEntryClockZeroAdmittedUnderContract=True,
             normalCampSpawnAdmitted=False,
             limits=['Actual mode selection of this fresh wrapper and current scene lifecycle remain external.',
                     'This proves clock0 at the selected Map startup request, not full Map callbacks, group registration/order or camp availability.',
                     'Resume and alternate startup paths must use their own clock rules.',
                     'No current native reset, Action call, hook, write or gesture occurred.'])
p = ROOT / 'public/reference/native-entities/jungle-fresh-clock.json'
p.write_text(json.dumps(proof, indent=2) + '\n')
print(json.dumps(dict(sha256=sha(p.read_bytes()), fixtures=len(fixtures))))
