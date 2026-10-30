"""Record the bounded alternate-jungle browser check; never certify full gameplay."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[2]
ARTIFACTS = ROOT / 'docs/verification/jungle-alternate-1029'

def record(path):
    p = Path(path)
    if not p.is_absolute():
        p = ROOT / p
    return {'path': str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p),
            'sha256': hashlib.sha256(p.read_bytes()).hexdigest(), 'bytes': p.stat().st_size}

def load(name):
    return json.loads((ARTIFACTS / name).read_text())

impact, cleanup = load('lizard-impact.json'), load('lizard-cleanup.json')
before, after = [json.loads(r['controls']['ultimate']) for r in (impact, cleanup)]
assert impact['controls']['jungleKey'] == '266023:1'
assert impact['controls']['monsterMaxHp'] == '3570'
assert impact['controls']['monsterHp'] == cleanup['controls']['monsterHp'] == '2978'
assert impact['controls']['targetHp'] == '9200'
assert before['appliedHurts'] == after['appliedHurts'] == 2
assert before['controlEntries'] == after['controlLeaves'] == 1
assert after['slowEntries'] == after['slowLeaves'] == 2
assert after['casts'] == after['receivers']['pendingActions'] == after['auxiliaryActions'] == 0
assert after['removals'] == 2
assert load('browser-log.json') == []
gallery = []
for name, key, hp, pieces in [('bluebird-ready', '164101:1', '4800', 2),
                             ('hulumonkey-ready', '266060:1', '3927', 1),
                             ('river-sprite-ready', '16411:1', '5000', 2)]:
    r = load(name + '.json')
    assert r['controls']['jungleKey'] == key and r['controls']['monsterHp'] == hp
    assert r['controls']['monsterPointPolicy'] == 'matched-native-map-source-point'
    assert len(r['visuals']) == 1 and r['visuals'][0]['pieces'] == pieces
    gallery.append({'key': key, 'receipt': record(ARTIFACTS / (name + '.json')),
                    'image': record(ARTIFACTS / (name + '.jpg')), 'visuals': r['visuals']})

test_log = Path('/tmp/hok-core-alternate-jungle-tests.log')
test_text = test_log.read_text()
counts = {k: int(re.search(r'ℹ ' + k + r' (\d+)', test_text).group(1))
          for k in ['tests', 'pass', 'fail', 'cancelled', 'skipped', 'todo']}
assert counts['tests'] == counts['pass'] >= 2083
assert all(counts[k] == 0 for k in ['fail', 'cancelled', 'skipped', 'todo'])
build_log = Path('/tmp/hok-core-alternate-jungle-build.log')
assert '✓ built in' in build_log.read_text()
entry = re.search(r'src="(/assets/[^\"]+\.js)"', (ROOT / 'dist/index.html').read_text()).group(1)
proofs = ['public/reference/native-entities/jungle-alternate-integration.json',
          'public/reference/native-entities/jungle-alternate-assets.json',
          'public/reference/native-jungle-config/alternate/configured-actors.json',
          'public/reference/native-jungle-config/current-map-selection.json',
          'public/reference/native-entities/jungle-born-slot-frame.json',
          'public/reference/native-combat/monster-actorinfo-shape-stage.json']
report = {
    'checkpoint': 'Alternate configured jungle combat and model loading',
    'createdAt': datetime.now(timezone.utc).isoformat(),
    'status': 'Active core-gameplay reconstruction; full fidelity remains unfulfilled',
    'scope': 'Core gameplay only',
    'browser': {'impact': record(ARTIFACTS / 'lizard-impact.json'),
                'impactImage': record(ARTIFACTS / 'lizard-impact.jpg'),
                'cleanup': record(ARTIFACTS / 'lizard-cleanup.json'),
                'gallery': gallery, 'warningsAndErrors': record(ARTIFACTS / 'browser-log.json')},
    'tests': {'command': 'npm test', 'counts': counts, 'log': record(test_log)},
    'build': {'command': 'npm run build', 'log': record(build_log), 'entry': record('dist' + entry),
              'chunkSizeWarning': True},
    'proofs': [record(p) for p in proofs],
    'fixture': [record(p) for p in ['tools/interaction/jungle-combat-scene.ts',
                'tools/interaction/jungle-combat-scene.html', 'dist/dev-fixtures/jungle-combat/scene.js']],
    'validationSources': [record(p) for p in ['tests/native-jungle-alternate-game.test.mjs',
                          'tests/native-jungle-alternate-integration.test.mjs', 'tests/native-jungle.test.mjs',
                          'tools/reference/build_browser_alternate_jungle_checkpoint.py',
                          'docs/native-browser-alternate-jungle.md']],
    'qualification': [
        'Prepared actors exercise production loaders, configured stats and combat receivers; normal camp spawning is not installed.',
        'Camp X/Z uses the matched current native design. This fixture flattens source altitude and does not reproduce native facing or startup history.',
        'Terrain was hidden through a development control for mesh inspection. Native foliage fading is unfinished.',
        'Source textures and mesh animations render, but property animation, particles, material and native camera parity remain incomplete.',
        'No paired native/browser capture or comprehensive core-gameplay fidelity audit is claimed.'
    ],
    'remainingGameplay': ['Normal camp activation and born action installation',
                          'Monster AI and attack scheduling', 'Rewards, leash, respawn and objective transitions']
}
out = ROOT / 'docs/native-browser-alternate-jungle-validation.json'
out.write_text(json.dumps(report, indent=2) + '\n')
print(json.dumps({'path': str(out), 'tests': counts, 'browserErrors': 0}))
