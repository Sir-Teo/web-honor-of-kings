"""Seal the actual Game self142310 composition without rewriting old proofs."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def bind(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous='public/reference/native-combat/angela-r-integration.json';digest='0bee441c111e46fbd9191778cb728c3ae75c77c53841bbafc7da433afda38f30'
b=(ROOT/previous).read_bytes();assert sha(b)==digest;old=json.loads(b);oldGame=next(r for r in old['implementation']if r['role']=='game')
snapshot='test-fixtures/game-before-angela-self-effect-1031.ts.gz';assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==oldGame['sha256']
unchanged=[r for r in old['implementation']if r['role']!='game']
for r in unchanged:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
text=(ROOT/'src/browser-angela-self-effect-profile.ts').read_text();source=json.JSONDecoder().raw_decode(text.split('export const BROWSER_ANGELA_SELF_EFFECT_SOURCE = ',1)[1])[0]
deps=[dict(path=previous,sha256=digest)]+source['dependencies']
for r in deps:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
current=bind('game','src/game.ts');assert current['sha256']!=oldGame['sha256']
impl=[current]+[bind(*r)for r in [('selfEffect','src/browser-angela-self-effect.ts'),('profile','src/browser-angela-self-effect-profile.ts'),('profileGenerator','tools/reference/build_angela_self_effect_profile.py'),
 ('entry','src/native-angela-r-self-effect-startup.ts'),('amount','src/native-angela-r-shield-amount.ts'),('control','src/native-superarmor-control.ts'),('controlProfile','src/native-superarmor-control-profile.ts')]]
doc=dict(schemaVersion=1,scope='Actual Game ordinary self142310 Action birth, prepared shield baseline and own kind3/depletion lifecycle; selected browser integration, not full native shield/input parity.',
 dependencies=deps,implementation=impl,previousRImplementationUnchanged=unchanged,
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=previous,proofSha256=digest,collection='implementation',role='game',sha256=oldGame['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**bind('game',snapshot),decompressedSha256=oldGame['sha256']),unchangedHud=bind('main','src/main.ts'),generator=bind('generator','tools/reference/build_angela_self_effect_integration.py'),
 policies=dict(birth='No acceptance-time shield/control. First positive root self-hit5 births before ChangeSkill14. Fresh child inside fixed snapshot receives exactly one full-frame immediate update; zero initial child interval waits for positive entry and a current amount provider.',
 amount='Originating raw slot3 rank and truncated Game power at effect entry bridge to the native signed32 amount helper. Single layer, unchanged row, neutral packet factors, zero shield-property contribution and empty reduction collection are explicit browser admission; existing installed-shield/HP representation remains selected Game policy.',
 clock='Independent3300 Action interval, exact end remains active. Strict-past end queues stop. Actor-only phases do not age or drain the child. Root cancel does not remove it.',
 depletion='Existing accepted numeric Game damage feeds owned shield subtraction, before HP. Equality/overshoot queues own child stop; kind3 remains until the selected Action pre/post drain. During-Action exhaustion is cleaned in the same-pass post drain; outside-Action exhaustion waits for next pre drain. No root stop or cooldown request is generated.',
 control='Own kind3 count is separate from generic unit.immune. Exact source row CONTROL2/mask gate and no installed caster exemption screen new contexts. Existing accepted controls and NEGATIVE damage combines remain independent. Legacy untyped applyControl uses declared browser CONTROL2/mask0 policy.',
 ownerLoss='Explicit browser policy removes old-life child and rejects stale shield/control contribution; complete native death/respawn/refund and callback ordering remain unclosed.',
 input='Existing current14230 R route retained. Event493 has positive mutable observer families; no universal nonmutating claim or complete native input routing.'),
 limits=['Prepared same-life valid self/slot3 context and successful fresh child creation inside fixed manager snapshot are selected Game admission, not a newly observed native cast.',
  'Effective Game power and rank bridge, zero shield-property contribution and empty reduction list do not establish native current property defaults or full installation/overlay arbitration.',
  'The Game HP adapter remains numeric and can supply fractional fallback damage. Native integer exhaustion fixtures do not certify every generic damage stage or shield ordering with untracked pools.',
  'Selected Game pre/post Action drains implement the recovered queue boundary, without claiming one global native scheduler for every separately managed gameplay family.',
  'No caster rule3 exemption producer is installed in Game. Its absent state is explicit; native ignore-mask overrides, mutable observers and full cross-command/owner-loss behavior remain separate.',
  'All earlier proofs/generators/stage helper literals and the original chain verifier remain frozen. Their Game bindings extend through this explicit successor.'])
out=ROOT/'public/reference/native-combat/angela-self-effect-integration.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen integration; add a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
