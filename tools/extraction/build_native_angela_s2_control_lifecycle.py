"""142291 rule4 admission, immediate startup and queued 1000ms completion.
Runs retained original ARM64 stages with prepared providers, never Android.
"""
import json
from build_native_angela_s2_slow import ROOT, REF, data, sha, bind, extract

if __name__ == '__main__':
    folder = ROOT / 'public/reference/native-combat'
    control = json.loads((folder / 'angela-s2-initial-control.json').read_bytes())
    identity = json.loads((REF / 'recovered/gamecore-live-executable/manifest.json').read_bytes())
    assert sha(data.__globals__['b']) == identity['derivedSha256']
    table = (REF / 'volume-0/d87f9dff4a929959.bin').read_bytes()
    assert sha(table) == control['combine']['sourceSha256']
    index = control['combine']['sourceRow']
    row = table[152 + index * 1048:152 + (index + 1) * 1048]
    assert sha(row) == control['combine']['rowSha256']
    rows = json.loads((REF / 'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']
    cfg = rows[index]
    fields = ['iCfgID', 'bOverlayRule', 'iOverlayMax', 'iDuration', 'bAgeImmeExcute', 'bAgeImmeStop']
    assert [cfg[k] for k in fields] == [142291, 4, 1, 1000, 1, 0]
    admission = extract('build_native_arthur_primary_readmission.py', 'fixture', [
        ("json.loads((REF/'recovered/boot-effect-rows.json').read_bytes())['ResSkillCombineCfgInfo']['rows']", 'CACHED_ROWS'),
        ("(REF/'volume-0/d87f9dff4a929959.bin').read_bytes()", 'CACHED_TABLE'),
        ('0x4b37000,0x4aec000', '0x4ab8000,0x4b37000,0x4aec000'),
        ('(0x36aaee8,0x278)', '(0x36aaee8,0x278),(0x2b2fee0,0xf8)'),
        ('(0x4b37d38,overlay)', '(0x4ab8500,0x2b2fee0),(0x4b37d38,overlay)'),
        ('Q(old,vt);', 'Q(old,vt);Q(old+0xb0,row);'),
    ])
    admission.__globals__.update(CACHED_ROWS=rows, CACHED_TABLE=table)
    specs = [[], [{'combineId': 142291}], [{'combineId': 142291}, {'combineId': 142291}],
        [{'combineId': 142290}], [{'combineId': 142291, 'actionEnded231': True}],
        [{'combineId': 142291, 'actionValid': False}], [{'combineId': 142291, 'generationValid': False}]]
    admissions = [admission(142291, s) for s in specs]
    assert all(f['admitted'] and f['incomingOverlay'] == 1 for f in admissions)
    assert [[e['index'] for e in f['events'] if e['operation'] == 'stopOld'] for f in admissions] == [[], [0], [1, 0], [], [], [], []]
    startup = extract('build_native_buff_context_startup.py', 'fixture')
    starts = [startup(1, 0, 0, ms) for ms in [0, 1, 66, 1000]]
    assert [[e['delta'] for e in f['calls'] if e['operation'] == 'initial-update'] for f in starts] == [[0], [1], [66], [1000]]
    completion = extract('build_native_hou_yi_passive_clock.py', 'completion_fixture', [
        ('W(action+0x120,3000);W(action+0x148,2970)', 'W(action+0x120,1000);W(action+0x148,970)'),
        ("'oldStoredCurrentMs':2970", "'oldStoredCurrentMs':970"),
    ])
    ends = [completion(t, 0) for t in [999, 1000, 1001]]
    assert [f['events'] for f in ends] == [[['tracks', 999]], [['tracks', 1000]], [['tracks', 1000], ['request-stop', 0]]]
    deps = ['angela-s2-initial-control', 'buff-context-startup', 'hou-yi-passive-clock', 'angela-s2-slow']
    inputs = ['build_native_angela_s2_slow.py', 'build_native_arthur_primary_readmission.py', 'build_native_buff_context_startup.py', 'build_native_hou_yi_passive_clock.py']
    ranges = [(0x2b2f264, 0x9cc), (0x2b2fee0, 0xf8), (0x36aaee8, 0x278), (0x36ad6d0, 0x10), (0x36acc54, 0x94), (0x36a6de4, 0x10), (0x2d267d0, 0x1c8)]
    proof = dict(schemaVersion=1, sourceBinarySha256=identity['derivedSha256'],
        generator=bind('tools/extraction/build_native_angela_s2_control_lifecycle.py'),
        harnessInputs=[bind('tools/extraction/' + n) for n in inputs],
        dependencies=[bind('public/reference/native-combat/' + n + '.json') for n in deps],
        row=dict(combineId=142291, sourceRow=index, sha256=sha(row), fields={k: cfg[k] for k in fields}),
        admissionFixtures=admissions, startupFixtures=starts, completionFixtures=ends,
        code=[dict(rva=hex(a), length=n, bytesHex=data(a, n).hex(), sha256=sha(data(a, n))) for a, n in ranges],
        contract=['Rule4/max1 replaces eligible same-ID contexts across casters; source stop dispatch is recorded, not executed.',
            'Row immediate1 forwards the whole frame delta once; fresh start-zero Duration enters only at positive Action time.',
            'Exact1000 updates; strict crossing clamps to1000 and requests deferred stop0. Own Forbid contributions persist until Leave.'],
        limits=['Prepared host Unicorn stages, not an observed active native142291 context or whole battle.',
            'No allocator/hooks/reentrant mutations, duration modifiers, changed Action rates or controller teardown are admitted.',
            'ForbidAbility counter binding and nominal duration reuse the independently bound initial-control source; whole Forbid enter/leave is not executed here.'])
    path = folder / 'angela-s2-control-lifecycle.json'
    path.write_text(json.dumps(proof, indent=2) + '\n')
    print(sha(path.read_bytes()))
