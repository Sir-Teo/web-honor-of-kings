"""Correct constructor-selected Startup dispatch; leave old source ledgers intact."""
import json
import struct
from pathlib import Path
from build_native_hou_yi_s2_slow import ROOT, REF, data, sha
from native_jungle_startup_dispatch_fixture import fixture

OUT = ROOT / 'public/reference/native-entities'
capture = REF / 'recovered/arthur-solo/current-startup-thunk-cells-1029-ek'
summary = json.loads((capture / 'summary.json').read_text())
assert summary['stableUsedBytes'] and summary['usedMappingsEqual'] and not summary['changedRanges']
artifacts = {}
for p in sorted(capture.iterdir()):
    if p.suffix not in ['.json', '.bin', '.txt']:
        continue
    target = OUT / 'jungle-startup-dispatch' / p.name
    target.parent.mkdir(exist_ok=True)
    b = p.read_bytes()
    target.write_bytes(b)
    artifacts[p.name] = dict(url='/' + str(target.relative_to(ROOT / 'public')), length=len(b), sha256=sha(b))
for r in summary['receipts']:
    assert artifacts[r['name'] + '.bin']['sha256'] == r['sha256']
    if not r['name'].endswith('-end'):
        assert artifacts[r['name'] + '-end.bin']['sha256'] == r['sha256']
slots = [dict(virtualOffset=hex(o), thunkRva=hex(t), cellRva=hex(c), bodyRva=hex(b))
         for o, t, c, b in [(0xc8, 0x36b7904, 0x4b38470, 0x36b77d0),
                            (0xd8, 0x36b8a74, 0x4b38590, 0x36b8498),
                            (0xe0, 0x36b6e8c, 0x4b38440, 0x36b6e60),
                            (0xe8, 0x36b80d4, 0x4b38550, 0x36b8078)]]
bias = int(summary['bias'], 16)
for s in slots:
    for rva, size in [(int(s['cellRva'], 16), 8), (int(s['bodyRva'], 16), 64)]:
        receipt = next(r for r in summary['receipts'] if int(r['address'], 16) == bias + rva and r['length'] == size and not r['name'].endswith('-end'))
        b = (capture / (receipt['name'] + '.bin')).read_bytes()
        if size == 8:
            assert struct.unpack('<Q', b)[0] & 0x00ffffffffffffff == bias + int(s['bodyRva'], 16)
        else:
            assert b == data(rva, size)
fixtures = [fixture(d, display) for d, display in [(0, 0), (0, 2000), (1, 2000), (28067, 2000), (30000, 0)]]
fixtures += [fixture(28067, **kw) for kw in [dict(active=True), dict(trigger=True), dict(minimum=2), dict(minimum=1, maximum=3, difficulty=3), dict(minimum=1, maximum=3, difficulty=4)]]
for f in fixtures:
    if f['notifications']:
        assert f['spawnCountAfter'] == 0 and f['countdownAfter'] == f['delayMs']
        assert f['notifications'][0]['delayPlusDisplayMs'] == f['delayMs'] + f['displayDelayMs']
        assert f['notifications'][0]['groupId'] == 61
        assert f['calls'].index('actual-D8-body') < f['calls'].index('state-notification') < f['calls'].index('map-registration')
source_ranges = [(0x36b9e68, 0x34), (0x36b7904, 12), (0x36b8a74, 12), (0x36b6e8c, 12), (0x36b80d4, 12),
                 (0x36b77d0, 0x134), (0x36b8498, 0x690), (0x36b8078, 0x5c), (0x36b80e0, 0x90),
                 (0x36b7fb0, 0x68), (0x36b7b5c, 0x64), (0x36a53d0, 8), (0x3d68fb4, 0xa0)]
old_paths = [OUT / 'jungle-runtime-edges.json', OUT / 'jungle-startup-vtable-audit.json']
proof = dict(schemaVersion=1,
             authority='Fresh actual constructor/image vtable/thunk/cell joins plus offline original whole StartUp and actual D8 body; external typed recording boundaries remain explicit.',
             supersedes=[dict(url='/' + str(p.relative_to(ROOT / 'public')), sha256=sha(p.read_bytes())) for p in old_paths],
             correctedClaims=['StartUp is C8, not E8.',
                              'D8 thunk36b8a74 loads actual cell4b38590→36b8498; adjacent36b8a80 is a different body.',
                              'E8 thunk36b80d4 loads actual cell4b38550→36b8078; adjacent36b80e0 is the separately called readiness predicate.',
                              'E0 thunk36b6e8c loads4b38440→spawn wrapper36b6e60; direct Map timer uses4b38450→36b6e98.',
                              'Startup D8(flag0) produces state notification before map registration. It does not execute a zero-delta timer.'],
             constructorInstalledVtable='0x48bedd8', slots=slots,
             captureSummary=artifacts['summary.json'], captureArtifacts=artifacts,
             source=[dict(rva=hex(a), length=n, bytesHex=data(a, n).hex(), sha256=sha(data(a, n))) for a, n in source_ranges],
             fixtureProgram=dict(path=str(ROOT / 'tools/extraction/native_jungle_startup_dispatch_fixture.py'), sha256=sha((ROOT / 'tools/extraction/native_jungle_startup_dispatch_fixture.py').read_bytes())),
             fixtures=fixtures,
             notificationFields=dict(countdownEnabledOffset=24, flagEqualsTwoOffset=25, groupIdOffset=32, delayPlusDisplayMsOffset=36, selectedMemberCountOffset=40),
             fixtureContract=dict(originalWholeStartUp=True, actualCtorSelectedD8Body=True, targetCalls=0,
                                  ordinaryUnlimitedNoRandomZeroPreDisplay=True,
                                  recordingBoundaries=['base reset', 'member selection', 'countdown gate side effect', 'handle initialization', 'empty vector copy', 'presentation callbacks', 'state notification receiver', 'map registration receiver'],
                                  externalCallbacksNonreentrant=True, currentOwnedGroupObserved=False),
             limits=['Actual scene lifecycle invocation and absolute match-clock origin remain unclosed.',
                     'MapWrapper source slice3d68fb4..69054 uses a valid-handle/chance-gated C8 startup loop over140; this is static caller evidence, not full scene execution or registration-order proof.',
                     'Notification packages countdown240 plus DisplayDelay1c4 without changing timer countdown; its downstream presentation/activation effect remains separate.',
                     'No actor birth, current monster installation, availability, death/recycle, objective switches or normal Game scheduler admitted.',
                     'Earlier proofs remain unchanged. Their timer/difficulty source observations are separate; their synthetic zero-delta Startup result is superseded.'])
p = OUT / 'jungle-startup-dispatch.json'
p.write_text(json.dumps(proof, indent=2) + '\n')
(ROOT / 'src/native-jungle-startup-dispatch-profile.ts').write_text('export const NATIVE_JUNGLE_STARTUP_DISPATCH_SOURCE = ' + json.dumps(dict(url='/reference/native-entities/jungle-startup-dispatch.json', sha256=sha(p.read_bytes()), runtimeSpawnAdmitted=False), indent=2) + ' as const;\n')
print(json.dumps(dict(sha256=sha(p.read_bytes()), fixtures=len(fixtures))))
