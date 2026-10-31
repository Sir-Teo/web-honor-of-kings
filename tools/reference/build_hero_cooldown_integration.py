"""Seal the six-root Action and shared integer Actor/cache Game integration."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2];sha=lambda b:hashlib.sha256(b).hexdigest()
def binding(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous='public/reference/native-combat/skill-cdr-integration.json';digest='e6f6c639d290f2fe388e7c7af3979b785d29bd357a72145a36a28941bc902c41'
raw=(ROOT/previous).read_bytes();assert sha(raw)==digest;old=json.loads(raw)
game=next(r for r in old['implementation'] if r['role']=='game')
snapshot='test-fixtures/game-before-hero-cooldowns-1031.ts.gz';assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==game['sha256']
current=binding('game','src/game.ts');assert current['sha256']!=game['sha256']
unchanged=[r for r in old['implementation'] if r['role']!='game']
for r in unchanged:assert sha((ROOT/r['path']).read_bytes())==r['sha256']
names=['hero-cooldown-trigger-phases','hero-cooldown-tick','skill-cd-cache','skill-cd-property-listeners','skill-slot-clock-order']
dependencies=[dict(path=previous,sha256=digest)]+[dict(path='public/reference/native-combat/'+n+'.json',sha256=sha((ROOT/'public/reference/native-combat'/(n+'.json')).read_bytes())) for n in names]
doc=dict(schemaVersion=1,scope='Six ordinary Q/E first-positive Action requests and three-slot integer Actor/cache Game ownership; AngelaR replacement/queued stop remains separate.',
 dependencies=dependencies,
 implementation=[binding(*r) for r in [('game','src/game.ts'),('coordinator','src/browser-hero-cooldowns.ts'),('actorTick','src/native-hero-cooldown-tick.ts'),('cache','src/native-skill-cd-cache.ts'),('defaultRequest','src/native-arthur-u1-cd-trigger.ts'),('startArithmetic','src/native-arthur-cd-start-arithmetic.ts'),('rank','src/native-skill-rank-cooldown.ts')]],
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=previous,proofSha256=digest,collection='implementation',role='game',sha256=game['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**binding('game',snapshot),decompressedSha256=game['sha256']),previousCdrImplementationUnchanged=unchanged,
 unchangedHud=binding('main','src/main.ts'),generator=binding('generator','tools/reference/build_hero_cooldown_integration.py'),
 policies=dict(ordinaryRoots=[14210,14220,16610,16620,16910,16920],
  action='Accept queues the browser owner life; first positive eligible updateProjectiles/Action pass starts the source default request exactly once. Pending ownership blocks duplicate browser input without fabricating remaining time.',
  actor='Existing integer Actor delta drives each separate remaining,total,cache,ready state through native whole-slot tick projection; ordinary flags10/11=0 and rateCount=0 select neutral10000.',
  cache='Source configured base IDs/rank/ordinary property19 feed independent cache44; buy/sell and supported skill-rank changes refresh synchronously without changing remaining,total or readiness. Action admission also reconciles explicit prepared browser field edits.',
  equipment='Retain uncapped signed extra54 per purchase/sale transaction; emit each nonzero ingredient removal before resulting item addition. Clamp only property Total; notify each registered hero cache without retiming running fields.',
  ready='Use native ready plus pending owner for gameplay admission; zero remaining alone does not authorize a cast. Ready callbacks happen on the Actor worker boundary.',
  legacyBridge='Seconds arrays are presentation mirrors. External scalar edits are explicit browser fixture/restoration requests for remaining and ready, retaining total/cache and pending ownership. Ordinary internal updates never derive readiness from that mirror.',
  arthurAndHouYiR='Existing recovered first-positive root CD producers start the shared state through source request arguments.',
  angelaR='Existing immediate browser start retained.3300 replacement, strict>3750 queued natural stop, admitted abort/recast and notification lifecycle are not yet integrated.',
  ownerLoss='Browser pending owner death/replacement cancels only an unstarted request. Already running cooldowns continue under the existing browser Actor policy; no native death/refund policy inferred.'),
 limits=['Native current actor flags/rate and all external cooldown modifiers/hooks are not observed; the selected ordinary neutral browser profile is explicit.',
  'Native global ready/progress/cache subscribers are not installed in the browser. Source state projections use nonmutating notification admission; presentation reads the copied state.',
  'The six-root boundary does not reconstruct every hard-control, abort, action-reentrant or command-cache path. Owner-loss cancellation is a browser policy.',
  'AngelaR live preferred-to-current promotion, ChangeUnit recovery and queued root-stop/CD timing remain unfinished; no whole ultimate parity is claimed.',
  'Earlier frozen proofs, generators and chain-verifier bytes remain unchanged. A historical Game snapshot replays the prior CDR generator.'])
out=ROOT/'public/reference/native-combat/hero-cooldown-integration.json';content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Frozen cooldown seal changed; create a successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
