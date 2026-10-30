"""Record the camp XYZ correction and separately bounded Map startup evidence."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import re

ROOT = Path(__file__).resolve().parents[2]
FOLDER = ROOT / 'docs/verification/jungle-camp-height-1029'
def record(path):
    p=Path(path)
    if not p.is_absolute():p=ROOT/p
    return dict(path=str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else str(p),
                sha256=hashlib.sha256(p.read_bytes()).hexdigest(),bytes=p.stat().st_size)
def load(name):return json.loads((FOLDER/name).read_text())
ready,impact,cleanup=[load(name+'.json') for name in ['ready','impact','cleanup']]
post_build=load('post-build-ready.json')
assert post_build['status']=='Ready · Monster 266023 · exact 266023:1'
for r in [ready,impact,cleanup,post_build]:
    assert json.loads(r['controls']['monsterSourcePoint'])==dict(x=-38.6,y=1,z=3.9)
    assert json.loads(r['controls']['monsterPhysicalPointRaw'])==dict(x=-38600,y=1000,z=3900)
    assert r['terrainVisible'] is True
assert ready['controls']['monsterHp']=='3570'
assert impact['controls']['monsterHp']==cleanup['controls']['monsterHp']=='2978'
assert impact['controls']['targetHp']=='9200'
u=json.loads(cleanup['controls']['ultimate'])
assert u['appliedHurts']==2 and u['controlEntries']==u['controlLeaves']==1
assert u['slowEntries']==u['slowLeaves']==2 and u['removals']==2
assert u['casts']==u['receivers']['pendingActions']==u['auxiliaryActions']==0
assert cleanup['status']=='Paused after receiver and actor cleanup'
assert load('browser-log.json')==[]
log=Path('/tmp/hok-core-camp-startup-height-tests.log')
counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log.read_text()).group(1))for k in ['tests','pass','fail','cancelled','skipped','todo']}
assert counts['tests']==counts['pass']>=2139
assert all(counts[k]==0 for k in ['fail','cancelled','skipped','todo'])
focused_log=Path('/tmp/hok-core-camp-ai-cd2-tests.log')
focused={k:int(re.search(r'ℹ '+k+r' (\d+)',focused_log.read_text()).group(1))for k in ['tests','pass','fail','cancelled','skipped','todo']}
assert focused['tests']==focused['pass']==3 and all(focused[k]==0 for k in ['fail','cancelled','skipped','todo'])
build_log=Path('/tmp/hok-core-camp-startup-height-build.log')
assert '✓ built in' in build_log.read_text()
entry=re.search(r'src="(/assets/[^\"]+\.js)"',(ROOT/'dist/index.html').read_text()).group(1)
report=dict(checkpoint='Prepared camp XYZ and source Map startup request order',
    createdAt=datetime.now(timezone.utc).isoformat(),status='Progress toward active core-gameplay goal; full fidelity unfulfilled',
    previousGoalTurnClassification='progress',
    heightCorrection=dict(source='Map point266023 XYZ(-38600,1000,3900)',
      physicalPointRaw=dict(x=-38600,y=1000,z=3900),configuredSphereCenterRaw=dict(x=-38600,y=1200,z=3900),
      scope='Prepared combat fixture now preserves source camp altitude in the existing production physical pose and renderer; nearby hero positions remain prepared.',
      browser=[record(FOLDER/p)for p in ['ready.json','ready.jpg','impact.json','impact.jpg','cleanup.json','browser-log.json','post-build-ready.json','post-build-ready.jpg']]),
    startup=dict(proof=record('public/reference/native-entities/jungle-map-startup.json'),
      originalArmScenarios=10,scope='Whole original Map body under declared providers; source vectors, actual C8 execution and normal Game startup remain outside admission.'),
    tests=dict(command='npm test',counts=counts,log=record(log)),
    subsequentFocusedTests=dict(command='node --test tests/native-jungle-ai-cd2-update.test.mjs',counts=focused,log=record(focused_log),
       qualification='The current-branch test file was added after the full regression run started and is validated separately.'),
    build=dict(command='npm run build',log=record(build_log),entry=record('dist'+entry),chunkSizeWarning=True),
    separateAiProofs=[record(p)for p in ['public/reference/native-jungle-combat/ai-skill-methods.json',
                                      'public/reference/native-jungle-combat/ai-cd2-update.json']],
    source=[record(p)for p in ['tools/interaction/jungle-combat-scene.ts','dist/dev-fixtures/jungle-combat/scene.js',
      'src/native-jungle-map-startup.ts','src/native-jungle-map-startup-profile.ts',
      'tests/native-jungle-alternate-game.test.mjs','tests/native-jungle-map-startup.test.mjs',
      'tools/extraction/native_jungle_map_startup_fixture.py','tools/extraction/build_native_jungle_map_startup.py',
      'tools/reference/build_browser_jungle_height_checkpoint.py']],
    historicalCheckpoint=record('docs/native-browser-alternate-jungle-validation.json'),
    qualifications=['Prior checkpoint flattened camp altitude; its receipts remain historical and unchanged.',
      'Terrain stayed visible for this browser check; native foliage fading/material/camera parity is not established.',
      'No production Game scheduler, native AI or camp death/respawn behavior was added in this correction.',
      'No native input/reset/function call/hook/write was used. No paired native/browser fidelity claim.'])
out=ROOT/'docs/native-browser-jungle-height-validation.json'
out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(dict(path=str(out),tests=counts,physicalYRaw=1000,browserErrors=0)))
