"""Retain the actual selected-profile Flash integration verification."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];DIR=ROOT/'docs/verification/flash-game-1031'
sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
tests=(DIR/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',tests).group(1))for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2526,'pass':2526,'fail':0,'skipped':0}
assert all('✓ built' in (DIR/name).read_text()for name in ['build.log','pages.log'])
pages=json.loads((DIR/'pages-verifier.json').read_text());assert pages['verified']is True
rows=json.loads((DIR/'browser-receipts.json').read_text());r={v['step']:v['receipt']for v in rows};assert len(r)==7
assert r['queued']['raw']==[-13164,70,77]and r['queued']['flash']['cooldownMs']==0
assert r['action66']['raw']==[-9176,0,-320]and r['action66']['flash']['cooldownMs']==120000 and r['action66']['frame']['pendingActorMs']==66
assert r['actor66']['flash']['cooldownMs']==119934 and r['actor66']['frame']['pendingActorMs']is None
assert r['leave132']['raw']==[-9176,0,-320]and r['leave132']['flash']['positionRequests']==2
assert r['leave132']==r['paused132']
assert r['hou-yi-late132']['raw']==[-9175,0,-320]and r['hou-yi-late132']['flash']['moveUpdates']==0
assert r['arthur66']['raw']==[-9176,0,-320]and r['arthur66']['flash']['cooldownMs']==119934
assert all(v['flash']['unsupported']==0 for v in r.values())
assert all(json.loads((DIR/n).read_text())==[]for n in ['browser-logs.json','normal-browser-logs.json'])
hud=(DIR/'normal-hud.txt').read_text();assert 'button "Flash" [disabled]'in hud and 'PRACTICE PAUSED'in hud
seal=ROOT/'public/reference/native-combat/flash-integration.json';assert sha(seal.read_bytes())=='61e2176c1c2ffbf6c49818e8a25aa4bb94a7e48efe62d17c13bb6b72c10e1346'
doc=dict(schemaVersion=1,scope='Selected browser Flash integration; not full native game parity',integration=receipt(seal),
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],
 implementation=json.loads(seal.read_bytes())['implementation'],
 generator=receipt(Path(__file__).resolve()),
 verificationSources=[receipt(ROOT/p)for p in ['tests/browser-flash-game.test.mjs','tests/browser-flash-movement.test.mjs','tests/native-flash-integration.test.mjs','tests/helpers/flash-stage.mjs','tools/interaction/flash-scene.ts','tools/interaction/flash-scene.html','tools/interaction/build-flash-scene.mjs']],
 evidence=[receipt(p)for p in sorted(DIR.iterdir())],
 browser=dict(actualGamePhases=True,heroes=['angela','hou-yi','arthur'],normalHudObservedInitialCooldown=120,capturedNormalHud='paused after several seconds of source countdown',warnings=0,errors=0),
 limits=json.loads(seal.read_bytes())['limits'])
out=ROOT/'docs/native-flash-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Flash validation is frozen; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
