"""Seal the source/helper checkpoint; no browser or full-match parity claim."""
from pathlib import Path
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[2]
sha = lambda b: hashlib.sha256(b).hexdigest()
test_log = Path('/tmp/hok-core-jungle-startup-tests.log')
build_log = Path('/tmp/hok-core-jungle-startup-build.log')
tests = test_log.read_text()
build = build_log.read_text()
count = int(re.search(r'ℹ tests (\d+)', tests)[1])
assert re.search(r'ℹ pass ' + str(count) + r'\b', tests)
assert 'ℹ fail 0' in tests and '✓ built in' in build
paths = [
    'public/reference/native-jungle-config/passive-table126-source-join.json',
    'public/reference/native-entities/jungle-startup-dispatch.json',
    'src/native-jungle-passive-table126-profile.ts',
    'src/native-jungle-startup-dispatch-profile.ts',
    'src/native-jungle-runtime-edges.ts',
    'tools/reference/build_native_jungle_passive_table126.py',
    'tools/extraction/build_native_jungle_startup_dispatch.py',
    'tools/extraction/native_jungle_startup_dispatch_fixture.py',
    'tests/native-jungle-passive-table126.test.mjs',
    'tests/native-jungle-runtime-edges.test.mjs',
    'docs/native-jungle-passive-table126.md',
    'docs/native-jungle-startup-dispatch.md',
    'public/reference/native-entities/jungle-fresh-clock.json',
    'tools/extraction/native_jungle_fresh_clock_fixture.py',
    'tools/extraction/build_native_jungle_fresh_clock.py',
    'tests/native-jungle-fresh-clock.test.mjs',
    'docs/native-jungle-fresh-clock.md',
    'tools/extraction/native_source_thunk.py',
    'tests/native-source-thunk.test.mjs',
    'public/reference/native-combat/buff-context-startup.json',
    'src/native-buff-context-startup.ts',
    'src/native-arthur-s1-charged.ts',
    'src/native-arthur-silence.ts',
    'src/browser-arthur-charged-primary.ts',
    'src/browser-arthur-marks.ts',
    'src/browser-arthur-silence.ts',
    'tests/native-buff-context-startup.test.mjs',
]
report = dict(
    schemaVersion=1,
    outcome='Progress: source identity and prepared startup dispatch corrected. Core gameplay goal remains active.',
    scope='Core match gameplay only; no product-shell work.',
    reference='Official Android12.1.1.6/revision5193994; captures qualify the retained patched practice separately.',
    findings=[
        'All441820 public table126 bytes match the retained package at paired endpoints; named loader copies184bytes.',
        'Actual registered24field offsets include one leading static constant;23instance offsets match serialized positions plus8.',
        'Actual C8/D8/E0/E8 thunks resolve through their cells, not adjacent bodies.',
        'Ten original-code startup scenarios exercise actualD8 state notification; startup does not deliver the timer.',
        'Prepared browser helper preserves zero-delay countdown and separates authored display delay in the notification.',
        'Five original fresh-reset/prefix scenarios place the selected Map startup request at logical0; full Map body/group order remains external.',
        'Actual Buff initializer uses D73, distinct from generic child/passive/P5 D72. Browser Buff guard routing is corrected under the selected false profile.',
    ],
    validation=dict(tests=count, failures=0, productionBuild='passed',
                    testLog=dict(path=str(test_log), sha256=sha(test_log.read_bytes())),
                    buildLog=dict(path=str(build_log), sha256=sha(build_log.read_bytes())),
                    warning='Pre-existing production chunk-size warning.',
                    browser='No new visual/browser capture: renderer and Game source are unchanged. Buff guard routing changes imported helpers; the selected false-profile behavior is covered by source and Game tests.'),
    artifacts=[dict(path=p, sha256=sha((ROOT / p).read_bytes())) for p in paths],
    limits=[
        'Current monster passive installation and mode-specific lookup overrides remain separate.',
        'Selected fresh Map entry clock0 is proved under its contract; full scene/group ordering, normal camp lifecycle/activation and AI remain unfinished.',
        'No new normal Game camp scheduler or complete gameplay fidelity is admitted.',
        'Test totals and source closures do not measure a fidelity percentage.',
    ],
)
target = ROOT / 'docs/native-jungle-startup-source-validation.json'
target.write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps(dict(tests=count, artifacts=len(paths), sha256=sha(target.read_bytes()))))
