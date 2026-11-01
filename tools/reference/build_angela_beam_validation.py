"""Record the verified R-only Game beam integration and explicit limits."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/angela-beam-1101'
sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):
 path=ROOT/path if isinstance(path,str)else path
 return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
seal='public/reference/native-combat/angela-beam-integration.json';digest='2c7b4f2ea69fc29086833d12d90a913f6790a69f89a05a5943925754cd6f8f65'
assert sha((ROOT/seal).read_bytes())==digest
p=json.loads((ROOT/seal).read_bytes())
for r in p['dependencies']+p['implementation']+p['previousSelfEffectImplementationUnchanged']+[p['generator'],p['unchangedHud'],p['historicalSourceSnapshot']]:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
for build in ['dist','dist-pages']:assert sha((ROOT/build/seal.removeprefix('public/')).read_bytes())==digest
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1))for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2717,'pass':2717,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text()for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified']
browser=json.loads((D/'browser-receipts.json').read_bytes());r=[v['receipt']for v in browser['receipts']];assert len(r)==11
assert r[0]['targetHp']==50000 and r[0]['beam']['auxiliaryRequests']==0
assert r[1]['beam']['damageDispatches']==1 and r[1]['beam']['auxiliaryRequests']==1 and r[1]['auxiliaryMarks']is None
assert r[2]['auxiliaryMarks']is None
assert r[3]['auxiliaryMarks']['count']==1 and r[3]['damagingMarks']['count']==1 and r[3]['targetHp']==r[1]['targetHp']
assert r[4]['beam']['damageDispatches']==2 and r[4]['beam']['auxiliaryRequests']==2
assert r[5]['player']['root']['stopQueued'] and len(r[5]['beam']['children'])==2
assert r[6]['player']['root']['stopped'] and r[6]['liveBeams']==0 and r[6]['auxiliaryMarks']['count']==2 and r[6]['targetHp']==r[4]['targetHp']
assert r[7]['auxiliaryMarks']=={'count':0,'elapsedMs':3036} and len(r[7]['beam']['children'])==2
assert r[8]['player']['root']['currentMs']==3300 and len(r[8]['beam']['queries'])==1
assert r[9]['targetHp']==r[8]['targetHp'] and r[9]['beam']['damageQueries']==r[8]['beam']['damageQueries']+1
assert r[10]['targetHp']==r[8]['targetHp'] and not r[10]['beam']['queries']
assert json.loads((D/'browser-logs.json').read_bytes())==[]
sources=['src/game.ts','tests/browser-angela-beam-gameplay.test.mjs','tests/native-angela-beam-integration.test.mjs','tests/helpers/angela-beam-stage.mjs',
 'tools/interaction/angela-beam-scene.ts','tools/interaction/angela-beam-scene.html','tools/interaction/build-angela-beam-scene.mjs','docs/native-angela-beam-gameplay.md']
doc=dict(schemaVersion=1,checkpoint='Actual Game integer Angela R beam pair and deferred auxiliary14201 marks',generator=receipt(Path(__file__).resolve()),
 integration=receipt(seal),sources=[receipt(s)for s in sources],evidence=[receipt(f)for f in sorted(D.iterdir())],
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,browser=dict(receipts=len(r),warningErrors=0,scope=browser['scope']),
 findings=['Independent integer root-time28/29 queries replace floating beam scheduling, with raw-ID history and no32-candidate cap.',
 'Game regression admits65 configured hero candidates, plus a monster only on damage track; neither track admits normal organs.',
 'Auxiliary142101 children coexist, wait for a later positive Action pass, and add separate14201 marks without another HP packet or damaging14200 stack.',
 'Accepted children survive queued root cancellation. Strict child Action expiry and inclusive mark Actor expiry remain independent.',
 'Exact3300 remains query-active through a zero-delta backlog visit; timestamp gate rejects repeat hit. Strict3301 has no forced final damage.',
 'All2717 regressions, both builds and Pages asset verification pass;11 rendered-browser receipts and three screenshots retained with no warning/error logs.'],
 limits=p['limits']+['Browser fixture disables AI/regeneration and separates phases manually. It does not observe or certify native runtime scheduler/visual parity.',
 'Changes are verified locally; this record does not assert a new live-site deployment.'])
out=ROOT/'docs/native-angela-beam-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen validation; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
