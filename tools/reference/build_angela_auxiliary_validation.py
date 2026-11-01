"""Record source selector and actual Game cross-skill auxiliary verification."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/angela-auxiliary-1101';sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):
 path=ROOT/path if isinstance(path,str)else path
 return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
seal='public/reference/native-combat/angela-auxiliary-integration.json';digest='e0f63d2c80c37916a4e5b205f98ed7baffd65e9de8601530b99511f6fc3070bf'
assert sha((ROOT/seal).read_bytes())==digest;p=json.loads((ROOT/seal).read_bytes())
for r in p['dependencies']+p['implementation']+p['previousMovementImplementationUnchanged']+[p['generator'],p['historicalSourceSnapshot'],p['unchangedHud']]:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
selection='public/reference/native-combat/angela-mode0-selection.json';selectionDigest='12d93f4be8af99db37fde7f4ae62addf695d5fc2d87fc5232b7c6f89c0dc8678';assert sha((ROOT/selection).read_bytes())==selectionDigest
native=json.loads((ROOT/selection).read_bytes());assert len(native['fixtures'])==20 and selectionDigest in(D/'selection-generator.log').read_text()
for build in ['dist','dist-pages']:
 for path,expectedDigest in [(seal,digest),(selection,selectionDigest)]:assert sha((ROOT/build/path.removeprefix('public/')).read_bytes())==expectedDigest
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1))for k in ['tests','pass','fail','skipped']};assert counts=={'tests':2747,'pass':2747,'fail':0,'skipped':0}
assert all('✓ built' in(D/n).read_text()for n in ['build.log','pages.log']);pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified']
browser=json.loads((D/'browser-receipts.json').read_bytes());r=[v['receipt']for v in browser['receipts']];assert len(r)==13
assert r[0]['auxiliary']['s1Requests']>r[0]['auxiliary']['entries'] and r[0]['lane']['auxiliary']is None
assert r[1]['auxiliary']['s1Requests']==r[1]['auxiliary']['entries']==5 and r[1]['hero']['auxiliary']['count']==5 and r[1]['hero']['hp']==49234
assert r[1]['lane']['auxiliary']is None and r[1]['jungle']['auxiliary']is None
assert r[2]['auxiliary']['poolDamageDispatches']==3 and r[2]['auxiliary']['s2Requests']==1 and r[2]['auxiliary']['entries']==0
assert r[3]['auxiliary']['entries']==0 and r[3]['hero']['hp']==r[2]['hero']['hp']
assert r[4]['hero']['auxiliary']['count']==1 and r[4]['hero']['hp']==r[2]['hero']['hp']==49865 and r[4]['hero']['burn']['count']==1
assert r[4]['movement']['applications']==r[2]['movement']['applications']
assert r[5]['liveAreas']==0 and len(r[5]['auxiliary']['children'])==1
assert r[6]['hero']['auxiliary']=={'count':0,'elapsedMs':3000}and len(r[6]['auxiliary']['children'])==1
assert r[6]['auxiliary']['children'][0]['requestedMs']==r[5]['auxiliary']['children'][0]['requestedMs']
assert r[7]['auxiliary']['rRequests']==1 and r[7]['lane']['burn']['count']==1 and r[7]['lane']['auxiliary']is None
assert r[8]['hero']['auxiliary']['count']==1 and r[8]['lane']['auxiliary']is None
assert len(r[9]['actors'])==65 and r[9]['auxiliary']['poolDamageQueries']==0
crowd=r[10];tracks=crowd['auxiliary']['pools'][0]['tracks'];actors=crowd['actors']
assert crowd['auxiliary']['poolDamageDispatches']==crowd['auxiliary']['s2Requests']==32 and crowd['auxiliary']['entries']==0 and crowd['auxiliary']['rangeSamples']==2
assert [v['actorId']for v in tracks[0]['accepted']]==[actors[64]['id']]+[v['id']for v in actors[:31]]
assert [v['actorId']for v in tracks[1]['accepted']]==[v['id']for v in actors[32:64]]
assert r[11]['auxiliary']['entries']==32 and r[11]['liveAreas']==0
assert all(v['hp']==50000 and v['burn']is None and v['auxiliary']['count']==1 for v in r[11]['actors'][32:64])
assert len(r[12]['auxiliary']['children'])==32 and all(v['auxiliary']=={'count':0,'elapsedMs':3000}for v in r[12]['actors'][32:64])
assert json.loads((D/'browser-logs.json').read_bytes())==[]
sources=['src/game.ts','src/browser-angela-pool-query.ts','src/native-angela-mode0-selection.ts','src/browser-angela-auxiliary-profile.ts','tests/browser-angela-pool-query.test.mjs','tests/browser-angela-auxiliary-gameplay.test.mjs','tests/native-angela-auxiliary-integration.test.mjs','tests/helpers/angela-auxiliary-stage.mjs','tools/interaction/angela-auxiliary-scene.ts','tools/interaction/angela-auxiliary-scene.html','tools/interaction/build-angela-auxiliary-scene.mjs','docs/native-angela-auxiliary-gameplay.md']
doc=dict(schemaVersion=1,checkpoint='Actual Game S1/S2/R auxiliary14201 and independent S2 selection/query state',generator=receipt(Path(__file__).resolve()),integration=receipt(seal),selector=receipt(selection),
 sources=[receipt(s)for s in sources],evidence=[receipt(f)for f in sorted(D.iterdir())],tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,browser=dict(receipts=len(r),warningErrors=0,scope=browser['scope']),
 findings=['S1 same accepted component queues secondary142101; shared fixed old-child snapshot prevents entry during its creating projectile/area pass.',
  'S2 independent17/18 components retain own500ms clock/remainder/raw-ID history and source30ms target gate. Native mode0 budgets1/32 match20 original whole selector fixtures.',
  'Actual S1 produces five hero auxiliaries without ordinary lane/jungle auxiliaries. Actual S2 damages three configured roles while only the hero receives a deferred auxiliary.',
  'Later14201 entry adds no extra HP packet,14200 layer or movement application. Accepted children survive area removal and retain Action lifetime while Actor expiry clears layers.',
  'R lane auxiliary admission is corrected using ordinary native ActorType1 rather than browser monster-kind-only filtering.',
  'Controlled65-target vectors independently select32 damage and32 auxiliary records; auxiliary-only actors retain full HP. Game rejects repeated selected history without automatic refill.',
  'All2747 tests, both builds, Pages asset verification and13 browser receipts pass. Rendered fixture loads the exact configured native jungle model.'],
 limits=p['limits']+['Original selector runs offline on host ARM64 emulation with explicit RNG/append endpoints; actual browser casts and supplied65-target fixture are different evidence scopes.',
  'Local source/build/runtime verification does not assert whole native battle parity or a new live-site deployment.'])
out=ROOT/'docs/native-angela-auxiliary-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen validation; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
