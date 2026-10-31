"""Seal the Recovery successor while retaining the mana checkpoint unchanged."""
from pathlib import Path
import gzip,hashlib,json
ROOT=Path(__file__).resolve().parents[2]
sha=lambda b:hashlib.sha256(b).hexdigest()
def binding(role,path):return dict(role=role,path=path,sha256=sha((ROOT/path).read_bytes()))
previous_path='public/reference/native-combat/mana-regeneration-integration.json'
previous_raw=(ROOT/previous_path).read_bytes()
assert sha(previous_raw)=='220992b5ce8ce358de1b39266813fe3ba80a49a618487bb43afaa5fe7ce59f59'
previous=json.loads(previous_raw)
old=next(r for r in previous['implementation']if r['role']=='game')
snapshot='test-fixtures/game-before-recovery-1031.ts.gz'
assert sha(gzip.decompress((ROOT/snapshot).read_bytes()))==old['sha256']
roles=[('game','src/game.ts'),('runtime','src/browser-recovery.ts'),('profile','src/browser-recovery-profile.ts'),
 ('timing','src/native-recovery-timing.ts'),('mana','src/native-recovery-mana.ts'),('selection','src/native-recovery-selection.ts'),
 ('damageClear','src/native-recovery-damage-clear.ts'),('profileGenerator','tools/reference/build_recovery_gameplay_profile.py')]
implementation=[binding(role,path)for role,path in roles]
current=implementation[0]
assert current['sha256']!=old['sha256']
proofs=['public/reference/native-combat/recovery-source.json','public/reference/native-combat/recovery-timing.json',
 'public/reference/native-combat/recovery-mana.json','public/reference/native-combat/recovery-selection.json',
 'public/reference/native-combat/recovery-damage-clear.json',
 'public/reference/native-combat/arthur-u1-cd-trigger.json','public/reference/native-combat/arthur-cd-start-arithmetic.json',
 'public/reference/native-combat/projectile-event-boundary.json']
for name in proofs:assert (ROOT/name).exists(),name
doc=dict(schemaVersion=1,scope='Prepared PVP16 Recovery90003 root, periodic requests, Actor cooldown and ordinary damage interruption; native current-slot/output parity remains unfinished.',
 dependencies=[dict(path=previous_path,sha256=sha(previous_raw))]+[binding('sourceProof',p)for p in proofs],
 implementation=implementation,
 supersessions=[dict(path='src/game.ts',historical=[dict(proofPath=previous_path,proofSha256=sha(previous_raw),collection='implementation',role=old['role'],sha256=old['sha256'])],current=current)],
 historicalSourceSnapshot=dict(**binding('historicalGame',snapshot),decompressedSha256=old['sha256']),
 generator=binding('generator','tools/reference/build_recovery_integration.py'),
 policies=dict(mapId=20011,skillId=90003,slot=5,configuredCooldownMs=60000,rootDurationMs=300,effectDurationMs=5000,periodicEndMs=4983,
  rootRate='browser-unit1/1',birth='nonimmediate next-Action-pass',cooldown='Actor integer clock;first positive root CD event',
  health='106 nominal per callback;neutral receiver and integer cap',mana='32 per callback;Magic resource only;neutral receiver and integer cap',
  clear='accepted ordinary hurt13bfalse;valid non-Monster source;before shield/HP;preserve root/CD',
  nativeActorTypes={'hero':0,'minion':1,'monster':1,'tower':2,'base':2}),
 limits=['Prepared Map20011 table4 fields are source-bound; active native slot and all installation/override callbacks are not observed.',
  'Native action rate, complete command/controller/interrupt scheduling, final heal/MP hooks and particle/audio parity remain unfinished.',
  'Damage clearing admits the native ordinary hurt point with packet13bfalse; complete hurt packet production remains separate.',
  'Historical proofs/checkpoints keep their original bytes; their source snapshots are replayed without changing the frozen chain verifier.'])
out=ROOT/'public/reference/native-combat/recovery-integration.json'
content=(json.dumps(doc,indent=2)+'\n').encode()
if out.exists():assert out.read_bytes()==content,'Recovery seal changed; create a new successor'
else:out.write_bytes(content)
print(json.dumps(dict(path=str(out.relative_to(ROOT)),sha256=sha(content))))
