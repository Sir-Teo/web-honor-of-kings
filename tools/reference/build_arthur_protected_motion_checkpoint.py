"""Bind the protected Move12/passive browser checkpoint without rewriting proofs."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import re
import shutil

ROOT = Path(__file__).resolve().parents[2]
REFERENCE = Path('/Users/teodev/Developer/hok-reference/browser-proof')
OUT = ROOT / 'docs/native-browser-arthur-protected-motion-validation.json'

def digest(path):
    raw = path.read_bytes()
    return {'path': str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path),
            'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw)}

def main():
    proof_names = [
        'arthur-move12-enter', 'arthur-move12-enter-extensions', 'arthur-move12-zero-leave',
        'arthur-move12-initial-recovery', 'arthur-initial-recovery-search',
        'arthur-move12-protection-state', 'arthur-move12-realtime-clock-order',
        'arthur-move12-locked-step', 'arthur-optimized-search', 'arthur-primary-projection',
        'arthur-optimized-destination-caller', 'arthur-composed-search', 'arthur-five-map-core',
        'arthur-five-map-ground', 'arthur-poststep-navigation', 'arthur-navigation-output-seed-bridge',
        'arthur-position-ground-outcome', 'arthur-position-ground-output-seeds',
        'arthur-position-c5-dispatch', 'arthur-move12-capture-consistency',
        'arthur-passive', 'arthur-passive-delivery', 'arthur-property-delta', 'frame-synchr-schedule',
    ]
    source_names = [
        'game', 'native-battlefield', 'browser-arthur-move12', 'browser-arthur-prepared-move12',
        'native-arthur-move12-enter', 'native-arthur-move12-enter-extensions',
        'native-arthur-move12-zero-leave', 'native-arthur-move12-initial-recovery',
        'native-arthur-move12-protection', 'native-arthur-move12-locked-step',
        'native-arthur-dash-step-core', 'native-arthur-s1-dash-step',
        'native-arthur-optimized-search', 'native-arthur-search-trig-profile',
        'native-arthur-primary-projection', 'native-arthur-optimized-destination-caller',
        'native-arthur-five-map-core', 'native-arthur-five-map-ground',
        'native-arthur-poststep-navigation', 'native-arthur-position-c5-dispatch',
        'native-arthur-ground-output-seeds', 'browser-arthur-passive',
        'native-arthur-passive', 'native-arthur-passive-delivery', 'native-arthur-property-delta',
        'native-frame-synchr-schedule',
    ]
    files = {ROOT / 'src' / (name + '.ts') for name in source_names}
    for name in source_names:
        profile = ROOT / 'src' / (name + '-profile.ts')
        if profile.exists():
            files.add(profile)
    for pattern in ['browser-arthur-move12*.test.mjs', 'browser-arthur-prepared-move12.test.mjs',
                    'browser-arthur-passive*.test.mjs', 'native-arthur-*.test.mjs',
                    'native-frame-synchr-schedule.test.mjs']:
        files.update((ROOT / 'tests').glob(pattern))
    files.add(Path(__file__).resolve())
    proofs = [digest(ROOT / 'public/reference/native-combat' / (name + '.json')) for name in proof_names]
    target = ROOT / 'public/reference/browser-proof'
    target.mkdir(exist_ok=True)
    browser = []
    for stem in ['browser-arthur-protected-motion-1029', 'browser-arthur-protected-passive-1029']:
        for suffix in ['.png', '.json']:
            source = REFERENCE / (stem + suffix)
            destination = target / source.name
            shutil.copy2(source, destination)
            browser.append(digest(destination))
    test_log = Path('/tmp/hok-arthur-core-motion-passive-final-tests.log')
    test_text = test_log.read_text()
    counts = {key: int(re.search(r'ℹ ' + key + r' (\d+)', test_text)[1]) for key in ['tests', 'pass', 'fail', 'skipped']}
    assert counts['tests'] == counts['pass'] and counts['fail'] == counts['skipped'] == 0
    build_log = Path('/tmp/hok-arthur-core-motion-passive-build.log')
    assert '✓ built in' in build_log.read_text()
    scripts = re.findall(r'<script[^>]+src="([^"]+)"', (ROOT / 'dist/index.html').read_text())
    bundles = [digest(ROOT / 'dist' / script.lstrip('/')) for script in scripts]
    final_receipt = json.loads((target / 'browser-arthur-protected-passive-1029.json').read_text())
    assert any(Path(script).name in final_receipt['scripts'][0] for script in scripts)
    assert final_receipt['logs'] == []
    report = {
        'checkpoint': 'Arthur protected charged movement, terrain recovery and discrete passive in Game',
        'createdAt': datetime.now(timezone.utc).isoformat(),
        'status': 'Active core gameplay goal; full fidelity remains unfulfilled',
        'target': {'version': '12.1.1.6', 'revision': 5193994,
                   'apkSha256': '1704febca36a0540b23780a7cf76bba5af9fff37f846444b4f8b55be11387e6f'},
        'scope': 'Core movement and combat only; menus/accounts/cosmetics are outside completion scope',
        'files': [digest(p) for p in sorted(files)], 'proofs': proofs,
        'validation': {'tests': counts, 'testLog': digest(test_log), 'buildLog': digest(build_log),
                       'productionBundles': bundles, 'existingBuildWarning': 'minified chunks over500kB'},
        'browser': {'artifacts': browser, 'finalBuildObservation': final_receipt,
                    'limits': ['Aggregate counts include AI; player Spell1/root are separate presentation observations.',
                               'The earlier motion-only receipt predates passive integration.',
                               'One unknown-family charged fallback was observed in the final build.',
                               'Screenshots are browser gameplay, not paired native pixel/HP/trajectory evidence.']},
        'nativeConsistency': {
            'proof': '/reference/native-combat/arthur-move12-capture-consistency.json',
            'matches': ['75ms clock', 'position/destination', 'direction58', 'lock80', 'remaining19c', 'initial1a0'],
            'limits': ['Target snapshot was later/sequential, not atomic with the historical actor capture.',
                       'Rate11400/10000 is prepared, not independently measured for that historical event.',
                       'No full controller/HP/manager replay is claimed.']},
        'browserPolicies': [
            'Frozen five-map registry, frame0, masks129/0/0, core X/Z±100000, empty category9 world.',
            'Indexed no-parent physical transform; selected default controller/height/direction/callback branches.',
            'Stable practice actor selects the actual16600/16610/16620 passive configuration at first update.',
            'Actor delivery precedes one browser action snapshot; child startup receives full logical frame.',
            'Delivery/action state survives browser death; prepared HP receiver rejects dead owners and caps HP.',
            'Passive speed predicate uses source additive property inputs before movement arbitration/floor; generic slow excluded.',
            'No healing modifiers/overrides are selected; general world/fountain regeneration remains provisional.',
        ],
        'remaining': [
            'Active native FrameSynchr outer route/cadence and render interpolation.',
            'Fresh whole-window skips, invalid-target Move11, retained nonflat locked direction.',
            'Nondefault live geometry/world recovery/parents/dimensions/controllers and callback mutations.',
            'Native passive birth/revive/death Action lifetime and complete final healing modifiers/application.',
            'Ultimate Game movement/control integration, full damage/resistance and unknown-family fallback.',
            'Complete core gameplay, paired native comparisons and remaining roster/system coverage.',
        ],
        'documentation': ['docs/native-browser-arthur-protected-motion.md', 'docs/fidelity.md', 'README.md'],
    }
    OUT.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'report': str(OUT), 'tests': counts, 'sourceFiles': len(files), 'proofs': len(proofs)}))

if __name__ == '__main__':
    main()
