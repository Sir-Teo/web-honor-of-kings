"""Bind selected native-clock integration and the final browser observation."""
from pathlib import Path
from datetime import datetime, timezone
import json
import re
import shutil
from build_arthur_protected_motion_checkpoint import ROOT, REFERENCE, digest

def main():
    sources=['src/browser-native-frame-clock.ts','src/native-frame-synchr-schedule.ts',
             'src/native-frame-synchr-schedule-profile.ts','src/native-frame-synchr-outer.ts',
             'src/native-frame-synchr-outer-profile.ts','src/game.ts','src/main.ts','src/native-battlefield.ts',
             'src/browser-arthur-passive.ts','src/native-arthur-passive-delivery.ts',
             'tests/browser-native-frame-clock.test.mjs','tests/browser-arthur-passive-game.test.mjs',
             'tests/native-frame-synchr-schedule.test.mjs','tests/native-frame-synchr-outer.test.mjs',
             'tools/reference/build_browser_frame_clock_checkpoint.py',
             'src/native-display-delta.ts','src/native-display-delta-profile.ts','tests/native-display-delta.test.mjs']
    # Motion presentation helper/test filenames are selected explicitly by the
    # integration reviewer and included when present; no unfinished glob input.
    for name in ['src/browser-presentation-motion.ts','tests/browser-presentation-motion.test.mjs']:
        if (ROOT/name).exists():sources.append(name)
    proofs=['frame-synchr-schedule','frame-synchr-outer','arthur-move12-capture-consistency',
            'arthur-passive','arthur-passive-delivery','arthur-property-delta',
            'arthur-heal-receiver-bound','arthur-heal-application-bridge','arthur-heal-application-state-blocker',
            'arthur-ultimate-move','arthur-ultimate-direct','display-delta']
    testlog=Path('/tmp/hok-native-frame-final-tests.log');testtext=testlog.read_text()
    counts={k:int(re.search(r'ℹ '+k+r' (\d+)',testtext)[1]) for k in ['tests','pass','fail','skipped']}
    assert counts['tests']==counts['pass'] and counts['fail']==counts['skipped']==0
    buildlog=Path('/tmp/hok-native-frame-final-build.log');assert '✓ built in' in buildlog.read_text()
    target=ROOT/'public/reference/browser-proof';target.mkdir(exist_ok=True)
    artifacts=[]
    for suffix in ['.png','.json']:
        source=REFERENCE/('browser-native-frame-clock-1029'+suffix);out=target/source.name
        shutil.copy2(source,out);artifacts.append(digest(out))
    receipt=json.loads((target/'browser-native-frame-clock-1029.json').read_text())
    scripts=re.findall(r'<script[^>]+src="([^"]+)"',(ROOT/'dist/index.html').read_text())
    assert any(Path(script).name in receipt['final']['scripts'][0] for script in scripts)
    assert receipt['logs']==[]
    assert receipt['pauseStable'] is True
    assert receipt['final']['canvas']['nativeLogicDeltaMs']=='66'
    report={
        'checkpoint':'Selected native66ms logical scheduler and separate Action/Actor browser phases',
        'createdAt':datetime.now(timezone.utc).isoformat(),
        'status':'Active core gameplay goal; full fidelity remains unfulfilled',
        'target':{'version':'12.1.1.6','revision':5193994},
        'files':[digest(ROOT/p) for p in sources],
        'proofs':[digest(ROOT/'public/reference/native-combat'/(name+'.json')) for name in proofs],
        'validation':{'tests':counts,'testLog':digest(testlog),'buildLog':digest(buildlog),
                      'productionBundles':[digest(ROOT/'dist'/script.lstrip('/')) for script in scripts],
                      'existingBuildWarning':'minified chunks over500kB'},
        'browser':{'artifacts':artifacts,'observation':receipt,
                   'limits':['Aggregate combat/passive counters include AI.',
                             'DOM frame counters show adapter activity, not native tick instants.',
                             'Screenshot is browser gameplay, not paired native pixel/HP/trajectory proof.']},
        'selectedProfile':{'inputMs':66,'stepMs':66,'rate':[1,1],'received':2147483647,
                           'outerState':2,'root315':0,'route':'wall-paced','adjustCatchup':False,
                           'forceImmediate':False,'contextD74':False,'deferEnabled':True,'batchLimit':100,'batchDivisor':4},
        'closed':[
            'Actual active native progress with observed66ms input/logic/lastdelta and rate1/1.',
            'Installed state2 source producer selects wall-paced and no catchup adjustment.',
            'Observed root321/322zero select forceImmediatefalse.',
            'Source sentinel allows one frame perouter, lag can deferactors, and pendingflushprecedespause.',
            'Unit-rate Run transitions rebase origin; paused time creates no logical backlog.',
            'Game receives complete66ms input, retains per-update action-rate truncation and separate Actor delivery.',
            'Passive Actor delivery is consumed on a later Action pass; source-nonimmediate roots are not run in the delivery phase.',
        ],
        'browserPolicies':[
            'Floor performance timestamps to integer milliseconds; initial logical counters0.',
            'Invoke source outer schedule fromrAF, whose cadence differs from native worker retry cadence.',
            'Select frozen captured configuration; future state/mode/rate changes are not dynamically followed.',
            'Choose mapping of existing browser world/AI/timers/input/birth work to named Action/BattleLogic/Actor phases.',
            'Use separate rAF presentation delta and producer-aware motion state; native displayworld/lerp remains unbound.',
        ],
        'remaining':[
            'Complete native BattleLogic/command/controller/birth ordering and every buff/timer component mapping.',
            'Display-world delta inputs, logical-to-display target installation, interpolation/extrapolation and exact animation cadence.',
            'Worker retry/configuration transitions, all native modes and nonunit pause rebase.',
            'Final heal packet/modifier/event/override application and complete damage/resistance pipeline.',
            'Ultimate Game integration: new isolated Move9/direct helpers are not yet the default ultimate.',
            'Full core gameplay, paired native verification and remaining roster/system coverage.',
        ],
        'previousCheckpoint':'docs/native-browser-arthur-protected-motion-validation.json',
        'documentation':['docs/native-browser-frame-clock.md','docs/fidelity.md','README.md'],
    }
    out=ROOT/'docs/native-browser-frame-clock-validation.json';out.write_text(json.dumps(report,indent=2)+'\n')
    print(json.dumps({'report':str(out),'tests':counts,'files':len(sources),'proofs':len(proofs)}))

if __name__=='__main__':main()
