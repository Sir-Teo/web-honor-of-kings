"""Prepared Afterglow slow contexts: original handler, admission and clocks."""
import json
import build_native_angela_s2_slow as seed
from build_native_angela_s2_slow import ROOT, REF, data, sha, bind, extract

if __name__ == '__main__':
    folder = ROOT / 'public/reference/native-combat'
    identity = json.loads((REF / 'recovered/gamecore-live-executable/manifest.json').read_bytes())
    assert sha(data.__globals__['b']) == identity['derivedSha256']
    table = (REF / 'volume-0/d87f9dff4a929959.bin').read_bytes()
    original = json.loads((folder / 'angela-s2-initial-control.json').read_bytes())
    assert sha(table) == original['combine']['sourceSha256']
    rows = json.loads((REF / 'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']
    admission = extract('build_native_arthur_primary_readmission.py', 'fixture', [
        ("json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']", 'CACHED_ROWS'),
        ("(REF/'volume-0/d87f9dff4a929959.bin').read_bytes()", 'CACHED_TABLE'),
    ])
    admission.__globals__.update(CACHED_ROWS=rows, CACHED_TABLE=table)
    results = []
    for combine_id in [169290, 169291]:
        index, cfg = next((i, r) for i, r in enumerate(rows) if r['iCfgID'] == combine_id)
        row = table[152 + index * 1048:152 + (index + 1) * 1048]
        fields = ['bOverlayRule', 'iOverlayMax', 'iDuration', 'bAgeImmeExcute', 'bAgeImmeStop']
        assert [cfg[k] for k in fields] == [3, 1, 2000, 1, 0]
        func = cfg['astSkillFuncInfo_bytes']['elements'][0]
        params = [p['iParam'] for p in func['astSkillFuncParam_bytes']['elements']]
        growth = [p['iParam'] for p in func['astSkillFuncGroup_bytes']['elements']]
        assert func['nSkillFuncType'] == 7 and params == [1, 1250] + [0] * 8 + [11002] + [0] * 8 and growth == [0, 250] + [0] * 17
        seed.ROW, seed.PARAMS, seed.GROWTH = row, params, growth
        fixtures = []
        for rank, resistance, suppressed in [(1, 0, False), (3, 0, False), (6, 0, False), (1, 1500, False), (6, 10000, False), (3, 0, True)]:
            machine = seed.SlowMachine(rank, resistance, suppressed, 500)
            entry = machine.run(0)
            machine.rank, machine.resistance, machine.suppressed = 6, 9000, not suppressed
            leave = machine.run(2, execution_valid=False)
            amount = 0 if suppressed else (1250 + 250 * (rank - 1)) * (10000 - resistance) // 10000
            assert entry['savedApplied114'] == amount and entry['percent64'] == 500 - amount
            assert leave['percent64'] == 500 and not leave['snapshotPresent'] and not machine.snapshots
            assert any(e['kind'] == 'aux-add' and e['combineId'] == 11002 for e in entry['events'])
            assert any(e['kind'] == 'aux-remove' for e in leave['events'])
            fixtures.append(dict(entry=entry, leave=leave))
        other = 169291 if combine_id == 169290 else 169290
        specs = [[], [{'combineId': combine_id}], [{'combineId': combine_id}, {'combineId': other}, {'combineId': combine_id}],
            [{'combineId': other}], [{'combineId': combine_id, 'stopped76': True}], [{'combineId': combine_id, 'generationValid': False}]]
        admissions = [admission(combine_id, s) for s in specs]
        assert all(f['admitted'] and f['incomingOverlay'] == 1 for f in admissions)
        assert [[e['index'] for e in f['events'] if e['operation'] == 'stopOld'] for f in admissions] == [[], [0], [2, 0], [], [], []]
        duration = extract('build_native_angela_s2_initial_control.py', 'duration')
        duration.__globals__['row'] = row
        assert duration() == 2000
        results.append(dict(combineId=combine_id, sourceRow=index, rowSha256=sha(row), fields={k: cfg[k] for k in fields}, fixtures=fixtures, admissionFixtures=admissions))
    startup = extract('build_native_buff_context_startup.py', 'fixture')
    starts = [startup(1, 0, 0, ms) for ms in [0, 1, 66]]
    completion = extract('build_native_hou_yi_passive_clock.py', 'completion_fixture', [
        ('W(action+0x120,3000);W(action+0x148,2970)', 'W(action+0x120,2000);W(action+0x148,1970)'),
        ("'oldStoredCurrentMs':2970", "'oldStoredCurrentMs':1970"),
    ])
    ends = [completion(t, 0) for t in [1999, 2000, 2001]]
    assert ends[-1]['events'] == [['tracks', 2000], ['request-stop', 0]]
    inputs = ['build_native_angela_s2_slow.py', 'build_native_arthur_primary_readmission.py', 'build_native_buff_context_startup.py', 'build_native_angela_s2_initial_control.py', 'build_native_hou_yi_passive_clock.py']
    deps = ['angela-s2-slow', 'hou-yi-s2-slow', 'hou-yi-s2-slow-state', 'hou-yi-s2-slow-leave', 'hou-yi-s2-slow-duration', 'hou-yi-s2-slow-replacement', 'buff-context-startup', 'hou-yi-passive-clock']
    proof = dict(schemaVersion=1, sourceBinarySha256=identity['derivedSha256'], generator=bind('tools/extraction/build_native_hou_yi_s2_slow_lifecycle.py'),
        harnessInputs=[bind('tools/extraction/' + p) for p in inputs], dependencies=[bind('public/reference/native-combat/' + p + '.json') for p in deps],
        rows=results, startupFixtures=starts, completionFixtures=ends,
        contract=['Same original function7 handler/typed snapshot harness as the bound Angela proof, with each exact Afterglow row and parameters installed.',
            'Rule3/max1 replaces same-ID contexts across casters in reverse order; inner/outer IDs remain independent. Stop requests are recorded, not executed by admission fixtures.',
            'Nominal2000 Action milliseconds, whole immediate birth frame, exact equality active, queued stop0 on strict crossing; saved114 restores once on Leave.',
            'Suppression skips movement mutation but preserves separate11002 add/remove requests.'],
        limits=['Prepared host Unicorn providers, not a live native Afterglow context or whole battle.',
            'Typed snapshot allocation/accessors, invalid optional amount-modifier manager and primitive endpoints retain the seed harness admissions.',
            'No duration/Action-rate modifiers, allocator observers, reentrant mutation, full manager ordering, controller teardown or visual parity are claimed.'])
    path = folder / 'hou-yi-s2-slow-lifecycle.json'
    path.write_text(json.dumps(proof, indent=2) + '\n')
    print(sha(path.read_bytes()))
