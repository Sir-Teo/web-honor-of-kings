"""Bind actual Game R integration and its prepared browser/build verification."""
from pathlib import Path
import hashlib,json,re
ROOT=Path(__file__).resolve().parents[2];D=ROOT/'docs/verification/angela-r-1031'
sha=lambda b:hashlib.sha256(b).hexdigest()
def receipt(path):return dict(path=str(path.relative_to(ROOT)),sha256=sha(path.read_bytes()))
log=(D/'tests.log').read_text();counts={k:int(re.search(r'ℹ '+k+r' (\d+)',log).group(1)) for k in ['tests','pass','fail','skipped']}
assert counts=={'tests':2655,'pass':2655,'fail':0,'skipped':0}
assert all('✓ built' in (D/n).read_text() for n in ['build.log','pages.log'])
pages=json.loads((D/'pages-verifier.json').read_bytes());assert pages['verified'] is True
proofPath=ROOT/'public/reference/native-combat/angela-r-integration.json';proof=json.loads(proofPath.read_bytes())
assert sha(proofPath.read_bytes())=='0bee441c111e46fbd9191778cb728c3ae75c77c53841bbafc7da433afda38f30'
for r in proof['implementation']+proof['dependencies']+proof['previousHeroCooldownImplementationUnchanged']+[proof['historicalSourceSnapshot'],proof['unchangedHud'],proof['generator']]:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
assert sha((ROOT/'tests/helpers/integration-chain.mjs').read_bytes())=='561bb028481fdbfd788cd4d0d7eda3319539194a92361e4c61e720b4daa271f1'
browser=json.loads((D/'browser-receipts.json').read_bytes())['receipts'];assert len(browser)==10
exact,cancel,stopped,actor,endpoint,gear,recovery,rank,natural,following=[r['receipt'] for r in browser]
assert exact['player']['root']['currentMs']==500 and exact['deniedCancels']==1 and exact['slot']['ready']
assert cancel['player']['root']['stopQueued'] and not cancel['player']['root']['stopped'] and cancel['slot']['remainingMs']==25000
assert cancel['mana']==exact['mana']==9910 and cancel['accepted']==1
assert stopped['player']['root']['stopped'] and stopped['channelFlag']==0 and stopped['liveBeams']==0 and stopped['shieldProxy']==605
assert stopped['selfEffect']['remainingActionMs']==2798 and stopped['player']['cooldownRequests']==2
assert actor['slot']['remainingMs']==24934 and actor['selfEffect']==stopped['selfEffect']
assert endpoint['player']['change']['active'] and endpoint['player']['change']['remainingMs']==0 and endpoint['slot']['remainingMs']==0
assert endpoint['selfEffect']['remainingActionMs']==0 and endpoint['channelFlag']==1
assert gear['slot']['cachedCalculatedMs']==23125 and gear['slot']['remainingMs']==0
assert recovery['slot']['remainingMs']==23125 and not recovery['player']['change']['active'] and recovery['selfEffect'] is None
assert rank['rank']==2 and rank['slot']['cachedCalculatedMs']==20812 and rank['slot']['remainingMs']==23125
assert natural['player']['root']['stopped'] and natural['player']['root']['currentMs']==3750 and natural['player']['root']['requestedMs']==3762
assert natural['slot']['remainingMs']==20812 and natural['player']['cooldownRequests']==2 and following['slot']['remainingMs']==20746
assert json.loads((D/'browser-logs.json').read_bytes())==[]
sources=['src/game.ts','src/browser-angela-r-self-effect-policy.ts','tests/browser-angela-r-gameplay.test.mjs','tests/native-angela-r-integration.test.mjs',
 'tests/native-skill-prechange-routing.test.mjs','tests/helpers/angela-r-stage.mjs','tools/interaction/angela-r-scene.ts','tools/interaction/angela-r-scene.html',
 'tools/interaction/build-angela-r-scene.mjs','docs/native-angela-r-gameplay.md']
doc=dict(schemaVersion=1,checkpoint='Actual Game Angela R root/replacement cooldown and owned-channel cancellation',
 generator=receipt(Path(__file__).resolve()),integration=receipt(proofPath),previousSourceCheckpoint=receipt(ROOT/'docs/native-angela-r-lifecycle-source-validation.json'),
 tests=dict(command='npm test',counts=counts),builds=['npm run build','npm run build:pages','node scripts/verify-pages-build.mjs'],pages=pages,
 sources=[receipt(ROOT/p) for p in sources],evidence=[receipt(p) for p in sorted(D.iterdir())],
 findings=['R no longer starts cooldown on acceptance; recovered replacement and root-stop requests use the current shared cache.',
  'Exact500 cancellation denial, reason3 recovery, next pre-drain beam stop, strict3300/3750 boundaries and Actor ordering pass actual Game tests.',
  'Prepared Chrome checks retain ten actual Game receipts with separate phases, rank/equipment cache changes and no captured warning/error messages.',
  'Previous source proofs, coordinator, generators and stage helper literals remain frozen; historical Game snapshots support an explicit successor chain.'],
 limits=proof['limits']+['Prepared Chrome scene uses manual Action/Actor controls with AI/waves/camps/regeneration disabled; these are browser integration checks, not live native second-input evidence.'])
out=ROOT/'docs/native-angela-r-validation.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen validation; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
