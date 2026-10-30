"""Bind ordinary regeneration integration and its final normal-match observation."""
from pathlib import Path
from datetime import datetime, timezone
import json
import re
import shutil
from build_arthur_protected_motion_checkpoint import ROOT, REFERENCE, digest


def main():
    sources = [
        'src/game.ts', 'src/native-battlefield.ts', 'src/native-hero-regeneration.ts',
        'src/browser-hero-regeneration-profile.ts', 'src/browser-native-frame-clock.ts',
        'tests/native-hero-regeneration.test.mjs', 'tests/browser-hero-regeneration-game.test.mjs',
        'tests/browser-arthur-passive-game.test.mjs',
        'tools/reference/build_hero_regeneration_profile.py',
        'tools/reference/build_browser_hero_regeneration_checkpoint.py',
        'docs/native-browser-hero-regeneration.md', 'docs/native-hero-regeneration.md',
        'docs/fidelity.md', 'README.md',
    ]
    proofs = ['hero-regeneration', 'hero-regeneration-stat', 'hero-regeneration-rows-setter']
    testlog = Path('/tmp/hok-hero-regen-final-tests.log')
    counts = {key: int(re.search(r'ℹ ' + key + r' (\d+)', testlog.read_text())[1])
              for key in ['tests', 'pass', 'fail', 'skipped']}
    assert counts['tests'] == counts['pass'] and counts['fail'] == counts['skipped'] == 0
    buildlog = Path('/tmp/hok-hero-regen-final-build.log')
    assert '✓ built in' in buildlog.read_text()
    target = ROOT / 'public/reference/browser-proof'
    target.mkdir(exist_ok=True)
    artifacts = []
    for suffix in ['.json', '.png']:
        source = REFERENCE / ('browser-hero-regeneration-1029' + suffix)
        out = target / source.name
        shutil.copy2(source, out)
        artifacts.append(digest(out))
    receipt = json.loads((target / 'browser-hero-regeneration-1029.json').read_text())
    assert receipt['logs'] == []
    observed = receipt['paused']
    canvas = observed['canvas']
    frames = int(canvas['nativeActorFrames'])
    assert canvas['nativeLogicDeltaMs'] == '66'
    assert frames == int(canvas['nativeLogicFrames']) and frames >= 76
    assert int(canvas['nativeHeroRegenPlayerAccumulatorMs']) == (frames * 66) % 5000
    assert int(canvas['nativeHeroRegenRequests']) >= frames * 66 // 5000
    scripts = re.findall(r'<script[^>]+src="([^"]+)"', (ROOT / 'dist/index.html').read_text())
    assert any(Path(script).name in observed['scripts'][0] for script in scripts)
    report = {
        'checkpoint': 'Ordinary hero Property16 regeneration from Actor time and integer direct setter',
        'createdAt': datetime.now(timezone.utc).isoformat(),
        'status': 'Active core gameplay goal; full fidelity remains unfulfilled',
        'target': {'version': '12.1.1.6', 'revision': 5193994},
        'files': [digest(ROOT / name) for name in sources],
        'proofs': [digest(ROOT / 'public/reference/native-combat' / (name + '.json')) for name in proofs],
        'validation': {'tests': counts, 'testLog': digest(testlog), 'buildLog': digest(buildlog),
                       'productionEntryBundles': [digest(ROOT / 'dist' / script.lstrip('/')) for script in scripts],
                       'existingBuildWarning': 'minified chunks over500kB'},
        'browser': {'artifacts': artifacts, 'observation': receipt,
                    'limits': ['Normal browser match, not paired native capture.',
                               'Request/applied-health counts aggregate AI and player.',
                               'Exact isolated HP/threshold assertions come from CPU Game fixtures and original ARM oracles.']},
        'closed': [
            'Ordinary wrapper receives unchanged Actor delta and pulses Property16 once at5000 with retained backlog/remainder.',
            'All three source Hero base/growth rows feed the selected simple function4.',
            'Game replaces guessed continuous3.5HP/s with discrete ordinary regeneration, separate from Arthur passive.',
            'Death-state update clears partial accumulator; pause retains it; role level is sampled at pulse.',
            'Selected ordinary direct setter clamps integer HP without an additional scale.',
        ],
        'browserPolicies': [
            'Fresh accumulator0; dead maps tocontrol1 and ordinary alive to4.',
            'Flat58=0; captured nativeextra5 producer remains unattributed.',
            'Truncate existing fractional current/max HP at this native setter bridge.',
            'Select ordinary positive-delta permission, no override or hook mutation.',
            'Current Game Actor component placement; full native component order remains unbound.',
            'Keep provisional fountain15%maximumHP/s and mana regeneration separate.',
        ],
        'remaining': [
            'Complete Property16 modifiers/ratios/caps/parents and source of the captured extra5.',
            'Fountain, mana, Recovery, final heal/damage packets and complete integer HP pipeline.',
            'Full controller/input/Action integration, Hou Yi ultimate and remaining core systems/roster.',
            'Paired native/browser gameplay validation and full core fidelity.',
        ],
        'previousCheckpoint': 'docs/native-browser-arthur-ultimate-validation.json',
    }
    out = ROOT / 'docs/native-browser-hero-regeneration-validation.json'
    out.write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'report': str(out), 'tests': counts, 'files': len(sources)}))


if __name__ == '__main__':
    main()
