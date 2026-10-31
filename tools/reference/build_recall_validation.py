"""Validate retained Recall browser receipts and seal their implementation ledger."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/'docs/verification/recall-1031'
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(name):return json.loads((OUT/(name+'.json')).read_bytes())
six,paused,before,returned=[read(n)for n in ['six-seconds','paused','before-return','returned']]
assert six==paused and six['logicalMs']==6006 and six['recall']['remainingMs']==994
assert before['logicalMs']==6996 and before['recall']['active'] and before['recall']['returned']==0
assert returned['logicalMs']==7062 and returned['recall']['returned']==1 and returned['position']==returned['spawn']
for name in ['hero-after','monster-after']:
 r=read(name);assert r['logicalMs']==7062 and r['recall']['cancelled']==1 and r['recall']['returned']==0
 assert r['position']!=r['spawn'] and r['playerHp']==1000 and r['playerShield']==0
hud=read('normal-hud');assert hud['classes']=='recall-progress' and 'RETURNING TO BASE' in hud['label']
assert 0<float(re.search(r'[\d.]+',hud['width'])[0])<100
logs=list(OUT.glob('*-log.json'));assert len(logs)==4 and all(json.loads(p.read_bytes())==[]for p in logs)
text=(OUT/'tests.log').read_text();assert 'tests 2434' in text and 'pass 2434' in text and 'fail 0' in text
assert 'built in' in (OUT/'build.log').read_text() and 'built in' in (OUT/'pages-build.log').read_text()
assert read('pages-verification')['verified']
def binding(path):return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
seal_path=ROOT/'public/reference/native-combat/recall-integration.json';p=json.loads(seal_path.read_bytes())
for r in p['implementation']+p['dependencies']:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
proof=dict(schemaVersion=1,date='2026-10-31',scope='Configured kind1/Map20011 Recall channel in browser Game phases, retained original native host fixtures and rendered HUD checks; not complete native runtime parity.',
 implementation=[binding(ROOT/r['path'])for r in p['implementation']]+[binding(seal_path)],
 sourceProofs=[binding(ROOT/d['path'])for d in p['dependencies']],
 verificationImplementation=[binding(ROOT/n)for n in ['tools/interaction/recall-scene.ts','tools/interaction/recall-scene.html','tools/interaction/build-recall-scene.mjs','tests/browser-recall.test.mjs','tests/native-recall-source.test.mjs','tests/native-recall-timing.test.mjs','tests/native-recall-integration.test.mjs']],
 fixtureBundle=binding(ROOT/'dist/dev-fixtures/recall/scene.js'),browserArtifacts=[binding(f)for f in sorted(OUT.iterdir())],
 tests=dict(command='npm test',counts={'tests':2434,'pass':2434,'fail':0},originalHostCases=dict(mapPredicate=35,configuredSourceRows=68,abortMaskQueries=54,moveCityEnter=1)),
 builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],
 browser=dict(preparedFixture='http://127.0.0.1:4175/dev-fixtures/recall/',normalHud='http://127.0.0.1:4175/',
 checks=['Active at6006ms with994ms remaining; paused update preserves exact receipt.','Active at6996ms with4ms remaining; returned once at7062ms and position equals browser spawn.','Accepted shielded hero and Monster damage cancels; no return at7062ms; HP unchanged.','Normal Arthur HUD displays source-duration Recall bar.','All four warning/error logs empty.'],unitGameHeroes=['arthur','angela','hou-yi']),
 limits=p['limits']+['Prepared rendered scene disables AI/waves/camps/ordinary regeneration; fountain restoration still runs on return.','Native repeated-input/death routes are unbound; existing browser policies are preserved.','Public site was not redeployed in this checkpoint.'],
 generator=binding(Path(__file__).resolve()))
out=ROOT/'docs/native-browser-recall-validation.json';out.write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(dict(tests=2434,browserReceipts='passed',logs=len(logs),validationSha256=sha(out.read_bytes()))))
