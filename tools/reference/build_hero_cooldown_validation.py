"""Retain Game cooldown integration checks, source chain and prepared browser evidence."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/hero-cooldowns-1031'
sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1)) for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2611,'pass':2611,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text() for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified'] is True
proofPath=ROOT/'public/reference/native-combat/hero-cooldown-integration.json';proof=json.loads(proofPath.read_bytes())
assert sha(proofPath.read_bytes())=='a790c6ca9943031ddd9bd2c0d6afdfdb9905b30b80ec475f276ff0e94b9c6c6d'
for r in proof['implementation']+proof['previousCdrImplementationUnchanged']+[proof['historicalSourceSnapshot'],proof['unchangedHud'],proof['generator']]:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
assert sha((ROOT/'tests/helpers/integration-chain.mjs').read_bytes())=='561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1'
browser=json.loads((D/'browser-receipts.json').read_bytes())['receipts'];assert len(browser)==5
pending,gear,rank,arthur,houyi=browser
assert pending['player']['starts']==0 and pending['player']['ordinaryAccepted']==1 and pending['player']['pendingOwners'][0]
assert gear['player']['slots'][0]==dict(remainingMs=4934,totalMs=5000,cachedCalculatedMs=4625,ready=False)
assert rank['player']['slots'][0]==dict(remainingMs=4934,totalMs=5000,cachedCalculatedMs=4800,ready=False)
assert arthur['hero']=='arthur' and arthur['cooldownSeconds'][:2]==[7.934,11.934]
assert houyi['hero']=='hou-yi' and houyi['cooldownSeconds'][:2]==[9.934,6.934]
assert json.loads((D/'browser-logs.json').read_bytes())==[]
sources=['src/game.ts','src/browser-hero-cooldowns.ts','tests/browser-hero-cooldown-integration.test.mjs','tests/native-hero-cooldown-integration.test.mjs',
 'tests/browser-skill-cdr.test.mjs','tests/browser-skill-rank-cooldown.test.mjs','tests/browser-arthur-move12-game.test.mjs','tests/helpers/hero-cooldown-stage.mjs',
 'tools/interaction/hero-cooldowns-scene.ts','tools/interaction/hero-cooldowns-scene.html','tools/interaction/build-hero-cooldowns-scene.mjs']
doc=dict(schemaVersion=1,checkpoint='Six ordinary first-positive Action roots and shared integer hero cooldown/cache Game integration',
 generator=receipt(Path(__file__).resolve()),integration=receipt(proofPath),previousSourceCheckpoint=receipt(ROOT/'docs/native-cooldown-notification-validation.json'),
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,
 sources=[receipt(ROOT/p) for p in sources],evidence=[receipt(p) for p in sorted(D.iterdir())],
 findings=['All six Q/E roots start once on first positive eligible Action, retaining a pending owner input gate before remaining changes.',
  'Game Actor updates use signed integer native timer state; readiness, total, cache and remaining remain independent.',
  'Raw equipment CDR notifications apply each ingredient/result delta synchronously and preserve running fields; uncapped accumulator and property Total remain separate.',
  'Existing Arthur/HouYi R producers now start shared state. Their configured scalar fixtures still match; AngelaR start timing remains explicitly unchanged.',
  'Prepared actual-Game browser receipts show all three heroes and independent running/cache changes; the captured final-scene warning/error log is empty.',
  'Frozen CDR generation replays against the retained actual historical Game; earlier Game chains terminate at the new explicit successor.'],
 limits=['Neutral cooldown flags/rate and existing integer Actor delta are selected browser admission, not freshly observed native current-actor fields.',
  'Native notification subscribers are not installed in the browser; source projections use nonmutating listener admission.',
  'Pending owner loss and continued browser death countdown are explicit browser policies; hard-control/abort/refund behavior is not universally reconstructed.',
  'AngelaR replacement, queued root stop and complete abort/recast lifecycle remain unfinished. This checkpoint does not claim whole skill or whole-game parity.',
  'Browser scene disables AI/waves/camps/regeneration and manually separates Action from player cooldown Actor; it is not native runtime execution or a full battle replay.'])
out=ROOT/'docs/native-hero-cooldown-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen validation; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
