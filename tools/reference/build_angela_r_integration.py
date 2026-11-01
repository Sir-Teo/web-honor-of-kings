"""Seal the prepared current14230 R root/replacement Game composition."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def binding(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous='public/reference/native-combat/hero-cooldown-integration.json';digest='a790c6ca9943031ddd9bd2c0d6afdfdb9905b30b80ec475f276ff0e94b9c6c6d'
raw=(ROOT/previous).read_bytes();assert sha(raw)==digest;old=json.loads(raw);game=next(r for r in old['implementation'] if r['role']=='game')
snapshot='test-fixtures/game-before-angela-r-1031.ts.gz';assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==game['sha256']
current=binding('game','src/game.ts');assert current['sha256']!=game['sha256']
unchanged=[r for r in old['implementation'] if r['role']!='game']
for r in unchanged:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
text=(ROOT/'src/native-angela-r-lifecycle-profile.ts').read_text()
source=json.JSONDecoder().raw_decode(text.split('export const NATIVE_ANGELA_R_LIFECYCLE_SOURCE = ',1)[1])[0]
profile=json.JSONDecoder().raw_decode(text.split('export const NATIVE_ANGELA_R_LIFECYCLE_PROFILE = ',1)[1])[0]
assert [profile['skillId'],profile['slot'],profile['declaredRootMs'],profile['effectMs'],profile['abortBoundaryMs']]==[14230,3,3750,3300,500]
dependencies=[dict(path=previous,sha256=digest)]
for r in source['dependencies']:
 path='public'+r['url'];assert sha((ROOT/path).read_bytes())==r['sha256'];dependencies.append(dict(path=path,sha256=r['sha256']))
for name in ['angela-s3-self-effect','skill-prechange-routing','skill-rank-cache-refresh']:
 path='public/reference/native-combat/'+name+'.json';dependencies.append(dict(path=path,sha256=sha((ROOT/path).read_bytes())))
doc=dict(schemaVersion=1,scope='Game ordinary current14230 R root/replacement CD and owned-channel same-slot abort projection; native full input and self-effect output remain qualified.',
 dependencies=dependencies,
 implementation=[binding(*r) for r in [('game','src/game.ts'),('coordinator','src/browser-angela-r-cooldown-lifecycle.ts'),('profile','src/native-angela-r-lifecycle-profile.ts'),('profileGenerator','tools/reference/build_angela_r_lifecycle_profile.py'),('selfEffectPolicy','src/browser-angela-r-self-effect-policy.ts'),('selfEffectPolicyGenerator','tools/reference/build_angela_r_self_effect_policy.py'),('movementProfile','src/native-skill-movement.ts')]],
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=previous,proofSha256=digest,collection='implementation',role='game',sha256=game['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**binding('game',snapshot),decompressedSha256=game['sha256']),previousHeroCooldownImplementationUnchanged=unchanged,
 unchangedHud=binding('main','src/main.ts'),generator=binding('generator','tools/reference/build_angela_r_integration.py'),
 policies=dict(skillId=14230,slot=3,rootMs=3750,replacementMs=3300,selfEffectActionMs=3300,abortBoundaryMs=500,
  root='No acceptance-time CD. First positive Action installs preferred14231 while current base remains14230. Exact3750 does not stop; greater time clamps then executes stop-only CD in the same post-action drain.',
  actor='Shared integer CD ticks before ChangeUnit. Exact replacement0 stays active; negative restores preferred14230 and starts current-cache CD without a second tick in that Actor phase.',
  cancel='Browser owns current14230 channel context. Exact500 denies reason3; after500 same-slot input queues Stop(0,0), clears context handle, recovers unit, then rejects later readiness without U11/new energy cost. Root cleanup occurs in the next pre-drain.',
  controlWindow='Channel is an Action-owned positive flag; movement uses the independently sourced native skill-movement window. R does not add a duplicate generic Actor forbidMove timer. Other existing controls remain separate.',
  input='The browser current14230 context is explicit. This does not claim every native ordinary second press has that currentE0/currentUseParam state, or that no earlier promotion/input-cache route exists.',
  selfEffect='Independent sourced3300 Action lifetime retains the existing380+15*soulLevel shield calibration and positive control-immunity proxy. Root stop does not clear it; magnitude/mapping/depletion and native cancel cleanup are unresolved.',
  ownerLoss='Explicit browser life-loss reason1 suppresses root-stop CD, while admitted same-life Actor unit recovery can still start CD. Stale-life requests are rejected and respawn resets R ownership without refunding shared CD.',
  presentation='Root stop marks the beam ended, clears channel and requests Idle only when the current browser animation is still Spell3 and no stun/death owns it. Complete native animation recovery is not claimed.'),
 limits=['Prepared ordinary unchanged source, unit Action rate, valid actor0/slot3/current14230 and nonmutating notifications/action-end listeners are selected browser admission, not freshly observed live native fields.',
  'Preferred14231 is not promoted in the selected cancel path. Complete native UI routing, event493 listeners, input-cache replay and later readytrue/U11 execution remain unclosed.',
  'Independent self-effect timing is sourced; its existing browser magnitude/control proxy and acceptance-time birth are provisional. Native shield modifiers/layers, depletion and full immunity/cancel/death semantics are not certified.',
  'Existing general Game input gates and post-channel command ownership remain browser policies; this is not a reconstruction of every failed-input or cross-skill abort ordering.',
  'Earlier source/integration proofs, generators and stage helper literals remain frozen. Their Game chains extend through an explicit successor and historical source snapshot.'])
out=ROOT/'public/reference/native-combat/angela-r-integration.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen R seal changed; create a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
