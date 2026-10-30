"""Bind the scoped U1 Game integration without modifying native proofs."""
from pathlib import Path
from datetime import datetime, timezone
import json
import re
import shutil
from build_arthur_protected_motion_checkpoint import ROOT, REFERENCE, digest


def main():
    stems = [
        'game', 'native-battlefield', 'browser-arthur-ultimate-root',
        'browser-arthur-ultimate', 'browser-arthur-ultimate-hurts',
        'browser-arthur-prepared-ultimate-move9', 'browser-arthur-prepared-move12',
        'browser-arthur-knockup', 'native-arthur-knockup',
        'native-arthur-knockup-physical', 'native-arthur-knockup-lifecycle',
        'native-arthur-knockup-composed', 'native-arthur-cross-family-order',
        'native-arthur-u1-selected-rate', 'native-arthur-16630',
        'native-arthur-ultimate-targeting', 'native-arthur-ultimate-target-radius',
        'native-arthur-ultimate-move', 'native-arthur-ultimate-initial-recovery',
        'native-arthur-ultimate-direct', 'native-arthur-ultimate-field-birth',
        'native-arthur-ultimate-hurts',
        'native-arthur-ultimate-cd-order', 'native-arthur-u1-actual-track-start',
        'native-arthur-u1-cd-trigger', 'native-arthur-cd-start-arithmetic',
        'native-skill-rank-cooldown', 'browser-native-frame-clock',
    ]
    files = {ROOT / 'src' / (stem + '.ts') for stem in stems}
    files.add(ROOT / 'src/native-arthur-ultimate-field-parent-lookup-profile.ts')
    for stem in stems:
        profile = ROOT / 'src' / (stem + '-profile.ts')
        if profile.exists():
            files.add(profile)
    for name in [
        'browser-arthur-ultimate-game', 'browser-arthur-ultimate',
        'browser-arthur-ultimate-hurts', 'browser-arthur-knockup',
        'browser-arthur-prepared-ultimate-move9',
        'browser-arthur-ultimate-direct-composition',
        'browser-arthur-prepared-move12', 'browser-skill-rank-cooldown',
        'native-arthur-knockup-physical',
        'native-arthur-knockup-lifecycle', 'native-arthur-ultimate-direct',
        'native-arthur-knockup-composed', 'native-arthur-cross-family-order',
        'native-arthur-u1-selected-rate', 'native-arthur-ultimate-targeting',
        'native-arthur-ultimate-target-radius',
        'native-arthur-ultimate-field-birth', 'native-arthur-u1-actual-track-start',
        'native-arthur-u1-cd-trigger', 'native-arthur-cd-start-arithmetic', 'game',
    ]:
        files.add(ROOT / 'tests' / (name + '.test.mjs'))
    for name in [
        'tools/interaction/arthur-ultimate-scene.ts',
        'tools/interaction/arthur-ultimate-scene.html',
        'tools/interaction/build-arthur-ultimate-scene.mjs',
        'tools/reference/build_browser_arthur_ultimate_checkpoint.py',
        'docs/native-browser-arthur-ultimate.md', 'docs/fidelity.md', 'README.md',
    ]:
        files.add(ROOT / name)
    proofs = [
        'arthur-16630', 'arthur-ultimate-move', 'arthur-ultimate-move-adapter',
        'arthur-ultimate-move-store', 'arthur-ultimate-direct',
        'arthur-ultimate-field-birth', 'arthur-ultimate-field-parent-lookup',
        'arthur-ultimate-hurts', 'arthur-knockup', 'arthur-knockup-physical',
        'arthur-knockup-lifecycle', 'arthur-ultimate-cd-track-order',
        'arthur-knockup-composed', 'arthur-cross-family-order', 'arthur-u1-selected-rate',
        'arthur-ultimate-targeting', 'arthur-ultimate-target-radius',
        'arthur-ultimate-targeting-current-guards',
        'arthur-ultimate-cd-order-source-join', 'arthur-cd-start-arithmetic',
        'arthur-u1-actual-track-start', 'arthur-u1-cd-trigger',
        'arthur-u1-typed-context-lookup', 'arthur-u1-current-cd-event',
        'arthur-u1-native-cooldown-observation',
    ]
    testlog = Path('/tmp/hok-ultimate-final-tests.log')
    counts = {key: int(re.search(r'ℹ ' + key + r' (\d+)', testlog.read_text())[1])
              for key in ['tests', 'pass', 'fail', 'skipped']}
    assert counts['tests'] == counts['pass'] and counts['fail'] == counts['skipped'] == 0
    buildlog = Path('/tmp/hok-ultimate-final-build.log')
    assert '✓ built in' in buildlog.read_text()
    scene_buildlog = Path('/tmp/hok-ultimate-final-scene-build.log')
    target = ROOT / 'public/reference/browser-proof'
    target.mkdir(exist_ok=True)
    artifacts = []
    for name in ['browser-arthur-ultimate-first-flight-1029.png',
                 'browser-arthur-ultimate-complete-1029.png',
                 'browser-arthur-ultimate-scene-1029.json',
                 'browser-arthur-ultimate-main-smoke-1029.png',
                 'browser-arthur-ultimate-main-smoke-1029.json']:
        source = REFERENCE / name
        out = target / name
        shutil.copy2(source, out)
        artifacts.append(digest(out))
    receipt = json.loads((target / 'browser-arthur-ultimate-scene-1029.json').read_text())
    assert receipt['logs'] == []
    first, complete = receipt['first'], receipt['complete']
    assert first['controls']['targetHeights'] == '495,495,495'
    assert first['controls']['targetCounters'] == '2,2,3'
    assert first['canvas']['nativeArthurUltimateCdStarts'] == '1'
    assert complete['controls']['targetHeights'] == '0,0,0'
    assert complete['controls']['targetCounters'] == '0,0,0'
    for key, value in [('nativeArthurUltimateImpactHurts', '1'),
                       ('nativeArthurUltimateFieldHurts', '15'),
                       ('nativeArthurUltimateFlightInstalls', '3'),
                       ('nativeArthurUltimateFlightLeaves', '3'),
                       ('nativeArthurUltimateFlightLandings', '3'),
                       ('nativeArthurUltimateUnresolvedCd', '0'),
                       ('nativeArthurUltimateUnresolvedFlight', '0'),
                       ('nativeArthurUltimateFields', '0')]:
        assert complete['canvas'][key] == value, key
    assert first['scripts'] == complete['scripts'] == [
        'http://127.0.0.1:4173/dev-fixtures/arthur-ultimate/scene.js']
    scripts = re.findall(r'<script[^>]+src="([^"]+)"', (ROOT / 'dist/index.html').read_text())
    main_smoke = json.loads((target / 'browser-arthur-ultimate-main-smoke-1029.json').read_text())
    assert main_smoke['logs'] == []
    assert any(Path(script).name in main_smoke['observation']['scripts'][0] for script in scripts)
    assert main_smoke['observation']['canvas']['nativeNavigationUnsupported'] == '0'
    report = {
        'checkpoint': 'Arthur16630 core Game action, motion, direct/field hurt, normal CD start and qualified flight lifecycle',
        'createdAt': datetime.now(timezone.utc).isoformat(),
        'status': 'Active core gameplay goal; full fidelity remains unfulfilled',
        'target': {'version': '12.1.1.6', 'revision': 5193994},
        'files': [digest(path) for path in sorted(files)],
        'proofs': [digest(ROOT / 'public/reference/native-combat' / (name + '.json')) for name in proofs],
        'validation': {
            'tests': counts, 'testLog': digest(testlog), 'buildLog': digest(buildlog),
            'productionEntryBundles': [digest(ROOT / 'dist' / script.lstrip('/')) for script in scripts],
            'sceneBuildLog': digest(scene_buildlog),
            'sceneFiles': [digest(ROOT / 'dist/dev-fixtures/arthur-ultimate' / name)
                           for name in ['index.html', 'scene.js', 'scene.js.map']],
            'existingBuildWarning': 'minified chunks over500kB',
        },
        'browser': {'artifacts': artifacts, 'observation': receipt, 'mainSmoke': main_smoke,
                    'classification': 'Explicit prepared level4 Arthur, two hero targets and one lane minion, no AI/waves, same Game/clock/native renderer and visible cast controls',
                    'limits': ['Not normal progression or a paired native capture.',
                               'Target HP includes existing provisional browser regeneration.',
                               'Fixture success does not establish complete controller/HP or native pixel/trajectory parity.']},
        'closed': [
            'Replaces the old video-timed leap with selected installed U1 rate1, separately admitted Move9 and Leave-before-distance ordering.',
            'Retains one-shot conditional result publication and defers child hurt/mark work.',
            'Independent field resolves source pose at Enter, queries frozen sector and caps five hits per admitted target.',
            'Impact uses current maxHP/source slot3; field uses its separate rank baseline and magical mitigation.',
            'Qualified ordinary flight tracks own ForbidMove plus PickFly and overlapping hurt controls; Leave preserves height/heldEA and Actor fallback lands normally or after early cleanup.',
            'Selected hurt/knockup contexts preserve shared fresh registration order; BuffContext startup explicitly selects d73false.',
            'Actual normal initializer keeps stop-only18 inactive; root7 positive entry starts slot3 CD with recovered default request/start arithmetic.',
            'Explicit generation cleanup removes old root/field/hurt/flight bindings and restores spawn height.',
        ],
        'browserPolicies': [
            'Configured hero subset uses raw native commit/filter/radius seams; nearest-to-aim acquisition and root0..950 input rejection remain policies.',
            'Target range selects invalid cached slot3 origin, extension0, requestEefalse, no targetability/alliance overrides and unchanged clean configured Sphere2.',
            'Frozen ordinary physical/controller/common-frame providers; other branches remain unavailable.',
            'Configured spheres in Game order; authored damage budget−1 uses finite browser budget32.',
            'Native raw baseline and mitigation feed existing browser HP/control adapters, not full packet hooks.',
            'Only selected hurt/knockup contexts share this timeline; other families and full native manager/controller callbacks remain separate.',
            'Frozen guarded native runtime installed rate1 is selected; future auxiliary/rate/context changes are unbound.',
            'Source-configured CD uses existing browser haste policy and current selected Actor decrement phase.',
            'Generic field visual, separate native rig animation request and latest completed physical position rendering.',
        ],
        'remaining': [
            'Exact target selection, input cache/cancellation, abort/controller/channel cleanup and early-stop refunds.',
            'Additional maps/providers, control contributors, airborne/dead/special-height cases and runtime pairing.',
            'Complete damage/heal/resistance/immunity pipeline and ordinary HP regeneration.',
            'Logical-to-display interpolation, skill effects and complete animation arbitration.',
            'Normal progression/AI, remaining heroes, objectives, economy and full core gameplay parity.',
        ],
        'previousCheckpoint': 'docs/native-browser-frame-clock-validation.json',
    }
    out = ROOT / 'docs/native-browser-arthur-ultimate-validation.json'
    out.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'report': str(out), 'tests': counts,
                      'files': len(files), 'proofs': len(proofs)}))


if __name__ == '__main__':
    main()
